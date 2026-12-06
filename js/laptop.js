import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { profile, projects } from "./content.js";
import { downloadResume } from "./download.js";
import { C, FONT_BODY, FONT_DISPLAY, drawCover, fitFont, makeCanvas, roundRect, toTexture, wrapText } from "./textures.js";

const SW = 1600;
const SH = 1012;
const OPEN = -0.22;
const CLOSED = Math.PI / 2;

function drawKeyboard() {
  const W = 1280;
  const H = 880;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.fillStyle = "#121212";
  ctx.fillRect(0, 0, W, H);
  // keys
  const rows = [14, 14, 13, 12, 11];
  const kx = 90;
  let ky = 60;
  const kw = 70;
  const gap = 8;
  rows.forEach((n, r) => {
    const rowW = n * kw + (n - 1) * gap;
    let x = kx + (W - 2 * kx - rowW) / 2;
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = "#050505";
      roundRect(ctx, x, ky, kw, 60, 10);
      ctx.fill();
      x += kw + gap;
    }
    ky += 68;
  });
  // space bar row
  ctx.fillStyle = "#050505";
  roundRect(ctx, W / 2 - 260, ky, 520, 60, 10);
  ctx.fill();
  // trackpad
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 3;
  roundRect(ctx, W / 2 - 280, 520, 560, 320, 26);
  ctx.stroke();
  return toTexture(canvas);
}

// Simple map-like illustration for YoloWorks (route planning / field force)
function drawRouteArt(ctx, x, y, w, h) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 24);
  ctx.clip();
  ctx.fillStyle = "#151515";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(255,255,255,0.07)";
  ctx.lineWidth = 2;
  for (let gx = x; gx < x + w; gx += 40) {
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
    ctx.stroke();
  }
  for (let gy = y; gy < y + h; gy += 40) {
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.stroke();
  }
  const pts = [
    [0.12, 0.8],
    [0.3, 0.55],
    [0.52, 0.66],
    [0.66, 0.32],
    [0.88, 0.2],
  ].map(([px, py]) => [x + px * w, y + py * h]);
  ctx.strokeStyle = C.yellow;
  ctx.lineWidth = 6;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.stroke();
  ctx.setLineDash([]);
  pts.forEach(([px, py], i) => {
    ctx.fillStyle = i === pts.length - 1 ? C.yellow : C.white;
    ctx.beginPath();
    ctx.arc(px, py, i === pts.length - 1 ? 18 : 11, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = C.white;
  ctx.font = `700 22px ${FONT_BODY}`;
  ctx.fillText("ROUTE · BEAT · TEAM", x + 24, y + 42);
  ctx.restore();
}

export function createLaptop({ position, images = {} }) {
  const group = new THREE.Group();
  group.position.copy(position);

  const shell = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, metalness: 0.85, roughness: 0.32 });

  const base = new THREE.Mesh(new RoundedBoxGeometry(6.4, 0.22, 4.4, 3, 0.08), shell);
  base.position.y = 0.11;
  base.castShadow = true;
  base.receiveShadow = true;

  const keys = new THREE.Mesh(
    new THREE.PlaneGeometry(6.0, 4.1),
    new THREE.MeshStandardMaterial({ map: drawKeyboard(), roughness: 0.6, metalness: 0.2 }),
  );
  keys.rotation.x = -Math.PI / 2;
  keys.position.set(0, 0.222, 0.02);

  const hinge = new THREE.Group();
  hinge.position.set(0, 0.29, -2.12);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(6.4, 4.2, 0.12, 3, 0.05), shell);
  lid.position.y = 2.1;
  lid.castShadow = true;

  const screenMat = new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 3.8), screenMat);
  screen.position.set(0, 2.12, 0.062);

  // yellow logo dot on the back of the lid
  const logo = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 32),
    new THREE.MeshStandardMaterial({ color: C.yellow, roughness: 0.3, metalness: 0.3 }),
  );
  logo.position.set(0, 2.1, -0.062);
  logo.rotation.y = Math.PI;

  hinge.add(lid, screen, logo);
  hinge.rotation.x = CLOSED;
  group.add(base, keys, hinge);

  // light the desk when the screen is on
  const glow = new THREE.PointLight(0xffffff, 0, 9, 2);
  glow.position.set(0, 2.2, 1.2);
  group.add(glow);

  /* ---------- screen UI ---------- */
  const { canvas, ctx } = makeCanvas(SW, SH);
  const tex = toTexture(canvas);
  screenMat.map = tex;

  let current = 0;
  let regions = [];
  // horizontal scroll for wide preview images
  const PREVIEW = { x: 1140, y: 130, w: 420, h: 560 };
  const TRACK = { x: PREVIEW.x, y: PREVIEW.y + PREVIEW.h + 18, w: PREVIEW.w, h: 14 };
  const pan = { x: 0, max: 0, thumbW: PREVIEW.w };
  const wipe = { p: 0, dir: 1 };
  const power = { v: 0 };

  function button(x, y, w, h, label, { solid = true, action, disabled = false } = {}) {
    roundRect(ctx, x, y, w, h, h / 2);
    if (disabled) {
      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.55)";
    } else if (solid) {
      ctx.fillStyle = C.yellow;
      ctx.fill();
      ctx.fillStyle = C.black;
    } else {
      ctx.strokeStyle = C.yellow;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = C.yellow;
    }
    ctx.textAlign = "center";
    ctx.font = `700 26px ${FONT_BODY}`;
    ctx.fillText(label, x + w / 2, y + h / 2 + 9);
    ctx.textAlign = "left";
    if (action && !disabled) regions.push({ x, y, w, h, action });
  }

  function draw() {
    regions = [];
    const p = projects[current];
    ctx.textAlign = "left";

    ctx.fillStyle = C.black;
    ctx.fillRect(0, 0, SW, SH);

    // browser bar
    ctx.fillStyle = "#161616";
    ctx.fillRect(0, 0, SW, 76);
    [C.white, C.yellow, C.white].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.globalAlpha = i === 1 ? 1 : 0.35;
      ctx.beginPath();
      ctx.arc(40 + i * 34, 38, 11, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    roundRect(ctx, 420, 18, 760, 40, 20);
    ctx.fillStyle = "#0a0a0a";
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = `500 22px ${FONT_BODY}`;
    ctx.textAlign = "center";
    const urlText = p.url ? p.url.replace(/^https?:\/\//, "") : `work / ${p.id}`;
    ctx.fillText(urlText, 800, 46);
    ctx.textAlign = "left";

    // sidebar
    ctx.fillStyle = "#101010";
    ctx.fillRect(0, 76, 400, SH - 76);
    ctx.fillStyle = C.white;
    ctx.font = `400 64px ${FONT_DISPLAY}`;
    ctx.fillText("WORK", 40, 170);
    ctx.fillStyle = C.yellow;
    ctx.fillText(".", 40 + ctx.measureText("WORK").width, 170);

    let sy = 210;
    projects.forEach((proj, i) => {
      const active = i === current;
      roundRect(ctx, 24, sy, 352, 120, 20);
      ctx.fillStyle = active ? C.yellow : "rgba(255,255,255,0.04)";
      ctx.fill();
      ctx.fillStyle = active ? C.black : C.white;
      ctx.font = `400 44px ${FONT_DISPLAY}`;
      ctx.fillText(proj.name.toUpperCase(), 48, sy + 56);
      ctx.font = `600 20px ${FONT_BODY}`;
      ctx.fillStyle = active ? "rgba(10,10,10,0.7)" : "rgba(255,255,255,0.55)";
      ctx.fillText(proj.dates, 48, sy + 92);
      regions.push({ x: 24, y: sy, w: 352, h: 120, action: () => show(i) });
      sy += 136;
    });

    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = `600 20px ${FONT_BODY}`;
    ctx.fillText("ELSEWHERE", 40, SH - 210);
    button(40, SH - 180, 320, 62, "Download Resume ↓", { solid: false, action: downloadResume });
    button(40, SH - 100, 320, 62, "GitHub ↗", { solid: false, action: () => window.open(profile.githubHref, "_blank", "noopener") });

    // main
    const mx = 460;
    ctx.fillStyle = C.yellow;
    const roleLine = `${p.role.toUpperCase()} · ${p.company.toUpperCase()}`;
    fitFont(ctx, roleLine, FONT_BODY, 700, 22, 640);
    ctx.fillText(roleLine, mx, 150);

    ctx.fillStyle = C.white;
    fitFont(ctx, p.name.toUpperCase(), FONT_DISPLAY, 400, 132, 640);
    ctx.fillText(p.name.toUpperCase(), mx, 280);

    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.font = `500 30px ${FONT_BODY}`;
    ctx.fillText(p.tagline, mx, 330);

    // bullets
    let by = 400;
    ctx.font = `500 25px ${FONT_BODY}`;
    p.points.forEach((pt) => {
      ctx.fillStyle = C.yellow;
      ctx.fillRect(mx, by - 10, 12, 12);
      ctx.fillStyle = C.white;
      by = wrapText(ctx, pt, mx + 30, by, 600, 34, 2) + 12;
    });

    // stack chips
    let cx = mx;
    let cy = Math.max(by + 6, 800);
    ctx.font = `600 21px ${FONT_BODY}`;
    p.stack.forEach((s) => {
      const w = ctx.measureText(s).width + 32;
      if (cx + w > mx + 640) {
        cx = mx;
        cy += 52;
      }
      roundRect(ctx, cx, cy, w, 40, 20);
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = C.white;
      ctx.fillText(s, cx + 16, cy + 27);
      cx += w + 10;
    });

    // preview on the right
    const { x: ix, y: iy, w: iw, h: ih } = PREVIEW;
    const img = p.image && images[p.image];
    if (img) {
      // full height, scroll sideways for the rest
      const scale = ih / img.height;
      const fullW = img.width * scale;
      pan.max = Math.max(0, fullW - iw);
      pan.x = Math.min(Math.max(pan.x, 0), pan.max);
      pan.thumbW = pan.max ? Math.max(60, (iw * iw) / fullW) : iw;

      ctx.fillStyle = C.white;
      ctx.save();
      roundRect(ctx, ix, iy, iw, ih, 24);
      ctx.fill();
      ctx.clip();
      const sw = Math.min(iw / scale, img.width);
      ctx.drawImage(img, pan.x / scale, 0, sw, img.height, ix, iy, sw * scale, ih);
      ctx.restore();
      ctx.strokeStyle = C.yellow;
      ctx.lineWidth = 4;
      roundRect(ctx, ix, iy, iw, ih, 24);
      ctx.stroke();

      if (pan.max) {
        // scrollbar
        roundRect(ctx, TRACK.x, TRACK.y, TRACK.w, TRACK.h, TRACK.h / 2);
        ctx.fillStyle = "rgba(255,255,255,0.14)";
        ctx.fill();
        const tx = TRACK.x + (TRACK.w - pan.thumbW) * (pan.x / pan.max);
        roundRect(ctx, tx, TRACK.y, pan.thumbW, TRACK.h, TRACK.h / 2);
        ctx.fillStyle = C.yellow;
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.font = `600 18px ${FONT_BODY}`;
        ctx.textAlign = "center";
        ctx.fillText("← drag to scroll →", ix + iw / 2, TRACK.y + 44);
        ctx.textAlign = "left";
      }
    } else {
      pan.max = 0;
      drawRouteArt(ctx, ix, iy, iw, ih);
    }

    const by0 = iy + ih + 76;
    if (p.url) {
      button(ix, by0, iw, 72, "Open live site ↗", { action: () => window.open(p.url, "_blank", "noopener") });
    } else {
      button(ix, by0, iw, 72, "Company product · private", { disabled: true });
      button(ix, by0 + 88, iw, 66, "Ask me about it", {
        solid: false,
        action: () => (window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent(p.name + " demo")}`),
      });
    }

    // transition wipe
    if (wipe.p > 0) {
      ctx.fillStyle = C.yellow;
      if (wipe.dir > 0) ctx.fillRect(400, 76, (SW - 400) * wipe.p, SH - 76);
      else ctx.fillRect(400 + (SW - 400) * (1 - wipe.p), 76, (SW - 400) * wipe.p, SH - 76);
    }

    tex.needsUpdate = true;
  }

  function show(i) {
    if (i === current) return;
    gsap.killTweensOf(wipe);
    wipe.dir = 1;
    gsap
      .timeline({ onUpdate: draw })
      .to(wipe, { p: 1, duration: 0.3, ease: "power2.in" })
      .add(() => {
        current = i;
        pan.x = 0;
        wipe.dir = -1;
      })
      .to(wipe, { p: 0, duration: 0.35, ease: "power2.out" })
      .add(hintPan);
  }

  // one gentle pan to the end and back so people notice it scrolls (runs once per switch)
  function hintPan() {
    if (!pan.max) return;
    gsap.killTweensOf(pan);
    gsap
      .timeline({ onUpdate: draw, delay: 0.4 })
      .to(pan, { x: pan.max, duration: 1.6, ease: "power2.inOut" })
      .to(pan, { x: 0, duration: 1.2, ease: "power2.inOut" }, "+=0.4");
  }

  draw();

  /* ---------- open / close ---------- */
  let isOpen = false;
  function open() {
    if (isOpen) return;
    isOpen = true;
    gsap.killTweensOf([hinge.rotation, power]);
    gsap.to(hinge.rotation, { x: OPEN, duration: 1.4, ease: "power3.inOut" });
    gsap.to(power, {
      v: 1,
      duration: 0.8,
      delay: 0.9,
      ease: "power2.out",
      onUpdate: () => {
        screenMat.color.setScalar(power.v);
        glow.intensity = power.v * 6;
      },
    });
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    gsap.killTweensOf([hinge.rotation, power]);
    gsap.to(power, {
      v: 0,
      duration: 0.3,
      onUpdate: () => {
        screenMat.color.setScalar(power.v);
        glow.intensity = power.v * 6;
      },
    });
    gsap.to(hinge.rotation, { x: CLOSED, duration: 1.1, ease: "power3.inOut", delay: 0.15 });
  }

  /* ---------- pointer ---------- */
  function regionAt(uv) {
    const x = uv.x * SW;
    const y = (1 - uv.y) * SH;
    return regions.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  }

  const toCanvas = (uv) => ({ x: uv.x * SW, y: (1 - uv.y) * SH });
  const inRect = (pt, r, pad = 0) => pt.x >= r.x - pad && pt.x <= r.x + r.w + pad && pt.y >= r.y - pad && pt.y <= r.y + r.h + pad;
  const screenCaster = new THREE.Raycaster();
  function uvFromRay(ray) {
    screenCaster.ray.copy(ray);
    return screenCaster.intersectObject(screen, false)[0]?.uv;
  }

  let pending = null;
  let drag = null;
  function down({ object, uv }) {
    if (!isOpen) {
      open();
      return true;
    }
    pending = null;
    drag = null;
    if (object !== screen || !uv) return true;
    const pt = toCanvas(uv);
    if (pan.max && inRect(pt, TRACK, 14)) {
      gsap.killTweensOf(pan);
      const thumbX = TRACK.x + (TRACK.w - pan.thumbW) * (pan.x / pan.max);
      if (pt.x < thumbX || pt.x > thumbX + pan.thumbW) {
        // click on the track: jump there
        pan.x = ((pt.x - TRACK.x - pan.thumbW / 2) / (TRACK.w - pan.thumbW)) * pan.max;
        draw();
      }
      drag = { mode: "thumb", startX: pt.x, startPan: pan.x };
    } else if (pan.max && inRect(pt, PREVIEW)) {
      gsap.killTweensOf(pan);
      drag = { mode: "image", startX: pt.x, startPan: pan.x };
    } else {
      pending = regionAt(uv);
    }
    return true;
  }
  function move({ ray }) {
    if (!drag) return;
    const uv = uvFromRay(ray);
    if (!uv) return;
    const dx = toCanvas(uv).x - drag.startX;
    const k = drag.mode === "thumb" ? pan.max / Math.max(TRACK.w - pan.thumbW, 1) : -1;
    pan.x = Math.min(Math.max(drag.startPan + dx * k, 0), pan.max);
    draw();
  }
  function up({ moved }) {
    if (pending && moved < 8) pending.action();
    pending = null;
    drag = null;
  }
  function hover({ object, uv }) {
    if (!isOpen) return "pointer";
    if (object !== screen || !uv) return null;
    const pt = toCanvas(uv);
    if (pan.max && (inRect(pt, TRACK, 14) || inRect(pt, PREVIEW))) return "grab";
    if (regionAt(uv)) return "pointer";
    return null;
  }

  return {
    group,
    hitMeshes: [screen, lid, base, keys],
    open,
    close,
    down,
    move,
    up,
    hover,
    show,
    get isOpen() {
      return isOpen;
    },
  };
}
