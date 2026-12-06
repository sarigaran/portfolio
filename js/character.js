// 3D character for the final "Say hi" section.
// An original, code-built cartoon developer: curly hair, round glasses, tan overshirt,
// white tee, grey trousers, white sneakers, laptop in one hand. Every joint is animated
// procedurally (walk, wave, point, nod, sad) with GSAP driving the pose values.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { C } from "./textures.js";

const CHAR_HEIGHT = 4.35;
const FACE_FORWARD = 0;
const FACE_LEFT = -Math.PI / 2;
const FACE_RIGHT = Math.PI / 2;

const wait = (s) => new Promise((r) => gsap.delayedCall(s, r));
const tweenP = (target, vars) => new Promise((r) => gsap.to(target, { ...vars, onComplete: r }));

/* ---------- build ---------- */

function buildCharacter() {
  const mat = (color, roughness = 0.7, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const M = {
    skin: mat(0xf1c7a6, 0.65),
    hair: mat(0x5d3f2c, 0.85),
    jacket: mat(0xc49a72, 0.85),
    jacketShell: mat(0xc49a72, 0.85, { side: THREE.DoubleSide }),
    tee: mat(0xf5f2ea, 0.8),
    pants: mat(0x8b8884, 0.85),
    cuff: mat(0x7a7773, 0.85),
    shoe: mat(0xf4f2ec, 0.55),
    sole: mat(0xd9d6cf, 0.6),
    dark: mat(0x161616, 0.4),
    white: mat(0xffffff, 0.3),
    brow: mat(0x4a3223, 0.8),
    mouth: mat(0x7a3b2e, 0.6),
    laptop: mat(0xc8c8ca, 0.35, { metalness: 0.6 }),
    screen: mat(0x0a0a0a, 0.3),
    accent: mat(C.yellow, 0.5),
    button: mat(0x3a2a1f, 0.5),
  };
  const add = (parent, geo, material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 8, 16);
  const sphere = (r, w = 24, h = 16) => new THREE.SphereGeometry(r, w, h);

  const root = new THREE.Group();
  const hips = new THREE.Group();
  hips.position.y = 1.85;
  root.add(hips);

  /* legs */
  function leg(side) {
    const hip = new THREE.Group();
    hip.position.set(0.19 * side, 0, 0);
    hips.add(hip);
    add(hip, capsule(0.175, 0.55), M.pants, 0, -0.4, 0);
    const knee = new THREE.Group();
    knee.position.y = -0.85;
    hip.add(knee);
    add(knee, capsule(0.155, 0.5), M.pants, 0, -0.33, 0);
    add(knee, new THREE.CylinderGeometry(0.185, 0.185, 0.14, 20), M.cuff, 0, -0.66, 0);
    add(knee, new THREE.CylinderGeometry(0.085, 0.085, 0.14, 12), M.skin, 0, -0.79, 0);
    const foot = new THREE.Group();
    foot.position.y = -0.88;
    knee.add(foot);
    add(foot, new RoundedBoxGeometry(0.34, 0.2, 0.62, 3, 0.09), M.shoe, 0, 0.0, 0.1);
    add(foot, new RoundedBoxGeometry(0.36, 0.06, 0.64, 2, 0.03), M.sole, 0, -0.09, 0.1);
    return { hip, knee, foot };
  }
  const legL = leg(1);
  const legR = leg(-1);

  /* torso */
  const torso = new THREE.Group();
  hips.add(torso);
  add(torso, new THREE.CylinderGeometry(0.36, 0.34, 0.36, 24), M.pants, 0, 0.04, 0);
  add(torso, capsule(0.36, 0.55), M.tee, 0, 0.62, 0);

  // open overshirt: gap at the front
  const gap = 0.42;
  add(
    torso,
    new THREE.CylinderGeometry(0.42, 0.46, 1.04, 32, 1, true, gap, Math.PI * 2 - gap * 2),
    M.jacketShell,
    0,
    0.55,
    0,
  );
  const yoke = add(
    torso,
    new THREE.SphereGeometry(0.42, 32, 12, Math.PI / 2 + gap, Math.PI * 2 - gap * 2, 0, Math.PI / 2),
    M.jacketShell,
    0,
    1.06,
    0,
  );
  yoke.scale.y = 0.42;
  // collar flaps
  [-1, 1].forEach((s) => {
    const flap = add(torso, new RoundedBoxGeometry(0.2, 0.26, 0.05, 2, 0.02), M.jacket, 0.15 * s, 1.1, 0.3);
    flap.rotation.set(-0.35, 0, 0.5 * s);
  });
  // buttons along one edge of the placket
  for (let i = 0; i < 4; i++) {
    add(torso, sphere(0.028, 8, 6), M.button, Math.sin(gap) * 0.45 + 0.01, 0.95 - i * 0.24, Math.cos(gap) * 0.45);
  }
  // chest pocket
  const pocket = add(torso, new RoundedBoxGeometry(0.18, 0.16, 0.03, 2, 0.01), M.jacket, -0.27, 0.82, 0.36);
  pocket.rotation.y = -0.6;

  add(torso, new THREE.CylinderGeometry(0.12, 0.13, 0.2, 16), M.skin, 0, 1.2, 0);

  /* head */
  const head = new THREE.Group();
  head.position.y = 1.28;
  torso.add(head);
  const skull = add(head, sphere(0.48, 32, 24), M.skin, 0, 0.5, 0);
  skull.scale.set(0.93, 1.05, 0.95);
  [-1, 1].forEach((s) => {
    const ear = add(head, sphere(0.1), M.skin, 0.45 * s, 0.48, -0.02);
    ear.scale.set(0.55, 1, 0.8);
  });
  add(head, sphere(0.065), M.skin, 0, 0.43, 0.46); // nose

  // eyes + pupils
  const pupils = [];
  const eyes = [];
  [-1, 1].forEach((s) => {
    const eye = new THREE.Group();
    eye.position.set(0.16 * s, 0.56, 0.4);
    head.add(eye);
    add(eye, sphere(0.072), M.white, 0, 0, 0);
    pupils.push(add(eye, sphere(0.042), M.dark, 0, 0, 0.05));
    eyes.push(eye);
  });

  // round glasses
  [-1, 1].forEach((s) => {
    add(head, new THREE.TorusGeometry(0.135, 0.017, 10, 36), M.dark, 0.16 * s, 0.56, 0.47);
    const temple = add(head, new THREE.BoxGeometry(0.02, 0.02, 0.42), M.dark, 0.43 * s, 0.58, 0.26);
    temple.rotation.y = 0.12 * s;
  });
  add(head, new THREE.CylinderGeometry(0.012, 0.012, 0.06, 8), M.dark, 0, 0.58, 0.49).rotation.z = Math.PI / 2;

  // brows
  const brows = [-1, 1].map((s) =>
    add(head, new RoundedBoxGeometry(0.17, 0.035, 0.035, 2, 0.015), M.brow, 0.16 * s, 0.77, 0.43),
  );

  // mouth: half torus; scale.y flips smile ↔ frown
  const mouth = new THREE.Group();
  mouth.position.set(0, 0.29, 0.43);
  head.add(mouth);
  const lip = add(mouth, new THREE.TorusGeometry(0.085, 0.016, 8, 20, Math.PI), M.mouth, 0, 0.04, 0);
  lip.rotation.z = Math.PI;

  // curly hair: a cap plus clustered curls
  const cap = add(head, sphere(0.5, 32, 16), M.hair, 0, 0.66, -0.06);
  cap.scale.set(0.98, 0.62, 0.98);
  [
    [0, 1.02, 0.05, 0.22],
    [-0.2, 0.98, 0.16, 0.18],
    [0.2, 0.99, 0.15, 0.19],
    [-0.08, 0.92, 0.3, 0.17],
    [0.12, 0.93, 0.29, 0.16],
    [0.3, 0.86, 0.22, 0.15],
    [-0.32, 0.85, 0.2, 0.15],
    [-0.38, 0.78, -0.05, 0.17],
    [0.38, 0.78, -0.05, 0.17],
    [0, 0.95, -0.25, 0.22],
    [-0.25, 0.85, -0.3, 0.18],
    [0.25, 0.85, -0.3, 0.18],
    [0.05, 1.1, -0.08, 0.17],
    [-0.15, 1.08, -0.05, 0.15],
  ].forEach(([x, y, z, r]) => add(head, sphere(r, 16, 12), M.hair, x, y, z));
  const fringe = add(head, sphere(0.2, 16, 12), M.hair, 0.12, 0.93, 0.36);
  fringe.scale.set(1.4, 0.55, 0.7);
  fringe.rotation.z = -0.3;

  /* arms */
  function arm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(0.47 * side, 1.0, 0);
    torso.add(shoulder);
    add(shoulder, sphere(0.15), M.jacket, 0, 0, 0);
    add(shoulder, capsule(0.135, 0.45), M.jacket, 0, -0.3, 0);
    const elbow = new THREE.Group();
    elbow.position.y = -0.6;
    shoulder.add(elbow);
    add(elbow, capsule(0.125, 0.22), M.jacket, 0, -0.12, 0);
    add(elbow, new THREE.CylinderGeometry(0.135, 0.13, 0.1, 16), M.tee, 0, -0.3, 0);
    add(elbow, capsule(0.085, 0.12), M.skin, 0, -0.38, 0);
    const wrist = new THREE.Group();
    wrist.position.y = -0.47;
    elbow.add(wrist);
    const palm = add(wrist, sphere(0.115), M.skin, 0, -0.09, 0);
    palm.scale.set(0.95, 1.05, 0.75);
    const thumb = add(wrist, capsule(0.035, 0.08), M.skin, -0.09 * side, -0.06, 0.05);
    thumb.rotation.z = 0.6 * side;
    const finger = add(wrist, capsule(0.033, 0.14), M.skin, 0, -0.25, 0.02);
    finger.visible = false;
    return { shoulder, elbow, wrist, finger };
  }
  const armR = arm(-1); // viewer's left side → points at the form
  const armL = arm(1); // holds the laptop

  // laptop held in the left hand
  const laptop = new THREE.Group();
  add(laptop, new RoundedBoxGeometry(0.95, 0.045, 0.66, 2, 0.02), M.laptop, 0, 0, 0);
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0.47, 0.02, 0);
  laptop.add(lidPivot);
  add(lidPivot, new RoundedBoxGeometry(0.04, 0.62, 0.66, 2, 0.02), M.laptop, 0, 0.31, 0);
  add(lidPivot, new THREE.PlaneGeometry(0.62, 0.56), M.screen, -0.025, 0.31, 0).rotation.y = -Math.PI / 2;
  add(lidPivot, new THREE.CircleGeometry(0.05, 16), M.accent, 0.025, 0.31, 0).rotation.y = Math.PI / 2;
  lidPivot.rotation.z = 0.2;
  armL.wrist.add(laptop);

  return { root, hips, torso, head, legL, legR, armL, armR, laptop, brows, mouth, pupils, eyes };
}

/* ---------- character controller ---------- */

export async function createCharacter({ canvas, bubble, reduceMotion = false }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0xfff6ec, 0x2a2520, 1.7));
  const key = new THREE.DirectionalLight(0xffffff, 2.3);
  key.position.set(-3, 7, 7);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.6);
  fill.position.set(5, 2, 4);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(C.yellow, 2.4);
  rim.position.set(4, 5, -6);
  scene.add(rim);

  // soft contact shadow
  const shadowTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(0,0,0,0.55)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 1.2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.01;

  const ch = buildCharacter();
  const rig = new THREE.Group();
  rig.add(ch.root, shadow);
  rig.visible = false;
  scene.add(rig);

  // pose values: GSAP tweens these, tick() applies them every frame
  const REST = {
    walk: 0, // 0..1 blend of the walk cycle
    walkSpeed: 1,
    lean: 0.02,
    hop: 0,
    headX: 0,
    headY: 0,
    headZ: 0,
    // right arm (points / waves)
    rShX: 0,
    rShY: 0,
    rShZ: -0.12,
    rElX: -0.15,
    rElZ: 0,
    point: 0,
    // left arm holds the laptop in front
    lShX: -0.35,
    lShZ: 0.18,
    lElX: -1.25,
    lElY: -0.25,
    // face
    smile: 1, // 1 smile → negative frown
    sad: 0,
    lookX: 0,
    lookY: 0,
  };
  const pose = { ...REST };

  // laptop rests flat on the hand
  ch.laptop.position.set(-0.22, -0.16, 0.06);
  ch.laptop.rotation.set(1.6, 0.25, -0.6);

  /* ---------- layout ---------- */
  let halfW = 4;
  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const fov = THREE.MathUtils.degToRad(camera.fov);
    const visibleH = CHAR_HEIGHT / 0.56;
    const dist = visibleH / 2 / Math.tan(fov / 2);
    const centerY = visibleH / 2 - visibleH * 0.05;
    camera.position.set(0, centerY, dist);
    camera.lookAt(0, centerY, 0);
    camera.updateProjectionMatrix();
    halfW = (visibleH / 2) * camera.aspect;
  }
  resize();
  new ResizeObserver(resize).observe(canvas);
  const offscreenX = () => halfW + 1.8;

  /* ---------- speech bubble ---------- */
  const headPos = new THREE.Vector3();
  function placeBubble() {
    if (!bubble.classList.contains("is-visible")) return;
    ch.head.getWorldPosition(headPos);
    headPos.y += 1.35;
    headPos.project(camera);
    const r = canvas.getBoundingClientRect();
    const x = r.left + ((headPos.x + 1) / 2) * r.width;
    const y = r.top + ((1 - headPos.y) / 2) * r.height;
    bubble.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-85%, -100%)`;
  }

  let bubbleTimer = null;
  function say(text, hold = 0) {
    bubbleTimer?.kill();
    bubble.textContent = text;
    bubble.classList.add("is-visible");
    gsap.fromTo(bubble, { scale: 0.6, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.45, ease: "back.out(2.2)" });
    if (hold) bubbleTimer = gsap.delayedCall(hold, hush);
  }
  function hush() {
    bubbleTimer?.kill();
    gsap.to(bubble, {
      autoAlpha: 0,
      scale: 0.8,
      duration: 0.25,
      onComplete: () => bubble.classList.remove("is-visible"),
    });
  }

  /* ---------- loop: apply pose + procedural walk, breathing, blinks ---------- */
  const clock = new THREE.Clock();
  let running = false;
  let phase = 0;
  let t = 0;
  let nextBlink = 2;
  let blink = 0;

  function tick() {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 1 / 20);
    t += dt;
    phase += dt * 7.5 * pose.walkSpeed;
    const w = pose.walk;
    const s = Math.sin(phase);
    const c = Math.cos(phase);

    // legs
    ch.legL.hip.rotation.x = -s * 0.55 * w;
    ch.legR.hip.rotation.x = s * 0.55 * w;
    ch.legL.knee.rotation.x = Math.max(0, s) * 0.85 * w;
    ch.legR.knee.rotation.x = Math.max(0, -s) * 0.85 * w;
    ch.legL.foot.rotation.x = -Math.max(0, s) * 0.3 * w;
    ch.legR.foot.rotation.x = -Math.max(0, -s) * 0.3 * w;

    // body bob + breathing
    const breathe = Math.sin(t * 1.8) * 0.012;
    ch.hips.position.y = 1.85 + Math.abs(c) * 0.06 * w + pose.hop;
    ch.hips.rotation.y = s * 0.08 * w;
    ch.torso.rotation.x = pose.lean;
    ch.torso.scale.set(1, 1 + breathe, 1);

    // head (tiny idle sway when standing)
    ch.head.rotation.set(
      pose.headX + Math.sin(t * 0.9) * 0.02 * (1 - w),
      pose.headY + Math.sin(t * 0.6) * 0.04 * (1 - w),
      pose.headZ,
    );

    // arms: right swings while walking
    ch.armR.shoulder.rotation.set(pose.rShX + s * 0.45 * w, pose.rShY, pose.rShZ);
    ch.armR.elbow.rotation.set(pose.rElX, 0, pose.rElZ);
    ch.armR.finger.visible = pose.point > 0.5;
    ch.armL.shoulder.rotation.set(pose.lShX, 0, pose.lShZ);
    ch.armL.elbow.rotation.set(pose.lElX, pose.lElY, 0);

    // face
    ch.mouth.scale.y = Math.abs(pose.smile) < 0.05 ? 0.05 : pose.smile;
    ch.mouth.position.y = 0.29 + (pose.smile < 0 ? -0.03 : 0);
    ch.brows[0].rotation.z = -pose.sad * 0.4;
    ch.brows[1].rotation.z = pose.sad * 0.4;
    ch.brows[0].position.y = ch.brows[1].position.y = 0.77 + pose.sad * 0.03;
    ch.pupils.forEach((p) => p.position.set(pose.lookX * 0.025, pose.lookY * 0.025, 0.05));

    // blinks
    if (t > nextBlink) {
      blink = 1;
      nextBlink = t + 2.5 + Math.random() * 3;
    }
    blink = Math.max(0, blink - dt * 9);
    const lidScale = 1 - Math.sin(blink * Math.PI) * 0.9;
    ch.eyes.forEach((e) => (e.scale.y = lidScale));

    renderer.render(scene, camera);
    placeBubble();
    requestAnimationFrame(tick);
  }
  function start() {
    if (running) return;
    running = true;
    clock.getDelta();
    requestAnimationFrame(tick);
  }
  function stop() {
    running = false;
  }

  /* ---------- choreography ---------- */
  let state = "hidden"; // hidden → entering → ready → guiding → happy | sad → hidden
  const D = (s) => (reduceMotion ? 0.01 : s);

  async function wave() {
    pose.point = 0;
    await tweenP(pose, { rShZ: -2.55, rShX: -0.15, rElZ: -0.35, rElX: 0, duration: D(0.45), ease: "back.out(1.6)" });
    // three back-and-forths, then down (finite)
    await tweenP(pose, { rElZ: 0.35, duration: D(0.22), ease: "sine.inOut", repeat: 5, yoyo: true });
    await tweenP(pose, { rShZ: REST.rShZ, rShX: 0, rElZ: 0, rElX: REST.rElX, duration: D(0.55), ease: "power2.inOut" });
  }

  async function nod(times = 2, amount = 0.22) {
    await tweenP(pose, { headX: amount, duration: D(0.18), ease: "sine.inOut", repeat: times * 2 - 1, yoyo: true });
    pose.headX = 0;
  }

  async function enter() {
    if (state !== "hidden") return;
    state = "entering";
    start();
    resize();
    Object.assign(pose, REST);
    rig.visible = true;
    rig.position.x = offscreenX();
    rig.rotation.y = FACE_LEFT;
    pose.walk = 1;

    // walk in from the right edge and ease to a stop
    await tweenP(rig.position, { x: 0, duration: D(2.3), ease: "power2.out" });
    gsap.to(pose, { walk: 0, duration: D(0.35) });
    await tweenP(rig.rotation, { y: FACE_FORWARD, duration: D(0.5), ease: "power2.inOut" });
    if (state !== "entering") return;
    say("Hi!");
    gsap.to(pose, { smile: 1.25, duration: 0.3 });
    await wave();
    if (state === "entering") state = "ready";
  }

  // look and point toward the form
  async function guide(direction = "left") {
    if (state !== "ready") return;
    state = "guiding";
    const up = direction !== "left";
    say(up ? "The form is right up here!" : "Drop me a message here!");
    gsap.to(pose, { headY: up ? -0.15 : -0.45, headX: up ? -0.2 : 0, lookX: -1, lookY: up ? 1 : 0, duration: D(0.6) });
    await tweenP(pose, {
      rShZ: up ? -2.3 : -1.45,
      rShX: -0.25,
      rShY: up ? 0 : -0.3,
      rElZ: -0.05,
      rElX: 0,
      point: 1,
      duration: D(0.6),
      ease: "back.out(1.4)",
    });
    await nod(2, 0.15);
    await wait(D(1.6));
    if (state !== "guiding") return;
    await tweenP(pose, { rShZ: REST.rShZ, rShX: 0, rShY: 0, rElX: REST.rElX, point: 0, duration: D(0.6), ease: "power2.inOut" });
  }

  // scroll progress 0..1 → head and eyes follow the page
  function setScroll(p) {
    if (state === "sad" || state === "hidden" || state === "entering") return;
    gsap.to(pose, { headY: -0.35 * p, headX: 0.12 * p, lookY: -p, duration: 0.4, overwrite: "auto" });
  }

  async function happy(text = "Thanks! Talk soon.") {
    if (state === "sad" || state === "happy" || state === "hidden") return;
    state = "happy";
    say(text, 3.5);
    gsap.to(pose, { smile: 1.4, sad: 0, headY: 0, lookX: 0, lookY: 0, duration: 0.3 });
    // one little hop + raised hand, then back
    gsap.to(pose, { hop: 0.25, duration: D(0.22), ease: "power2.out", yoyo: true, repeat: 1 });
    await tweenP(pose, { rShZ: -0.9, rShX: -1.0, rElX: -1.6, duration: D(0.4), ease: "back.out(2)" });
    await nod(2, 0.18);
    await wait(D(0.8));
    await tweenP(pose, { rShZ: REST.rShZ, rShX: 0, rElX: REST.rElX, duration: D(0.5) });
  }

  // disappointed, then walks off to the right
  async function sad() {
    if (state === "sad" || state === "hidden") return;
    state = "sad";
    gsap.killTweensOf(pose);
    gsap.to(rig.rotation, { y: FACE_FORWARD, duration: D(0.5) });
    gsap.to(pose, {
      rShZ: REST.rShZ,
      rShX: 0,
      rShY: 0,
      rElX: REST.rElX,
      rElZ: 0,
      point: 0,
      headY: 0,
      lookX: 0,
      duration: D(0.5),
    });
    say("Oh… no message?");
    await tweenP(pose, { smile: -0.9, sad: 1, lookY: -1, duration: D(0.7), ease: "power2.out" });
    // small head shake, once
    await tweenP(pose, { headY: 0.22, duration: D(0.22), ease: "sine.inOut", repeat: 3, yoyo: true });
    pose.headY = 0;
    // sigh and slump
    await tweenP(pose, { headX: 0.38, lean: 0.14, rShZ: -0.04, lShX: -0.2, lElX: -1.05, duration: D(1.1), ease: "sine.inOut" });
    await wait(D(1));
    hush();
    // turn and shuffle away
    await tweenP(rig.rotation, { y: FACE_RIGHT, duration: D(0.7), ease: "power2.inOut" });
    gsap.to(pose, { walk: 1, walkSpeed: 0.7, headX: 0.25, duration: D(0.4) });
    await tweenP(rig.position, { x: offscreenX(), duration: D(3.3), ease: "power1.in" });
    reset();
  }

  function reset() {
    gsap.killTweensOf([rig.position, rig.rotation, pose]);
    hush();
    rig.visible = false;
    Object.assign(pose, REST);
    state = "hidden";
    stop();
  }

  return {
    enter,
    guide,
    setScroll,
    happy,
    sad,
    reset,
    say,
    hush,
    resize,
    get state() {
      return state;
    },
  };
}
