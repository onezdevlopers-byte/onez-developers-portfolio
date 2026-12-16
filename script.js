
// Capture this script element before DOMContentLoaded.
// MSCURSOR reads its configuration attributes from this element.
const mscursorScript = document.currentScript;

document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  const $ = (selector, parent = document) => parent.querySelector(selector);
  const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

  // ICONS
  function refreshIcons() {
    if (window.lucide) window.lucide.createIcons();
  }
  refreshIcons();

  // THEME SYSTEM
  const themes = ["dark", "light", "purple"];
  let themeIndex = Math.max(0, themes.indexOf(root.dataset.theme));

  function setTheme(theme) {
    if (!themes.includes(theme)) return;
    root.dataset.theme = theme;
    themeIndex = themes.indexOf(theme);

    const colors = {
      dark: "#080810",
      light: "#f4f3fa",
      purple: "#241039"
    };

    $("meta[name='theme-color']")?.setAttribute("content", colors[theme]);
  }

  function cycleTheme() {
    themeIndex = (themeIndex + 1) % themes.length;
    setTheme(themes[themeIndex]);

    const lamp = $("#lamp");
    if (lamp) {
      lamp.classList.remove("swinging");
      void lamp.offsetWidth;
      lamp.classList.add("swinging");
    }
  }

  $("#themeButton")?.addEventListener("click", cycleTheme);

  // LAMP PULL PHYSICS
  const lamp = $("#lamp");
  const cord = $("#lampCord");
  const pull = $("#lampPull");

  if (lamp && cord && pull) {
    let dragging = false;
    let startY = 0;
    let angle = 0;
    let velocity = 0;
    let frame = 0;

    function stopSwing() {
      cancelAnimationFrame(frame);
    }

    function swing(initialVelocity) {
      stopSwing();
      velocity = initialVelocity;

      function tick() {
        velocity -= angle * .018;
        velocity *= .982;
        angle += velocity;
        cord.style.transform = `translateX(-50%) rotate(${angle}deg)`;

        if (Math.abs(angle) > .15 || Math.abs(velocity) > .015) {
          frame = requestAnimationFrame(tick);
        } else {
          angle = 0;
          cord.style.transform = "translateX(-50%)";
        }
      }
      frame = requestAnimationFrame(tick);
    }

    pull.addEventListener("pointerdown", event => {
      event.preventDefault();
      stopSwing();
      dragging = true;
      startY = event.clientY;
      pull.setPointerCapture(event.pointerId);
    });

    pull.addEventListener("pointermove", event => {
      if (!dragging) return;
      const distance = Math.max(-15, Math.min(95, event.clientY - startY));
      angle = Math.max(-35, Math.min(35, distance * .65));
      cord.style.height = `${34 + Math.max(0, distance * .35)}px`;
      cord.style.transform = `translateX(-50%) rotate(${angle}deg)`;
    });

    function release() {
      if (!dragging) return;
      dragging = false;
      cord.style.height = "34px";
      swing(angle > 0 ? -1.1 : 1.1);
      cycleTheme();
    }

    pull.addEventListener("pointerup", release);
    pull.addEventListener("pointercancel", release);
    $(".lamp-shade", lamp)?.addEventListener("click", cycleTheme);
    $(".lamp-bulb", lamp)?.addEventListener("click", cycleTheme);
  }

  // MOUSE SPOTLIGHT
  const mouseLight = $("#mouseLight");
  if (mouseLight && matchMedia("(pointer:fine)").matches) {
    let x = innerWidth / 2;
    let y = innerHeight / 2;
    let currentX = x;
    let currentY = y;

    addEventListener("pointermove", event => {
      x = event.clientX;
      y = event.clientY;
    }, { passive: true });

    function moveLight() {
      currentX += (x - currentX) * .13;
      currentY += (y - currentY) * .13;
      mouseLight.style.left = `${currentX}px`;
      mouseLight.style.top = `${currentY}px`;
      requestAnimationFrame(moveLight);
    }
    moveLight();
  }

  // REVEAL ELEMENTS
  const revealItems = $$(".reveal");

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: .12, rootMargin: "0px 0px -35px 0px" });

    revealItems.forEach(item => revealObserver.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add("visible"));
  }

  // 3D PORTFOLIO CARD INTERACTION
  const portfolio = $("#portfolioStack");
  const projectCards = portfolio ? $$(".project-card", portfolio) : [];
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  projectCards.forEach(card => {
    const projectName = $("h3", card)?.textContent?.trim() || "project";
    const demoLink = $(".live-demo-btn", card);

    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "group");
    card.setAttribute("aria-label", `${projectName} project card`);

    if (demoLink) {
      demoLink.setAttribute("target", "_blank");
      demoLink.setAttribute("rel", "noopener noreferrer");
      demoLink.setAttribute("aria-label", `Open ${projectName} live demo`);
    }

    if (!finePointer || reduceMotion) return;

    card.addEventListener("pointermove", event => {
      const rect = card.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const rotateY = ((x - centerX) / centerX) * 5;
      const rotateX = ((centerY - y) / centerY) * 5;

      card.style.transform =
        `perspective(1100px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-7px)`;

      card.style.setProperty("--pointer-x", `${x}px`);
      card.style.setProperty("--pointer-y", `${y}px`);
    }, { passive: true });

    card.addEventListener("pointerleave", () => {
      card.style.transform = "";
      card.style.removeProperty("--pointer-x");
      card.style.removeProperty("--pointer-y");
    });
  });

  // MOBILE NAVIGATION
  const menuToggle = $("#menuToggle");
  const mainNav = $("#mainNav");

  function closeMenu() {
    mainNav?.classList.remove("nav-open");
    const icon = $("i", menuToggle || document);
    if (icon) {
      icon.setAttribute("data-lucide", "menu");
      refreshIcons();
    }
  }

  menuToggle?.addEventListener("click", () => {
    mainNav?.classList.toggle("nav-open");
    const icon = $("i", menuToggle);
    if (icon) {
      icon.setAttribute(
        "data-lucide",
        mainNav.classList.contains("nav-open") ? "x" : "menu"
      );
      refreshIcons();
    }
  });

  $$(".nav-link").forEach(link => {
    link.addEventListener("click", closeMenu);
  });

  // ACTIVE NAVIGATION
  const navLinks = $$(".nav-link");
  const sections = $$("main section[id]");

  if ("IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(link => {
          link.classList.toggle(
            "active",
            link.getAttribute("href") === `#${entry.target.id}`
          );
        });
      });
    }, { rootMargin: "-35% 0px -55% 0px" });

    sections.forEach(section => navObserver.observe(section));
  }

  // HEADER AND SCROLL PROGRESS
  const header = $("#siteHeader");
  const progressBar = $("#scrollProgress");

  function onScroll() {
    const scrollTop = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - innerHeight;

    header?.classList.toggle("scrolled", scrollTop > 30);

    if (progressBar) {
      progressBar.style.width =
        `${maxScroll > 0 ? scrollTop / maxScroll * 100 : 0}%`;
    }
  }

  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // BACK TO TOP
  $("#floatingTop")?.addEventListener("click", event => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // BUTTON RIPPLE
  $$(".btn, .header-cta").forEach(button => {
    button.addEventListener("pointerdown", event => {
      const rect = button.getBoundingClientRect();
      const ripple = document.createElement("span");
      ripple.className = "button-ripple";
      ripple.style.cssText = `
        position:absolute;
        width:8px;height:8px;border-radius:50%;
        left:${event.clientX - rect.left}px;
        top:${event.clientY - rect.top}px;
        background:rgba(255,255,255,.4);
        transform:translate(-50%,-50%) scale(0);
        animation:onezRipple .6s ease-out forwards;
        pointer-events:none;
      `;
      button.style.position = "relative";
      button.style.overflow = "hidden";
      button.appendChild(ripple);
      setTimeout(() => ripple.remove(), 650);
    });
  });

  // CARD POINTER LIGHT
  $$(".service-card, .process-step").forEach(card => {
    card.addEventListener("pointermove", event => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--pointer-x", `${event.clientX - rect.left}px`);
      card.style.setProperty("--pointer-y", `${event.clientY - rect.top}px`);
    });
  });

  // CONTACT MODAL
  const contactModal = $("#onezContactModal");
  const contactOpen = $("#openContactForm");
  const contactClose = $("#closeContactForm");
  const firstContactField = $("#onezClientName");

  function openContact(event) {
    event?.preventDefault();
    if (!contactModal) return;
    contactModal.classList.add("onez-modal-open");
    contactModal.setAttribute("aria-hidden", "false");
    body.style.overflow = "hidden";
    setTimeout(() => firstContactField?.focus(), 40);
  }

  function closeContact() {
    if (!contactModal) return;
    contactModal.classList.remove("onez-modal-open");
    contactModal.setAttribute("aria-hidden", "true");
    body.style.overflow = "";
    contactOpen?.focus();
  }

  contactOpen?.addEventListener("click", openContact);
  contactClose?.addEventListener("click", closeContact);

  contactModal?.addEventListener("click", event => {
    if (event.target === contactModal) closeContact();
  });

  // FOUNDER PROFILE MODAL
  const founderModal = $("#founderModal");
  const founderOpen = $("#openFounderModal");
  const founderCloseButtons = $$("[data-founder-close]");
  const founderContact = $("#founderContact");
  let oldFocus = null;

  function openFounder() {
    if (!founderModal) return;
    oldFocus = document.activeElement;
    founderModal.classList.add("is-open");
    founderModal.setAttribute("aria-hidden", "false");
    body.style.overflow = "hidden";
    $(".founder-close", founderModal)?.focus();
    refreshIcons();
  }

  function closeFounder() {
    if (!founderModal) return;
    founderModal.classList.remove("is-open");
    founderModal.setAttribute("aria-hidden", "true");
    body.style.overflow = "";
    oldFocus?.focus();
  }

  founderOpen?.addEventListener("click", openFounder);
  founderCloseButtons.forEach(button => {
    button.addEventListener("click", closeFounder);
  });
  founderContact?.addEventListener("click", closeFounder);

  // ESC CLOSES MODALS
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    if (founderModal?.classList.contains("is-open")) closeFounder();
    if (contactModal?.classList.contains("onez-modal-open")) closeContact();
  });

  // MSCURSOR — REPLACES THE OLD JELLY CURSOR
  if (
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    mscursorScript
  ) {
    // Remove any previously generated MSCURSOR elements.
    $$(".mscursor-cursor, #cursor").forEach(element => element.remove());

    const script = mscursorScript;

    const iDiv = document.createElement("div");
    iDiv.id = "cursor";

    if (script.getAttribute("difference") === "disable") {
      iDiv.className = "mscursor-cursor";
    } else {
      iDiv.className = "mscursor-cursor mscursor-difference";
    }

    // Keep the cursor container at the viewport origin.
    // Individual circles are positioned using mouse coordinates.
    iDiv.style.top = "0px";
    iDiv.style.left = "0px";

    body.appendChild(iDiv);

    const pauseAnimation = script.getAttribute("pause-animation");
    const innerDiv = document.createElement("div");

    if (script.getAttribute("color") !== null) {
      iDiv.style.backgroundColor = script.getAttribute("color");
    } else if (script.getAttribute("difference") === "disable") {
      iDiv.style.backgroundColor = "black";
    } else {
      iDiv.style.backgroundColor = "white";
    }

    if (pauseAnimation !== null && pauseAnimation === "disable") {
      if (script.getAttribute("circle-outline") === "disable") {
        innerDiv.className = "mscursor-circle";
      } else {
        innerDiv.className = "mscursor-circle new";
      }
    } else {
      if (script.getAttribute("circle-outline") === "disable") {
        innerDiv.className = "mscursor-circle mscursor-border-transform";
      } else {
        innerDiv.className = "mscursor-circle new mscursor-border-transform";
      }
    }

    iDiv.appendChild(innerDiv);

    const size = Number(script.getAttribute("size")) || 30;

    for (let i = 0; i < size; i++) {
      const circle = document.createElement("div");

      if (pauseAnimation !== null && pauseAnimation === "disable") {
        circle.className = "mscursor-circle";
      } else {
        circle.className = "mscursor-circle mscursor-border-transform";
      }

      if (script.getAttribute("color") !== null) {
        circle.style.backgroundColor = script.getAttribute("color");
      } else if (script.getAttribute("difference") === "disable") {
        circle.style.backgroundColor = "black";
      } else {
        circle.style.backgroundColor = "white";
      }

      iDiv.appendChild(circle);
    }

    const coords = { x: 0, y: 0 };
    let timeout;

    const circles = iDiv.querySelectorAll(".mscursor-circle");
    const cursor = iDiv;

    circles.forEach((circle, index) => {
      circle.x = 0;
      circle.y = 0;

      if (script.getAttribute("gradient") !== null) {
        const colors = script.getAttribute("gradient").split(",");
        circle.style.backgroundColor =
          colors[Math.floor((index * colors.length) / circles.length)];

        const outlineCircle = iDiv.querySelector(".new");
        if (outlineCircle) {
          outlineCircle.style.border = `0.5px solid ${colors[0]}`;
        }
      }
    });

    const addclass = event => {
      if (script.getAttribute("pause-animation") !== "disable") {
        body.classList.remove("mscursor-nocursor");

        const outlineCircle = iDiv.querySelector(".new");

        if (
          script.getAttribute("circle-outline") !== "disable" &&
          outlineCircle
        ) {
          outlineCircle.classList.remove("mscursor-scale-outline");
          outlineCircle.style.border = "";
        }

        iDiv.querySelectorAll(".mscursor-circle").forEach(element => {
          element.classList.remove("mscursor-scale");
        });
      }

      coords.x = event.clientX;
      coords.y = event.clientY;
    };

    window.addEventListener("mousemove", addclass, { passive: true });

    window.addEventListener("touchmove", event => {
      if (event.touches[0]) addclass(event.touches[0]);
    }, { passive: true });

    function animateCircles() {
      let x = coords.x;
      let y = coords.y;

      circles.forEach((circle, index) => {
        circle.style.left = `${x - 12}px`;
        circle.style.top = `${y - 12}px`;

        circle.style.scale = (circles.length - index) / circles.length;

        circle.x = x;
        circle.y = y;

        const nextCircle = circles[index + 1] || circles[0];

        x += (nextCircle.x - x) * 0.3;
        y += (nextCircle.y - y) * 0.3;
      });

      requestAnimationFrame(animateCircles);
    }

    animateCircles();

    if (script.getAttribute("cursor") === "disable") {
      body.classList.add("mscursor-nocursor");
    }

    if (script.getAttribute("pause-animation") !== "disable") {
      const moove = () => {
        clearTimeout(timeout);

        timeout = setTimeout(() => {
          body.classList.add("mscursor-nocursor");

          const outlineCircle = iDiv.querySelector(".new");

          if (
            script.getAttribute("mscursor-circle-outline") !== "disable" &&
            outlineCircle
          ) {
            outlineCircle.classList.add("mscursor-scale-outline");

            if (script.getAttribute("color") !== null) {
              if (script.getAttribute("color-outline") !== null) {
                outlineCircle.style.border =
                  `0.5px solid ${script.getAttribute("color-outline")}`;
              } else {
                outlineCircle.style.border =
                  `0.5px solid ${script.getAttribute("color")}`;
              }
            } else {
              if (script.getAttribute("color-outline") !== null) {
                outlineCircle.style.border =
                  `0.5px solid ${script.getAttribute("color-outline")}`;
              } else if (script.getAttribute("difference") === "disable") {
                outlineCircle.style.border = "0.5px solid black";
              } else {
                outlineCircle.style.border = "0.5px solid white";
              }
            }
          }

          iDiv.querySelectorAll(".mscursor-circle").forEach(element => {
            element.classList.add("mscursor-scale");
          });
        }, 100);
      };

      document.addEventListener("mousemove", moove, { passive: true });
      document.addEventListener("touchmove", moove, { passive: true });
    }
  }

  // YEAR AND PAGE READY
  const year = $("#currentYear");
  if (year) year.textContent = new Date().getFullYear();

  body.classList.add("page-loaded");
  refreshIcons();
});
