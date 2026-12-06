import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createBadge } from "./badge.js";
import { createDeck } from "./deck.js";
import { createLaptop } from "./laptop.js";
import { createCredentials } from "./credentials.js";
import { createCharacter } from "./character.js";
import { createFinale } from "./finale.js";
import { bindResumeLinks } from "./download.js";
import { categoryOrder, credentials, profile, projects, skills } from "./content.js";
import { C, FONT_DISPLAY, loadImage, makeCanvas, setMaxAnisotropy, toTexture } from "./textures.js";

const $ = (s) => document.querySelector(s);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* =========================================================
   Text version (also the no-WebGL fallback)
   ========================================================= */
function buildTextVersion() {
  const el = $("#textVersion .tv-body");
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const groups = categoryOrder
    .map((cat) => `<li><strong>${cat}:</strong> ${skills.filter((s) => s.cat === cat).map((s) => esc(s.name + (s.sub ? ` (${s.sub})` : ""))).join(", ")}</li>`)
    .join("");
  const jobs = projects
    .map(
      (p) => `<article>
        <h3>${esc(p.role)} — ${esc(p.company)}</h3>
        <p class="tv-meta">${esc(p.dates)} · ${esc(p.name)}: ${esc(p.tagline)}</p>
        <ul>${p.points.map((pt) => `<li>${esc(pt)}</li>`).join("")}</ul>
      </article>`,
    )
    .join("");
  el.innerHTML = `
    <h2>${esc(profile.name)}</h2>
    <p class="tv-meta">${esc(profile.role)} · ${esc(profile.location)}</p>
    <p>
      <a href="${profile.phoneHref}">${esc(profile.phone)}</a> ·
      <a href="mailto:${profile.email}">${esc(profile.email)}</a> ·
      <a href="${profile.linkedinHref}" target="_blank" rel="noopener">${esc(profile.linkedin)}</a> ·
      <a href="${profile.githubHref}" target="_blank" rel="noopener">${esc(profile.github)}</a>
    </p>
    <h3>Summary</h3><p>${esc(profile.summary)}</p>
    <h3>Skills</h3><ul>${groups}</ul>
    <h3>Experience</h3>${jobs}
    <h3>Certification</h3><p>${esc(credentials.certification.title)} – ${esc(credentials.certification.sub)}, ${esc(credentials.certification.issuer)}</p>
    <h3>Education</h3><p>${esc(credentials.education.title)} ${esc(credentials.education.sub)}, ${esc(credentials.education.issuer)} (${esc(credentials.education.dates)})</p>
    <p><a class="tv-btn" href="${profile.resume}" download="Arigaran_S_Resume.pdf" data-resume>Download resume (PDF)</a></p>`;
}

function openTextVersion(open = true) {
  const tv = $("#textVersion");
  tv.hidden = !open;
  document.body.classList.toggle("tv-open", open);
  if (open) tv.querySelector(".tv-close").focus();
}

buildTextVersion();
bindResumeLinks();
$("#textBtn").addEventListener("click", () => openTextVersion(true));
$("#textVersion .tv-close").addEventListener("click", () => openTextVersion(false));

function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    return false;
  }
}

/* =========================================================
   Stage
   ========================================================= */
const STATIONS = [
  {
    id: "badge",
    label: "ID",
    title: "Hi, I'm Arigaran.",
    text: "Software Developer with 3+ years building scalable, responsive web apps in React. Drag the badge, or tap it to flip to my contact details.",
    target: new THREE.Vector3(-24, 5.2, 0),
    pos: new THREE.Vector3(-24, 5.8, 13),
  },
  {
    id: "deck",
    label: "Skills",
    title: "19 skills, one deck.",
    text: "Throw the cards, tap to flip, then shuffle or sort them. React, Redux Toolkit, React Query, Nx, Python, Django, Frappe, Claude and MCP.",
    target: new THREE.Vector3(-8, 0, 0.6),
    pos: new THREE.Vector3(-8, 14.5, 8.5),
  },
  {
    id: "laptop",
    label: "Work",
    title: "Where I've shipped.",
    text: "YoloWorks at Vish Gyana (Mar 2025 – now) and VetNVet at Dart Innovations (Apr 2023 – Feb 2025). Tap the screen to switch projects.",
    target: new THREE.Vector3(8, 2.1, -0.6),
    pos: new THREE.Vector3(8, 5.4, 8.6),
  },
  {
    id: "credentials",
    label: "Credentials",
    title: "Certified & qualified.",
    text: "Claude Certified Architect – Foundations (Anthropic) and a B.E. in Computer Science and Engineering. Tap the sheet for my resume.",
    target: new THREE.Vector3(24, 1.9, 0),
    pos: new THREE.Vector3(24, 5.6, 11.5),
  },
  {
    id: "finale",
    label: "Say hi",
    title: "Say hi.",
    text: "",
    target: new THREE.Vector3(26, 1, 0),
    pos: new THREE.Vector3(38, 9, 21),
  },
];
const FINALE = STATIONS.length - 1;
const OVERVIEW = { pos: new THREE.Vector3(0, 26, 50), target: new THREE.Vector3(0, 1, 0) };

function deskTexture() {
  const W = 4096;
  const H = 1152;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.fillStyle = "#0d0d0d";
  ctx.fillRect(0, 0, W, H);
  // faint dot grid
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  for (let x = 32; x < W; x += 64) for (let y = 32; y < H; y += 64) ctx.fillRect(x, y, 3, 3);
  // station numbers painted near the front edge
  ctx.font = `400 64px ${FONT_DISPLAY}`;
  STATIONS.slice(0, FINALE).forEach((s, i) => {
    const x = ((s.target.x + 32) / 64) * W;
    ctx.fillStyle = C.yellow;
    ctx.textAlign = "center";
    ctx.fillText(`0${i + 1} — ${s.label.toUpperCase()}`, x, H - 80);
  });
  // front edge stripe
  ctx.fillStyle = C.yellow;
  ctx.fillRect(0, H - 18, W, 18);
  return toTexture(canvas);
}

async function start() {
  if (!webglAvailable()) {
    $("#intro").remove();
    document.body.classList.add("no-webgl");
    openTextVersion(true);
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  // fonts + images before drawing canvases
  await Promise.race([
    Promise.all([
      document.fonts.load(`400 64px "Anton"`),
      document.fonts.load(`500 20px "Inter"`),
      document.fonts.load(`600 20px "Inter"`),
      document.fonts.load(`700 20px "Inter"`),
    ]),
    new Promise((r) => setTimeout(r, 3000)),
  ]);
  const [photo, vetImg] = await Promise.all([loadImage(profile.photo), loadImage("./assets/vetnvet.png")]);

  /* ---------- renderer / scene ---------- */
  const canvas = $("#stage");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  setMaxAnisotropy(renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.black);
  scene.fog = new THREE.Fog(C.black, 40, 95);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 200);

  // lights
  scene.add(new THREE.HemisphereLight(0xffffff, 0x111111, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(-10, 28, 16);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -36, right: 36, top: 16, bottom: -16, near: 1, far: 80 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  scene.add(key);
  STATIONS.slice(0, FINALE).forEach((s) => {
    const spot = new THREE.SpotLight(0xffffff, 60, 30, 0.55, 0.6, 1.6);
    spot.position.set(s.target.x, 14, 5);
    spot.target.position.set(s.target.x, 0, 0);
    scene.add(spot, spot.target);
  });

  // desk
  const desk = new THREE.Mesh(
    new THREE.BoxGeometry(64, 0.6, 18),
    [
      new THREE.MeshStandardMaterial({ color: 0x0d0d0d, roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ color: 0x0d0d0d, roughness: 0.7 }),
      new THREE.MeshStandardMaterial({ map: deskTexture(), roughness: 0.62, metalness: 0.05 }),
      new THREE.MeshStandardMaterial({ color: 0x0d0d0d }),
      new THREE.MeshStandardMaterial({ color: C.yellow, roughness: 0.5 }),
      new THREE.MeshStandardMaterial({ color: 0x0d0d0d }),
    ],
  );
  desk.position.y = -0.3;
  desk.receiveShadow = true;
  scene.add(desk);

  /* ---------- stations ---------- */
  const contactPanel = $("#contactPanel");
  const badge = createBadge({
    anchor: new THREE.Vector3(-24, 11, 0),
    photo,
    onFlip: (flipped) => {
      document.body.classList.toggle("contact-open", flipped);
      contactPanel.classList.toggle("is-visible", flipped);
      contactPanel.setAttribute("aria-hidden", String(!flipped));
    },
  });
  const deck = createDeck({ center: new THREE.Vector3(-8, 0, 0.4) });
  const laptop = createLaptop({ position: new THREE.Vector3(8, 0, 0), images: { "./assets/vetnvet.png": vetImg } });
  const creds = createCredentials({ position: new THREE.Vector3(24, 0, 0) });

  const modules = [badge, deck, laptop, creds];
  modules.forEach((m) => {
    scene.add(m.group);
    m.hitMeshes.forEach((mesh) => (mesh.userData.owner = m));
  });
  const hitMeshes = modules.flatMap((m) => m.hitMeshes);

  /* ---------- final section: character + contact ---------- */
  let character;
  try {
    character = await createCharacter({ canvas: $("#charCanvas"), bubble: $("#bubble"), reduceMotion });
  } catch (err) {
    // the section still works without the robot
    console.error("Character failed to load", err);
    const noop = async () => {};
    character = { enter: noop, guide: noop, happy: noop, sad: noop, setScroll() {}, reset() {}, resize() {}, say() {}, hush() {} };
  }
  const finale = createFinale({
    el: $("#finale"),
    character,
    reduceMotion,
    onCycleEnd: () => goTo(0),
  });

  /* ---------- camera rig ---------- */
  const camPos = OVERVIEW.pos.clone();
  const camTarget = OVERVIEW.target.clone();
  const parallax = new THREE.Vector2();
  const parallaxSmooth = new THREE.Vector2();
  let current = -1;
  let moving = false;
  const visited = new Set();

  function viewFor(s) {
    // step back on narrow / portrait screens
    const aspect = window.innerWidth / window.innerHeight;
    const k = aspect < 1.35 ? Math.pow(1.35 / aspect, 0.9) : 1;
    const pos = s.target.clone().add(s.pos.clone().sub(s.target).multiplyScalar(k));
    return { pos, target: s.target };
  }

  function goTo(index, { instant = false } = {}) {
    index = (index + STATIONS.length) % STATIONS.length;
    if (index === current && !instant) return;
    const prev = STATIONS[current];
    const next = STATIONS[index];
    current = index;
    const { pos, target } = viewFor(next);

    if (prev?.id === "laptop" && next.id !== "laptop") laptop.close();
    if (prev?.id === "finale" && next.id !== "finale") finale.close();

    updateHud(next, index);

    const arrive = () => {
      moving = false;
      if (next.id === "badge") badge.nudge(visited.has("badge") ? 5 : 0);
      if (next.id === "laptop") laptop.open();
      if (next.id === "deck" && !visited.has("deck")) deck.deal();
      if (next.id === "credentials" && !visited.has("credentials")) creds.intro();
      if (next.id === "finale") finale.open();
      visited.add(next.id);
    };

    if (instant || reduceMotion) {
      camPos.copy(pos);
      camTarget.copy(target);
      arrive();
      return;
    }
    moving = true;
    // lift the camera mid-flight for a dolly feel
    const dur = 1.6;
    gsap.killTweensOf([camPos, camTarget]);
    const midY = Math.max(camPos.y, pos.y) + 3;
    gsap
      .timeline({ onComplete: arrive })
      .to(camPos, { x: pos.x, z: pos.z, duration: dur, ease: "power3.inOut" }, 0)
      .to(camPos, { y: midY, duration: dur / 2, ease: "power2.out" }, 0)
      .to(camPos, { y: pos.y, duration: dur / 2, ease: "power2.in" }, dur / 2)
      .to(camTarget, { x: target.x, y: target.y, z: target.z, duration: dur, ease: "power3.inOut" }, 0);
    // laptop opens while the camera is still landing
    if (next.id === "laptop") gsap.delayedCall(dur * 0.55, () => laptop.open());
  }

  /* ---------- HUD ---------- */
  const nav = $("#stationNav");
  STATIONS.forEach((s, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = `<span class="num">0${i + 1}</span><span class="lbl">${s.label}</span>`;
    b.addEventListener("click", () => goTo(i));
    nav.appendChild(b);
  });
  $("#prevBtn").addEventListener("click", () => goTo(current - 1));
  $("#nextBtn").addEventListener("click", () => goTo(current + 1));

  const panel = $("#stationPanel");
  function updateHud(s, i) {
    [...nav.children].forEach((b, j) => b.setAttribute("aria-current", j === i ? "step" : "false"));
    document.body.dataset.station = s.id;
    // animate the children so the panel's own CSS transform stays intact
    const parts = panel.children;
    gsap.killTweensOf(parts);
    gsap.to(parts, {
      autoAlpha: 0,
      y: 10,
      duration: 0.2,
      onComplete: () => {
        $("#stationKicker").textContent = `0${i + 1} / 0${STATIONS.length} — ${s.label}`;
        $("#stationTitle").textContent = s.title;
        $("#stationText").textContent = s.text;
        gsap.to(parts, { autoAlpha: 1, y: 0, duration: 0.5, delay: 0.5, stagger: 0.06, ease: "power3.out" });
      },
    });
    if (s.id !== "badge" && badge.flipped) badge.flip();
  }

  $("#deckControls").addEventListener("click", (e) => {
    const action = e.target.closest("button")?.dataset.action;
    if (!action) return;
    ({ shuffle: deck.shuffle, category: deck.sortByCategory, alpha: deck.sortAlpha, stack: deck.stack, flip: deck.flipAll })[action]?.();
  });
  $("#contactBtn").addEventListener("click", () => goTo(FINALE));
  contactPanel.querySelector(".cp-close").addEventListener("click", () => badge.flipped && badge.flip());

  /* ---------- pointer input ---------- */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let active = null;
  let swipe = null;

  function cast(e) {
    ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    return raycaster.intersectObjects(hitMeshes, false)[0];
  }

  function ctxFrom(e, hit) {
    return {
      ray: raycaster.ray,
      object: hit?.object,
      uv: hit?.uv,
      clientX: e.clientX,
      clientY: e.clientY,
      moved: swipe ? Math.hypot(e.clientX - swipe.x, e.clientY - swipe.y) : 0,
    };
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    swipe = { x: e.clientX, y: e.clientY, t: performance.now() };
    const hit = cast(e);
    if (hit && !moving) {
      const owner = hit.object.userData.owner;
      if (owner.down(ctxFrom(e, hit))) {
        active = owner;
        canvas.setPointerCapture(e.pointerId);
        canvas.style.cursor = owner.cursor === "grab" ? "grabbing" : canvas.style.cursor;
        return;
      }
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    parallax.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
    if (active) {
      cast(e);
      active.move(ctxFrom(e));
      return;
    }
    if (e.pointerType !== "mouse") return;
    const hit = cast(e);
    let cursor = "default";
    if (hit) {
      const owner = hit.object.userData.owner;
      cursor = owner.hover ? owner.hover(ctxFrom(e, hit)) || "default" : owner.cursor || "pointer";
    }
    canvas.style.cursor = cursor;
  });

  function endPointer(e) {
    if (active) {
      cast(e);
      active.up(ctxFrom(e));
      active = null;
      canvas.style.cursor = "default";
    } else if (swipe) {
      // swipe on empty space moves between stations
      const dx = e.clientX - swipe.x;
      const dy = e.clientY - swipe.y;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.4) goTo(current + (dx < 0 ? 1 : -1));
    }
    swipe = null;
  }
  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);

  // wheel / trackpad = camera moves, never page scroll
  let wheelAcc = 0;
  let wheelLock = 0;
  window.addEventListener(
    "wheel",
    (e) => {
      if (document.body.classList.contains("tv-open")) return;
      const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      // inside the final section the page scrolls natively; at its top, scrolling up goes back
      if (finale.isOpen && !(finale.atTop && delta < 0)) return;
      e.preventDefault();
      const now = performance.now();
      if (now < wheelLock || moving) return;
      wheelAcc += delta;
      if (Math.abs(wheelAcc) > 80) {
        const next = current + Math.sign(wheelAcc);
        if (next >= 0 && next < STATIONS.length) goTo(next);
        wheelAcc = 0;
        wheelLock = now + 1300;
      }
    },
    { passive: false },
  );

  window.addEventListener("keydown", (e) => {
    if (document.body.classList.contains("tv-open")) {
      if (e.key === "Escape") openTextVersion(false);
      return;
    }
    if (e.target.closest?.("input, textarea")) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") goTo(current + 1);
    else if (e.key === "ArrowLeft" || e.key === "PageUp") goTo(current - 1);
    else if (/^[1-5]$/.test(e.key)) goTo(Number(e.key) - 1);
    else if (e.key === "Escape" && badge.flipped) badge.flip();
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (current >= 0 && !moving) {
      const { pos, target } = viewFor(STATIONS[current]);
      camPos.copy(pos);
      camTarget.copy(target);
    }
  });

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  function tick() {
    const dt = clock.getDelta();
    badge.update(dt);
    deck.update(dt);

    parallaxSmooth.lerp(reduceMotion ? parallax.set(0, 0) : parallax, 1 - Math.exp(-dt * 3));
    camera.position.set(camPos.x + parallaxSmooth.x * 0.6, camPos.y - parallaxSmooth.y * 0.35, camPos.z);
    camera.lookAt(camTarget);
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  camera.position.copy(camPos);
  camera.lookAt(camTarget);
  tick();

  /* ---------- intro ---------- */
  await playIntro();
  badge.drop();
  goTo(location.hash === "#contact" ? FINALE : 0);
  gsap.to("#hud", { autoAlpha: 1, duration: 0.8, delay: 0.8 });
}

/* name zooms out, then the overlay opens onto the stage */
function playIntro() {
  return new Promise((resolve) => {
    const intro = $("#intro");
    const name = $("#introName");
    const role = $("#introRole");
    if (reduceMotion) {
      intro.remove();
      resolve();
      return;
    }
    const chars = [...name.textContent].map((ch) => {
      const s = document.createElement("span");
      s.textContent = ch;
      return s;
    });
    name.textContent = "";
    chars.forEach((s) => name.appendChild(s));

    gsap
      .timeline({
        onComplete: () => {
          intro.remove();
        },
      })
      .set(name, { autoAlpha: 1, scale: 6 })
      .from(chars, { yPercent: 120, duration: 0.9, stagger: 0.06, ease: "power4.out" })
      .to(name, { scale: 1, duration: 1.6, ease: "expo.inOut" }, 0.15)
      .fromTo(role, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power3.out" }, "-=0.4")
      .to({}, { duration: 0.5 })
      .add(resolve)
      .to(intro, { clipPath: "inset(0% 0% 100% 0%)", duration: 1, ease: "expo.inOut" });
  });
}

start().catch((err) => {
  console.error(err);
  $("#intro")?.remove();
  document.body.classList.add("no-webgl");
  openTextVersion(true);
});
