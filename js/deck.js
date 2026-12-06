import * as THREE from "three";
import { categoryOrder, skills } from "./content.js";
import { C, FONT_BODY, FONT_DISPLAY, fitFont, makeCanvas, roundRect, toTexture, wrapText } from "./textures.js";

const CW = 2.2; // card width (x)
const CH = 3.1; // card length (z)
const T = 0.05; // thickness
const LIFT = 1.3; // height while dragging
const STEP = 0.06; // vertical gap between stacked cards

/* ---------- faces ---------- */

function drawFront(skill, i, total) {
  const W = 440;
  const H = 620;
  const { canvas, ctx } = makeCanvas(W, H);

  roundRect(ctx, 4, 4, W - 8, H - 8, 34);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.stroke();

  // big faint letter
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = C.white;
  ctx.font = `400 420px ${FONT_DISPLAY}`;
  ctx.textAlign = "center";
  ctx.fillText(skill.name[0], W / 2, H - 120);
  ctx.restore();

  // category chip
  ctx.font = `700 22px ${FONT_BODY}`;
  const label = skill.cat.toUpperCase();
  const cw = ctx.measureText(label).width + 32;
  roundRect(ctx, 30, 30, cw, 42, 21);
  ctx.fillStyle = C.yellow;
  ctx.fill();
  ctx.fillStyle = C.black;
  ctx.textAlign = "left";
  ctx.fillText(label, 46, 59);

  ctx.textAlign = "right";
  ctx.fillStyle = C.white;
  ctx.font = `400 40px ${FONT_DISPLAY}`;
  ctx.fillText(String(i + 1).padStart(2, "0"), W - 32, 68);

  // name
  ctx.textAlign = "center";
  ctx.fillStyle = C.white;
  const name = skill.name.toUpperCase();
  fitFont(ctx, name, FONT_DISPLAY, 400, 96, W - 60);
  ctx.fillText(name, W / 2, H / 2 + 24);

  if (skill.sub) {
    ctx.fillStyle = C.yellow;
    fitFont(ctx, skill.sub, FONT_BODY, 600, 30, W - 70);
    ctx.fillText(skill.sub, W / 2, H / 2 + 74);
  }

  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.font = `600 18px ${FONT_BODY}`;
  ctx.fillText(`ARIGARAN · SKILL ${i + 1}/${total}`, W / 2, H - 36);

  return toTexture(canvas);
}

function drawBack(skill) {
  const W = 440;
  const H = 620;
  const { canvas, ctx } = makeCanvas(W, H);

  roundRect(ctx, 4, 4, W - 8, H - 8, 34);
  ctx.fillStyle = "rgba(255,214,10,0.92)";
  ctx.fill();

  ctx.fillStyle = C.black;
  ctx.textAlign = "left";
  ctx.font = `700 22px ${FONT_BODY}`;
  ctx.fillText(skill.cat.toUpperCase(), 36, 66);

  fitFont(ctx, skill.name.toUpperCase(), FONT_DISPLAY, 400, 64, W - 72);
  ctx.fillText(skill.name.toUpperCase(), 36, 150);

  ctx.fillRect(36, 178, 60, 6);

  ctx.font = `500 30px ${FONT_BODY}`;
  wrapText(ctx, skill.note, 36, 240, W - 72, 42, 7);

  ctx.font = `700 20px ${FONT_BODY}`;
  ctx.fillText("TAP TO FLIP BACK", 36, H - 40);

  return toTexture(canvas);
}

/* ---------- geometry ---------- */

function roundedShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function decalGeometry(shape, facingUp) {
  const g = new THREE.ShapeGeometry(shape, 6);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    let u = (uv.getX(i) + CW / 2) / CW;
    let v = (uv.getY(i) + CH / 2) / CH;
    if (!facingUp) {
      u = 1 - u;
      v = 1 - v;
    }
    uv.setXY(i, u, v);
  }
  g.rotateX(facingUp ? -Math.PI / 2 : Math.PI / 2);
  return g;
}

const normAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- deck ---------- */

export function createDeck({ center, tableY = 0, onChange }) {
  const group = new THREE.Group();
  const shape = roundedShape(CW, CH, 0.18);

  const glassGeo = new THREE.ExtrudeGeometry(shape, { depth: T, bevelEnabled: false, curveSegments: 6 });
  glassGeo.rotateX(-Math.PI / 2);
  glassGeo.translate(0, -T / 2, 0);
  const topGeo = decalGeometry(shape, true);
  const botGeo = decalGeometry(shape, false);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0,
    roughness: 0.12,
    transmission: 1,
    thickness: 0.4,
    ior: 1.45,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  });

  const bounds = { x: 7.1, z: 3.9 };
  const cards = [];
  const hitMeshes = [];

  skills.forEach((skill, i) => {
    const pivot = new THREE.Group();
    const flipper = new THREE.Group();
    pivot.add(flipper);

    const glass = new THREE.Mesh(glassGeo, glassMat);
    glass.castShadow = true;
    glass.receiveShadow = true;

    const top = new THREE.Mesh(
      topGeo,
      new THREE.MeshBasicMaterial({ map: drawFront(skill, i, skills.length), transparent: true, toneMapped: false }),
    );
    top.position.y = T / 2 + 0.003;
    const bot = new THREE.Mesh(
      botGeo,
      new THREE.MeshBasicMaterial({ map: drawBack(skill), transparent: true, toneMapped: false }),
    );
    bot.position.y = -T / 2 - 0.003;

    flipper.add(glass, top, bot);
    group.add(pivot);

    const card = {
      i,
      skill,
      pivot,
      flipper,
      x: 0,
      z: 0,
      yaw: 0,
      vx: 0,
      vz: 0,
      vyaw: 0,
      rank: i,
      lift: 0,
      liftState: { y: 0 },
      flipA: 0,
      flipped: false,
      dragging: false,
    };
    [glass, top, bot].forEach((m) => {
      m.userData.card = card;
      hitMeshes.push(m);
    });
    cards.push(card);
  });

  let topRank = cards.length;
  const bringToTop = (card) => {
    card.rank = ++topRank;
  };
  const tweening = (target) => gsap.isTweening(target);

  function update(dt) {
    dt = Math.min(dt, 1 / 30);
    // ranks → compact heights
    const sorted = [...cards].sort((a, b) => a.rank - b.rank);
    sorted.forEach((c, idx) => (c.height = tableY + T / 2 + 0.01 + idx * STEP));

    for (const c of cards) {
      if (!c.dragging && !tweening(c)) {
        c.x += c.vx * dt;
        c.z += c.vz * dt;
        c.yaw += c.vyaw * dt;
        const f = Math.exp(-dt * 2.6);
        c.vx *= f;
        c.vz *= f;
        c.vyaw *= Math.exp(-dt * 3);
        if (Math.abs(c.x) > bounds.x) {
          c.x = Math.sign(c.x) * bounds.x;
          c.vx *= -0.45;
          c.vyaw += c.vz * 0.2;
        }
        if (Math.abs(c.z) > bounds.z) {
          c.z = Math.sign(c.z) * bounds.z;
          c.vz *= -0.45;
          c.vyaw -= c.vx * 0.2;
        }
      }
      const targetLift = c.dragging ? LIFT : 0;
      if (!tweening(c.liftState)) c.lift += (targetLift - c.lift) * (1 - Math.exp(-dt * 14));
      c.pivot.position.set(center.x + c.x, c.height + c.lift + c.liftState.y, center.z + c.z);
      c.pivot.rotation.y = c.yaw;
      c.flipper.rotation.z = c.flipA;
      // tilt with speed for a thrown feel
      c.pivot.rotation.x = THREE.MathUtils.clamp(c.vz * 0.015, -0.2, 0.2);
      c.pivot.rotation.z = THREE.MathUtils.clamp(-c.vx * 0.015, -0.2, 0.2);
    }
  }

  /* ---------- flip ---------- */
  function flipCard(card, to = !card.flipped, delay = 0) {
    card.flipped = to;
    bringToTop(card);
    gsap
      .timeline({ delay })
      .to(card.liftState, { y: 1.4, duration: 0.25, ease: "power2.out" })
      .to(card, { flipA: to ? Math.PI : 0, duration: 0.5, ease: "power2.inOut" }, 0.05)
      .to(card.liftState, { y: 0, duration: 0.35, ease: "bounce.out" }, 0.3);
  }

  /* ---------- pointer ---------- */
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(tableY + LIFT));
  const hit = new THREE.Vector3();
  let active = null;
  let offset = { x: 0, z: 0 };
  let samples = [];
  let downAt = null;
  let moved = 0;

  function down({ object, ray, clientX, clientY }) {
    const card = object.userData.card;
    if (!card) return false;
    if (!ray.intersectPlane(plane, hit)) return false;
    gsap.killTweensOf(card, "x,z,yaw");
    card.dragging = true;
    card.vx = card.vz = card.vyaw = 0;
    bringToTop(card);
    active = card;
    offset = { x: card.x - (hit.x - center.x), z: card.z - (hit.z - center.z) };
    samples = [{ x: card.x, z: card.z, t: performance.now() }];
    downAt = { x: clientX, y: clientY, t: performance.now() };
    moved = 0;
    return true;
  }

  function move({ ray, clientX, clientY }) {
    if (!active) return;
    moved = Math.max(moved, Math.hypot(clientX - downAt.x, clientY - downAt.y));
    if (!ray.intersectPlane(plane, hit)) return;
    active.x = THREE.MathUtils.clamp(hit.x - center.x + offset.x, -bounds.x, bounds.x);
    active.z = THREE.MathUtils.clamp(hit.z - center.z + offset.z, -bounds.z, bounds.z);
    const now = performance.now();
    samples.push({ x: active.x, z: active.z, t: now });
    samples = samples.filter((s) => now - s.t < 90);
  }

  function up() {
    if (!active) return;
    const card = active;
    active = null;
    card.dragging = false;
    const quick = performance.now() - downAt.t < 350;
    if (moved < 6 && quick) {
      flipCard(card);
      return;
    }
    const first = samples[0];
    const last = samples[samples.length - 1];
    const dt = Math.max((last.t - first.t) / 1000, 0.016);
    card.vx = THREE.MathUtils.clamp((last.x - first.x) / dt, -40, 40);
    card.vz = THREE.MathUtils.clamp((last.z - first.z) / dt, -40, 40);
    const speed = Math.hypot(card.vx, card.vz);
    card.vyaw = (Math.random() < 0.5 ? -1 : 1) * Math.min(speed * 0.35, 9);
    onChange?.("throw");
  }

  /* ---------- layouts ---------- */
  function animateTo(card, x, z, yaw, opts = {}) {
    card.vx = card.vz = card.vyaw = 0;
    const from = normAngle(card.yaw);
    card.yaw = from;
    let to = yaw;
    while (to - from > Math.PI) to -= Math.PI * 2;
    while (to - from < -Math.PI) to += Math.PI * 2;
    return gsap.to(card, { x, z, yaw: to, duration: 0.9, ease: "power3.inOut", ...opts });
  }

  function setRanks(list) {
    list.forEach((c, idx) => (c.rank = ++topRank + idx));
    topRank += list.length;
  }

  function stack(order = cards, opts = {}) {
    setRanks(order);
    order.forEach((c, idx) => animateTo(c, rand(-0.06, 0.06), rand(-0.06, 0.06), rand(-0.05, 0.05), { delay: idx * 0.02, ...opts }));
    return 0.9 + order.length * 0.02;
  }

  function spread(order = cards, baseDelay = 0) {
    // scatter like cards dealt onto a table
    const cols = 6;
    order.forEach((c, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = -bounds.x + 1.3 + col * ((bounds.x * 2 - 2.6) / (cols - 1)) + rand(-0.4, 0.4);
      const z = -bounds.z + 1.6 + row * ((bounds.z * 2 - 3.2) / 3) + rand(-0.3, 0.3);
      animateTo(c, x, z, rand(-0.45, 0.45), { delay: baseDelay + idx * 0.05, duration: 0.8, ease: "power3.out" });
    });
  }

  function deal() {
    cards.forEach((c) => {
      c.x = 0;
      c.z = bounds.z + 6;
      c.yaw = 0;
    });
    setRanks(cards);
    spread(cards, 0.2);
  }

  function shuffle() {
    onChange?.("shuffle");
    const unflip = cards.filter((c) => c.flipped);
    unflip.forEach((c) => flipCard(c, false));
    const t = stack(cards, { duration: 0.6 });
    const order = [...cards].sort(() => Math.random() - 0.5);
    const left = order.slice(0, Math.ceil(order.length / 2));
    const right = order.slice(left.length);
    // split into two halves
    gsap.delayedCall(t, () => {
      left.forEach((c) => animateTo(c, -2.4, 0, -0.12, { duration: 0.45 }));
      right.forEach((c) => animateTo(c, 2.4, 0, 0.12, { duration: 0.45 }));
    });
    // riffle back together, then deal out
    gsap.delayedCall(t + 0.55, () => {
      setRanks(order);
      order.forEach((c, idx) => animateTo(c, rand(-0.05, 0.05), rand(-0.05, 0.05), 0, { duration: 0.3, delay: idx * 0.035 }));
    });
    gsap.delayedCall(t + 0.55 + 0.3 + order.length * 0.035 + 0.2, () => spread(order));
  }

  function sortByCategory() {
    onChange?.("sort");
    cards.filter((c) => c.flipped).forEach((c) => flipCard(c, false));
    const groups = categoryOrder.map((cat) => cards.filter((c) => c.skill.cat === cat));
    const cols = groups.length;
    const gap = (bounds.x * 2 - CW + 0.4) / (cols - 1);
    const all = [];
    groups.forEach((list, col) => {
      list.forEach((c, row) => {
        all.push(c);
        const x = -bounds.x + CW / 2 - 0.2 + col * gap;
        const z = -bounds.z + CH / 2 - 0.3 + row * 0.5;
        animateTo(c, x, z, 0, { delay: col * 0.08 + row * 0.04 });
      });
    });
    setRanks(all);
  }

  function sortAlpha() {
    onChange?.("sort");
    cards.filter((c) => c.flipped).forEach((c) => flipCard(c, false));
    const order = [...cards].sort((a, b) => a.skill.name.localeCompare(b.skill.name));
    setRanks(order);
    // a fanned hand of cards
    const n = order.length;
    const spreadAngle = 1.6;
    const radius = 9;
    order.forEach((c, idx) => {
      const a = -spreadAngle / 2 + (idx / (n - 1)) * spreadAngle;
      const x = Math.sin(a) * radius;
      const z = bounds.z + 4.2 - Math.cos(a) * radius;
      animateTo(c, x, z, -a, { delay: idx * 0.03 });
    });
  }

  function flipAll() {
    const anyFront = cards.some((c) => !c.flipped);
    cards.forEach((c, idx) => flipCard(c, anyFront, idx * 0.04));
  }

  return {
    group,
    hitMeshes,
    update,
    down,
    move,
    up,
    deal,
    shuffle,
    stack: () => {
      onChange?.("stack");
      stack();
    },
    sortByCategory,
    sortAlpha,
    flipAll,
    cursor: "grab",
  };
}
