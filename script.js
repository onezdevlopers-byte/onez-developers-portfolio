document.addEventListener("DOMContentLoaded", () => {
  const root = document.documentElement;
  const body = document.body;

  // Activate icons
  if (window.lucide) {
    lucide.createIcons();
  }

  // --------------------------------
  // 1. THREE THEME SYSTEM
  // --------------------------------

  const themes = ["dark", "light", "purple"];
  let currentTheme = themes.indexOf(root.dataset.theme);

  if (currentTheme < 0) currentTheme = 0;

  function setTheme(theme) {
    root.dataset.theme = theme;
    currentTheme = themes.indexOf(theme);

    const themeColors = {
      dark: "#080810",
      light: "#f4f3fa",
      purple: "#241039"
    };

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", themeColors[theme]);
  }

  function cycleTheme() {
    currentTheme = (currentTheme + 1) % themes.length;
    setTheme(themes[currentTheme]);

    const lamp = document.getElementById("lamp");
    if (lamp) {
      lamp.classList.remove("swinging");
      void lamp.offsetWidth;
      lamp.classList.add("swinging");
    }
  }

  document.getElementById("themeButton")?.addEventListener("click", cycleTheme);

  // --------------------------------
  // 2. REALISTIC LAMP PULL CORD
  // --------------------------------

  const lamp = document.getElementById("lamp");
  const cord = document.getElementById("lampCord");
  const pull = document.getElementById("lampPull");

  if (lamp && cord && pull) {
    let isDragging = false;
    let startY = 0;
    let currentAngle = 0;
    let animationFrame = null;

    function stopCordAnimation() {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
        animationFrame = null;
      }
    }

    function swingCord(initialVelocity) {
      stopCordAnimation();

      let angle = currentAngle;
      let velocity = initialVelocity;

      const friction = 0.982;
      const spring = 0.018;

      function animate() {
        velocity -= angle * spring;
        velocity *= friction;
        angle += velocity;

        currentAngle = angle;
        cord.style.transform =
          `translateX(-50%) rotate(${angle}deg)`;

        if (Math.abs(angle) > 0.15 || Math.abs(velocity) > 0.015) {
          animationFrame = requestAnimationFrame(animate);
        } else {
          currentAngle = 0;
          cord.style.transform = "translateX(-50%) rotate(0deg)";
          animationFrame = null;
        }
      }

      animationFrame = requestAnimationFrame(animate);
    }

    pull.addEventListener("pointerdown", (event) => {
      event.preventDefault();

      stopCordAnimation();
      isDragging = true;
      startY = event.clientY;

      lamp.classList.add("dragging");
      pull.setPointerCapture(event.pointerId);
    });

    pull.addEventListener("pointermove", (event) => {
      if (!isDragging) return;

      const distance = event.clientY - startY;
      const limitedDistance = Math.max(-15, Math.min(distance, 95));

      // Pull cord downward and let it rotate naturally.
      const angle = Math.max(-35, Math.min(limitedDistance * 0.65, 35));
      currentAngle = angle;

      cord.style.height = `${34 + Math.max(0, limitedDistance * 0.35)}px`;
      cord.style.transform =
        `translateX(-50%) rotate(${angle}deg)`;
    });

    function releaseCord() {
      if (!isDragging) return;

      isDragging = false;
      lamp.classList.remove("dragging");

      const velocity = currentAngle > 0 ? -1.1 : 1.1;

      cord.style.height = "34px";
      swingCord(velocity);

      // Release changes the theme.
      cycleTheme();
    }

    pull.addEventListener("pointerup", releaseCord);
    pull.addEventListener("pointercancel", releaseCord);

    // Clicking the lamp itself also changes theme.
    lamp.querySelector(".lamp-shade")?.addEventListener("click", cycleTheme);
    lamp.querySelector(".lamp-bulb")?.addEventListener("click", cycleTheme);
  }

  // --------------------------------
  // 3. MOUSE FOLLOWING THEME SPOTLIGHT
  // --------------------------------

  const mouseLight = document.getElementById("mouseLight");
  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let lightX = mouseX;
  let lightY = mouseY;

  if (mouseLight && window.matchMedia("(pointer: fine)").matches) {
    body.classList.add("pointer-active");

    window.addEventListener("mousemove", (event) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
    });

    function moveSpotlight() {
      // Smooth movement instead of a harsh cursor jump.
      lightX += (mouseX - lightX) * 0.16;
      lightY += (mouseY - lightY) * 0.16;

      mouseLight.style.left = `${lightX}px`;
      mouseLight.style.top = `${lightY}px`;

      requestAnimationFrame(moveSpotlight);
    }

    moveSpotlight();
  }

  // --------------------------------
  // 4. SCROLL REVEAL ANIMATIONS
  // --------------------------------

  const revealElements = document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12,
      rootMargin: "0px 0px -35px 0px"
    });

    revealElements.forEach((element) => revealObserver.observe(element));
  } else {
    revealElements.forEach((element) => element.classList.add("visible"));
  }

  // --------------------------------
  // 5. PORTFOLIO STACK SCROLL EFFECT
  // --------------------------------

  const portfolioCards = document.querySelectorAll(".project-card");

  function updatePortfolioStack() {
    if (!portfolioCards.length) return;

    const viewportHeight = window.innerHeight;

    portfolioCards.forEach((card, index) => {
      const rect = card.getBoundingClientRect();
      const nextCard = portfolioCards[index + 1];

      // The card currently approaching the top becomes the focus.
      const progress = Math.min(
        1,
        Math.max(0, (viewportHeight * 0.72 - rect.top) / (viewportHeight * 0.45))
      );

      const scale = 1 - (progress * 0.035);
      const translateY = progress * -5;

      card.style.transform =
        `scale(${scale}) translateY(${translateY}px)`;

      card.style.filter = `brightness(${1 - progress * 0.04})`;

      // Keep the next card visually ready to take the front.
      if (nextCard && rect.top < 120) {
        nextCard.style.zIndex = String(index + 2);
      }
    });
  }

  window.addEventListener("scroll", updatePortfolioStack, { passive: true });
  updatePortfolioStack();

  // --------------------------------
  // 6. MOBILE NAVIGATION
  // --------------------------------

  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");

  menuToggle?.addEventListener("click", () => {
    mainNav?.classList.toggle("nav-open");

    const icon = menuToggle.querySelector("i");
    if (icon && window.lucide) {
      icon.setAttribute(
        "data-lucide",
        mainNav?.classList.contains("nav-open") ? "x" : "menu"
      );
      lucide.createIcons();
    }
  });

  document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      mainNav?.classList.remove("nav-open");

      const icon = menuToggle?.querySelector("i");
      if (icon && window.lucide) {
        icon.setAttribute("data-lucide", "menu");
        lucide.createIcons();
      }
    });
  });

  // --------------------------------
  // 7. ACTIVE NAVIGATION ON SCROLL
  // --------------------------------

  const sections = document.querySelectorAll("main section[id]");
  const navLinks = document.querySelectorAll(".nav-link");

  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;

      navLinks.forEach((link) => {
        link.classList.toggle(
          "active",
          link.getAttribute("href") === `#${entry.target.id}`
        );
      });
    });
  }, {
    rootMargin: "-35% 0px -55% 0px"
  });

  sections.forEach((section) => sectionObserver.observe(section));

  // --------------------------------
  // 8. HEADER + SCROLL PROGRESS
  // --------------------------------

  const header = document.getElementById("siteHeader");
  const progressBar = document.getElementById("scrollProgress");

  function handleScroll() {
    const scrollTop = window.scrollY;
    const scrollableHeight =
      document.documentElement.scrollHeight - window.innerHeight;

    if (header) {
      header.classList.toggle("scrolled", scrollTop > 30);
    }

    if (progressBar) {
      const progress = scrollableHeight > 0
        ? (scrollTop / scrollableHeight) * 100
        : 0;

      progressBar.style.width = `${progress}%`;
    }
  }

  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();

  // --------------------------------
  // 9. BACK TO TOP
  // --------------------------------

  document.getElementById("floatingTop")?.addEventListener("click", (event) => {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // --------------------------------
  // 10. BUTTON RIPPLE EFFECT
  // --------------------------------

  document.querySelectorAll(".btn, .header-cta").forEach((button) => {
    button.addEventListener("pointerdown", (event) => {
      const ripple = document.createElement("span");
      const rect = button.getBoundingClientRect();

      ripple.className = "button-ripple";
      ripple.style.left = `${event.clientX - rect.left}px`;
      ripple.style.top = `${event.clientY - rect.top}px`;

      button.style.position = "relative";
      button.style.overflow = "hidden";
      button.appendChild(ripple);

      setTimeout(() => ripple.remove(), 650);
    });
  });

  // --------------------------------
  // 11. CARD POINTER GLOW
  // --------------------------------

  document.querySelectorAll(".service-card, .process-step").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();

      card.style.setProperty("--pointer-x", `${event.clientX - rect.left}px`);
      card.style.setProperty("--pointer-y", `${event.clientY - rect.top}px`);
    });
  });

  // --------------------------------
  // 12. FOOTER YEAR + PAGE READY
  // --------------------------------

  const year = document.getElementById("currentYear");
  if (year) year.textContent = new Date().getFullYear();

  window.addEventListener("load", () => {
    body.classList.add("page-loaded");
  });

  body.classList.add("page-loaded");
});