import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { profile } from "./content.js";
import {
  C,
  FONT_BODY,
  FONT_DISPLAY,
  barcode,
  drawCover,
  fitFont,
  makeCanvas,
  roundRect,
  toTexture,
} from "./textures.js";

const BADGE_W = 3.4;
const BADGE_H = 5;
const CLIP_DROP = 0.55; // from ring to top of badge
const ROPE = 4.4; // lanyard length
const GRAVITY = 42;

/* ---------- canvas faces ---------- */

function drawFront(photo) {
  const W = 680;
  const H = 1000;
  const { canvas, ctx } = makeCanvas(W, H);

  ctx.fillStyle = C.white;
  ctx.fillRect(0, 0, W, H);

  // yellow header + slot
  ctx.fillStyle = C.yellow;
  ctx.fillRect(0, 0, W, 190);
  ctx.fillStyle = C.black;
  roundRect(ctx, W / 2 - 70, 34, 140, 26, 13);
  ctx.fill();

  ctx.textAlign = "center";
  ctx.font = `400 50px ${FONT_DISPLAY}`;
  ctx.fillText(profile.role.toUpperCase(), W / 2, 140);

  // photo
  const px = 150;
  const py = 230;
  const pw = W - 300;
  const ph = 430;
  ctx.save();
  roundRect(ctx, px, py, pw, ph, 28);
  ctx.clip();
  if (photo) {
    ctx.filter = "grayscale(1) contrast(1.08)";
    drawCover(ctx, photo, px, py, pw, ph, 0.25);
    ctx.filter = "none";
  } else {
    ctx.fillStyle = C.black;
    ctx.fillRect(px, py, pw, ph);
  }
  ctx.restore();
  ctx.strokeStyle = C.yellow;
  ctx.lineWidth = 10;
  roundRect(ctx, px, py, pw, ph, 28);
  ctx.stroke();

  // name
  ctx.fillStyle = C.black;
  fitFont(ctx, profile.name.toUpperCase(), FONT_DISPLAY, 400, 104, W - 80);
  ctx.fillText(profile.name.toUpperCase(), W / 2, 780);

  ctx.font = `600 27px ${FONT_BODY}`;
  ctx.fillText(profile.company, W / 2, 826);
  ctx.font = `500 25px ${FONT_BODY}`;
  ctx.fillStyle = "rgba(10,10,10,0.6)";
  ctx.fillText(profile.location, W / 2, 862);

  // footer strip
  ctx.fillStyle = C.black;
  ctx.fillRect(0, 900, W, 100);
  ctx.fillStyle = C.white;
  barcode(ctx, 40, 925, 300, 50, 11);
  ctx.textAlign = "right";
  ctx.fillStyle = C.yellow;
  ctx.font = `400 40px ${FONT_DISPLAY}`;
  ctx.fillText("3+ YRS · REACT", W - 40, 968);

  return toTexture(canvas);
}

function drawBack() {
  const W = 680;
  const H = 1000;
  const { canvas, ctx } = makeCanvas(W, H);

  ctx.fillStyle = C.black;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#2a2a2a";
  roundRect(ctx, W / 2 - 70, 34, 140, 26, 13);
  ctx.fill();

  ctx.textAlign = "left";
  ctx.fillStyle = C.yellow;
  ctx.font = `400 104px ${FONT_DISPLAY}`;
  ctx.fillText("CONTACT", 50, 200);

  const rows = [
    ["Phone", profile.phone],
    ["Email", profile.email],
    ["LinkedIn", profile.linkedin],
    ["GitHub", profile.github],
    ["Location", profile.location],
  ];
  let y = 290;
  rows.forEach(([label, value]) => {
    ctx.fillStyle = C.yellow;
    ctx.font = `700 22px ${FONT_BODY}`;
    ctx.fillText(label.toUpperCase(), 50, y);
    ctx.fillStyle = C.white;
    fitFont(ctx, value, FONT_BODY, 600, 38, W - 100);
    ctx.fillText(value, 50, y + 46);
    ctx.fillStyle = "rgba(255,255,255,0.15)";
    ctx.fillRect(50, y + 72, W - 100, 2);
    y += 118;
  });

  ctx.fillStyle = C.yellow;
  ctx.fillRect(0, 900, W, 100);
  ctx.fillStyle = C.black;
  ctx.textAlign = "center";
  ctx.font = `400 44px ${FONT_DISPLAY}`;
  ctx.fillText("LET'S BUILD SOMETHING", W / 2, 966);

  return toTexture(canvas);
}

function drawStrap() {
  const { canvas, ctx } = makeCanvas(64, 1024);
  ctx.fillStyle = C.yellow;
  ctx.fillRect(0, 0, 64, 1024);
  ctx.save();
  ctx.translate(32, 0);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = C.black;
  ctx.font = `400 34px ${FONT_DISPLAY}`;
  ctx.textBaseline = "middle";
  let x = 10;
  const label = "ARIGARAN  ✦  SOFTWARE DEVELOPER  ✦  ";
  while (x < 1024) {
    ctx.fillText(label, x, 0);
    x += ctx.measureText(label).width;
  }
  ctx.restore();
  const tex = toTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/* ---------- ribbon geometry (rebuilt every frame) ---------- */

class Ribbon {
  constructor(material, width = 0.36, segments = 32) {
    this.width = width;
    this.n = segments;
    const count = (segments + 1) * 2;
    this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(count * 3);
    this.uv = new Float32Array(count * 2);
    const normal = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) normal[i * 3 + 2] = 1;
    const index = [];
    for (let i = 0; i < segments; i++) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    this.geo.setIndex(index);
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute("uv", new THREE.BufferAttribute(this.uv, 2));
    this.geo.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
    this.mesh = new THREE.Mesh(this.geo, material);
    this.mesh.castShadow = true;
    this.mesh.frustumCulled = false;
    this._p = new THREE.Vector3();
    this._t = new THREE.Vector3();
  }

  // quadratic bezier a → c → b, z offset for depth
  update(a, c, b, zOffset) {
    const curve = new THREE.QuadraticBezierCurve3(a, c, b);
    const len = curve.getLength();
    for (let i = 0; i <= this.n; i++) {
      const t = i / this.n;
      curve.getPoint(t, this._p);
      curve.getTangent(t, this._t);
      // side vector in the XY plane, perpendicular to tangent
      const sx = -this._t.y;
      const sy = this._t.x;
      const sl = Math.hypot(sx, sy) || 1;
      const hw = this.width / 2;
      const k = i * 6;
      this.pos[k] = this._p.x + (sx / sl) * hw;
      this.pos[k + 1] = this._p.y + (sy / sl) * hw;
      this.pos[k + 2] = this._p.z + zOffset;
      this.pos[k + 3] = this._p.x - (sx / sl) * hw;
      this.pos[k + 4] = this._p.y - (sy / sl) * hw;
      this.pos[k + 5] = this._p.z + zOffset;
      const v = (t * len) / 5.5;
      this.uv[i * 4] = 0;
      this.uv[i * 4 + 1] = v;
      this.uv[i * 4 + 2] = 1;
      this.uv[i * 4 + 3] = v;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.uv.needsUpdate = true;
    this.geo.computeBoundingSphere();
  }
}

/* ---------- badge ---------- */

export function createBadge({ anchor, photo, onFlip }) {
  const group = new THREE.Group();

  // stand: base, pole, yellow arm, hook
  const metal = new THREE.MeshStandardMaterial({ color: 0x151515, metalness: 0.8, roughness: 0.35 });
  const yellow = new THREE.MeshStandardMaterial({ color: C.yellow, roughness: 0.45 });
  const poleX = anchor.x + 3.4;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.25, 40), metal);
  base.position.set(poleX, 0.125, -0.8);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, anchor.y + 0.4, 16), metal);
  pole.position.set(poleX, (anchor.y + 0.4) / 2, -0.8);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.22, 0.22), yellow);
  arm.position.set(anchor.x + 1.6, anchor.y + 0.35, -0.8);
  const armFwd = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.95), yellow);
  armFwd.position.set(anchor.x - 0.25, anchor.y + 0.35, -0.4);
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 10, 24), metal);
  hook.position.set(anchor.x, anchor.y + 0.12, 0);
  [base, pole, arm, armFwd, hook].forEach((m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  });

  // lanyard straps
  const strapMat = new THREE.MeshStandardMaterial({ map: drawStrap(), roughness: 0.85, side: THREE.DoubleSide });
  const strapL = new Ribbon(strapMat);
  const strapR = new Ribbon(strapMat);
  group.add(strapL.mesh, strapR.mesh);

  // badge hierarchy: holder (position) → swing (z rotation) → flip (y rotation)
  const holder = new THREE.Group();
  const swing = new THREE.Group();
  const flip = new THREE.Group();
  holder.add(swing);
  swing.add(flip);
  group.add(holder);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 10, 24), metal);
  ring.rotation.y = Math.PI / 2;
  const clip = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.5, 0.18, 3, 0.06), metal);
  clip.position.y = -0.32;
  swing.add(ring, clip);

  const body = new THREE.Mesh(
    new RoundedBoxGeometry(BADGE_W, BADGE_H, 0.08, 4, 0.03),
    new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15 }),
  );
  body.position.y = -CLIP_DROP - BADGE_H / 2;
  body.castShadow = true;

  const faceGeo = new THREE.PlaneGeometry(BADGE_W - 0.12, BADGE_H - 0.12);
  const front = new THREE.Mesh(faceGeo, new THREE.MeshStandardMaterial({ map: drawFront(photo), roughness: 0.4 }));
  front.position.set(0, body.position.y, 0.042);
  const back = new THREE.Mesh(faceGeo, new THREE.MeshStandardMaterial({ map: drawBack(), roughness: 0.4 }));
  back.position.set(0, body.position.y, -0.042);
  back.rotation.y = Math.PI;
  flip.add(body, front, back);

  const hitMeshes = [body, front, back];

  /* ---------- simulation ---------- */
  const A = anchor.clone();
  const anchorL = A.clone().add(new THREE.Vector3(-0.55, 0, 0));
  const anchorR = A.clone().add(new THREE.Vector3(0.55, 0, 0));
  const P = new THREE.Vector3(A.x, A.y - ROPE, 0);
  const V = new THREE.Vector3();
  const prev = new THREE.Vector3();
  const dragTarget = new THREE.Vector3();
  const dragOffset = new THREE.Vector3();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const tmp = new THREE.Vector3();

  let angle = 0;
  let angVel = 0;
  let twist = 0;
  let twistVel = 0;
  const flipState = { y: 0 };
  let flipped = false;
  let dragging = false;
  let downAt = null;
  let moved = 0;

  function setFlipped(next) {
    flipped = next;
    gsap.to(flipState, { y: flipped ? Math.PI : 0, duration: 0.9, ease: "back.out(1.4)" });
    V.y += 7;
    onFlip?.(flipped);
  }

  function update(dt) {
    dt = Math.min(dt, 1 / 30);
    if (dragging) {
      prev.copy(P);
      P.lerp(dragTarget, 1 - Math.exp(-dt * 28));
      V.subVectors(P, prev).divideScalar(dt);
    } else {
      V.y -= GRAVITY * dt;
      V.multiplyScalar(Math.exp(-dt * 0.9));
      P.addScaledVector(V, dt);
      // rope: can go slack, cannot stretch
      tmp.subVectors(P, A);
      const d = tmp.length();
      if (d > ROPE) {
        tmp.divideScalar(d);
        P.copy(A).addScaledVector(tmp, ROPE);
        const radial = V.dot(tmp);
        if (radial > 0) V.addScaledVector(tmp, -radial);
      }
    }
    P.z = 0;
    if (P.y < A.y - ROPE * 1.15) P.y = A.y - ROPE * 1.15;

    // badge follows the rope direction, with spring lag
    tmp.subVectors(P, A);
    const target = Math.atan2(tmp.x, -tmp.y) * 0.85;
    angVel += (target - angle) * 140 * dt;
    angVel *= Math.exp(-dt * 7);
    angle += angVel * dt;

    twistVel += (-twist * 60 - V.x * 0.25) * dt;
    twistVel *= Math.exp(-dt * 3);
    twist += twistVel * dt;
    twist = THREE.MathUtils.clamp(twist, -0.8, 0.8);

    holder.position.copy(P);
    swing.rotation.z = angle;
    flip.rotation.y = flipState.y + twist;

    // straps: slack sags, taut is straight
    const slack = Math.max(0, ROPE - tmp.length());
    const ctrlL = new THREE.Vector3().lerpVectors(anchorL, P, 0.5);
    const ctrlR = new THREE.Vector3().lerpVectors(anchorR, P, 0.5);
    ctrlL.y -= slack * 0.9;
    ctrlR.y -= slack * 0.9;
    ctrlL.x -= 0.15;
    ctrlR.x += 0.15;
    strapL.update(anchorL, ctrlL, P, 0.01);
    strapR.update(anchorR, ctrlR, P, -0.01);
  }

  /* ---------- pointer ---------- */
  function down({ ray, clientX, clientY }) {
    if (!ray.intersectPlane(plane, tmp)) return false;
    dragging = true;
    dragOffset.subVectors(P, tmp);
    dragTarget.copy(P);
    downAt = { x: clientX, y: clientY, t: performance.now() };
    moved = 0;
    return true;
  }

  function move({ ray, clientX, clientY }) {
    if (!dragging) return;
    moved = Math.max(moved, Math.hypot(clientX - downAt.x, clientY - downAt.y));
    if (!ray.intersectPlane(plane, tmp)) return;
    dragTarget.addVectors(tmp, dragOffset);
    // a little stretch allowed, then it pulls back
    const off = dragTarget.clone().sub(A);
    const max = ROPE * 1.12;
    if (off.length() > max) dragTarget.copy(A).add(off.setLength(max));
    dragTarget.y = Math.max(dragTarget.y, A.y - ROPE * 1.12);
  }

  function up() {
    if (!dragging) return;
    dragging = false;
    const quick = performance.now() - downAt.t < 400;
    if (moved < 6 && quick) setFlipped(!flipped);
    V.clampLength(0, 40);
  }

  // intro: badge falls in from above and swings
  function drop() {
    P.set(A.x + 3.2, A.y + 1.5, 0);
    V.set(-4, 0, 0);
  }

  // gentle nudge (used when the camera arrives)
  function nudge(x = 6) {
    V.x += x;
  }

  return {
    group,
    hitMeshes,
    update,
    down,
    move,
    up,
    drop,
    nudge,
    flip: () => setFlipped(!flipped),
    get flipped() {
      return flipped;
    },
    cursor: "grab",
  };
}
