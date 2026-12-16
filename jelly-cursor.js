
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { RoomEnvironment } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/environments/RoomEnvironment.js";

(() => {
  "use strict";

  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  if (window.__onezJellyCleanup) window.__onezJellyCleanup();

  const canvas = document.createElement("canvas");
  canvas.id = "onezJellyCanvas";

  const lens = document.createElement("div");
  lens.id = "onezGlassLens";

  document.body.append(lens, canvas);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance"
  });

  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();

  const camera = new THREE.OrthographicCamera(
    -innerWidth / 2,
    innerWidth / 2,
    innerHeight / 2,
    -innerHeight / 2,
    0.1,
    1000
  );

  camera.position.z = 100;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = new RoomEnvironment(renderer);
  scene.environment = pmrem.fromScene(environment, 0.04).texture;
  environment.dispose();
  pmrem.dispose();

  const geometry = new THREE.SphereGeometry(1, 72, 56);
  const positionAttribute = geometry.attributes.position;
  const original = positionAttribute.array.slice();

  const material = new THREE.MeshPhysicalMaterial({
    color: 0xeaf3ff,
    metalness: 0,
    roughness: 0.035,
    transmission: 0.98,
    thickness: 1.8,
    ior: 1.46,
    clearcoat: 1,
    clearcoatRoughness: 0.015,
    envMapIntensity: 1.6,
    transparent: true,
    opacity: 1
  });

  const jelly = new THREE.Mesh(geometry, material);
  jelly.scale.set(35, 35, 35);
  scene.add(jelly);

  // Small reflected light sources create readable glass highlights.
  const lights = [
    [ -45, 55, 40, 0xffffff, 1.7 ],
    [  45, -35, 25, 0xb8caff, 1.2 ],
    [   0, 10, -35, 0xffffff, 0.7 ]
  ];

  lights.forEach(([x, y, z, color, intensity]) => {
    const light = new THREE.PointLight(color, intensity, 180);
    light.position.set(x, y, z);
    jelly.add(light);
  });

  const pointer = {
    x: innerWidth / 2,
    y: innerHeight / 2,
    targetX: innerWidth / 2,
    targetY: innerHeight / 2,
    vx: 0,
    vy: 0,
    speed: 0,
    click: 0,
    visible: false
  };

  let lastTime = performance.now();
  let elapsed = 0;
  let frame = 0;
  let destroyed = false;

  function resize() {
    const w = innerWidth;
    const h = innerHeight;

    renderer.setSize(w, h, false);

    camera.left = -w / 2;
    camera.right = w / 2;
    camera.top = h / 2;
    camera.bottom = -h / 2;
    camera.updateProjectionMatrix();
  }

  function move(event) {
    pointer.targetX = event.clientX;
    pointer.targetY = event.clientY;
    pointer.visible = true;
  }

  function down() {
    pointer.click = 1;
  }

  function up() {
    pointer.click = 0;
  }

  function out(event) {
    if (!event.relatedTarget) pointer.visible = false;
  }

  function animate(now) {
    if (destroyed) return;

    frame = requestAnimationFrame(animate);

    const dt = Math.min((now - lastTime) / 1000, 0.04);
    lastTime = now;
    elapsed += dt;

    const oldX = pointer.x;
    const oldY = pointer.y;

    // Smooth spring-like pointer following.
    const follow = 1 - Math.exp(-dt * 20);

    pointer.x += (pointer.targetX - pointer.x) * follow;
    pointer.y += (pointer.targetY - pointer.y) * follow;

    pointer.vx = (pointer.x - oldX) / Math.max(dt, 0.001);
    pointer.vy = (pointer.y - oldY) / Math.max(dt, 0.001);

    const velocity = Math.hypot(pointer.vx, pointer.vy);
    const targetSpeed = Math.min(velocity / 1100, 1);

    pointer.speed += (targetSpeed - pointer.speed) * Math.min(dt * 9, 1);
    pointer.click += ((pointer.click > 0.5 ? 1 : 0) - pointer.click) * Math.min(dt * 15, 1);

    const speed = pointer.speed;
    const angle = Math.atan2(pointer.vy, pointer.vx);

    jelly.position.set(
      pointer.x - innerWidth / 2,
      innerHeight / 2 - pointer.y,
      0
    );

    // Stretch along the direction of movement.
    const stretch = 1 + speed * 0.48;
    const squash = 1 - speed * 0.17;

    jelly.scale.x = 35 * (
      Math.cos(angle) ** 2 * stretch +
      Math.sin(angle) ** 2 * squash
    );

    jelly.scale.y = 35 * (
      Math.sin(angle) ** 2 * stretch +
      Math.cos(angle) ** 2 * squash
    );

    jelly.scale.z = 35 * (1 - speed * 0.12);

    // Pressing the mouse compresses the entire object.
    const press = 1 - pointer.click * 0.18;
    jelly.scale.multiplyScalar(press);

    // Rotate the gel slightly with its movement.
    jelly.rotation.z += (angle - jelly.rotation.z) * Math.min(dt * 5, 1);
    jelly.rotation.x = Math.sin(elapsed * 2.0) * speed * 0.12;
    jelly.rotation.y = Math.cos(elapsed * 1.7) * speed * 0.12;

    // Soft-body deformation: individual vertices move independently.
    const array = positionAttribute.array;
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);

    for (let i = 0; i < array.length; i += 3) {
      const x = original[i];
      const y = original[i + 1];
      const z = original[i + 2];

      const directional = x * dirX + y * dirY;
      const side = -x * dirY + y * dirX;

      const wave = Math.sin(
        elapsed * 8 - directional * 4 + side * 2
      ) * speed * 0.075;

      const ripple = Math.sin(
        elapsed * 4 + x * 7 + y * 5
      ) * speed * 0.025;

      const compression = pointer.click * 0.11;

      const radial = 1 + wave + ripple - compression;

      array[i] = x * radial;
      array[i + 1] = y * radial;
      array[i + 2] = z * (1 + wave * 0.8 - compression);
    }

    positionAttribute.needsUpdate = true;
    geometry.computeVertexNormals();

    // The CSS lens gives a real backdrop-filter effect behind the mesh.
    lens.style.transform =
      `translate3d(${pointer.x - 37}px, ${pointer.y - 37}px, 0) ` +
      `scale(${press})`;

    lens.style.width = "74px";
    lens.style.height = "74px";
    lens.style.opacity = pointer.visible ? "1" : "0";

    canvas.style.opacity = pointer.visible ? "1" : "0";

    renderer.render(scene, camera);
  }

  resize();

  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("pointerdown", down);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  document.addEventListener("pointerout", out);

  document.body.classList.add("onez-jelly-ready");

  frame = requestAnimationFrame(animate);

  window.__onezJellyCleanup = () => {
    destroyed = true;
    cancelAnimationFrame(frame);

    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerdown", down);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    document.removeEventListener("pointerout", out);

    geometry.dispose();
    material.dispose();
    renderer.dispose();

    canvas.remove();
    lens.remove();
    document.body.classList.remove("onez-jelly-ready");
  };

  console.log("OneZ 3D Soft Glass Jelly initialized.");
})();
