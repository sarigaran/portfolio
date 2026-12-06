import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { credentials, profile } from "./content.js";
import { downloadResume } from "./download.js";
import { C, FONT_BODY, FONT_DISPLAY, fitFont, makeCanvas, toTexture, wrapText } from "./textures.js";

function drawPlaque(kind, item) {
  const W = 1000;
  const H = 720;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.fillStyle = C.black;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(255,214,10,0.5)";
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  ctx.fillStyle = C.yellow;
  ctx.font = `700 28px ${FONT_BODY}`;
  ctx.textAlign = "left";
  ctx.fillText(kind.toUpperCase(), 80, 120);
  ctx.fillRect(80, 142, 70, 6);

  ctx.fillStyle = C.white;
  const title = item.title.toUpperCase();
  fitFont(ctx, title, FONT_DISPLAY, 400, 112, W - 160);
  ctx.fillText(title, 80, 290);

  ctx.fillStyle = C.yellow;
  ctx.font = `400 64px ${FONT_DISPLAY}`;
  ctx.fillText(item.sub.toUpperCase(), 80, 380);

  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.font = `500 34px ${FONT_BODY}`;
  const end = wrapText(ctx, item.issuer, 80, 480, W - 160, 46, 2);
  if (item.dates) {
    ctx.fillStyle = C.white;
    ctx.font = `700 30px ${FONT_BODY}`;
    ctx.fillText(item.dates, 80, end + 30);
  }

  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.font = `600 22px ${FONT_BODY}`;
  ctx.fillText(profile.name.toUpperCase(), 80, H - 76);
  return toTexture(canvas);
}

function drawResumeSheet() {
  const W = 850;
  const H = 1100;
  const { canvas, ctx } = makeCanvas(W, H);
  ctx.fillStyle = "#f7f7f5";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C.black;
  ctx.textAlign = "center";
  ctx.font = `400 64px ${FONT_DISPLAY}`;
  ctx.fillText(profile.name.toUpperCase(), W / 2, 110);
  ctx.font = `500 22px ${FONT_BODY}`;
  ctx.fillText(`${profile.location} · ${profile.email}`, W / 2, 150);
  ctx.textAlign = "left";
  // section blocks with faux lines
  let y = 220;
  ["SUMMARY", "SKILLS", "EXPERIENCE", "CERTIFICATIONS", "EDUCATION"].forEach((h, s) => {
    ctx.fillStyle = C.black;
    ctx.font = `700 24px ${FONT_BODY}`;
    ctx.fillText(h, 70, y);
    ctx.fillRect(70, y + 12, W - 140, 2);
    y += 44;
    const lines = [4, 4, 8, 1, 2][s];
    ctx.fillStyle = "rgba(10,10,10,0.18)";
    for (let i = 0; i < lines; i++) {
      ctx.fillRect(70, y, (W - 140) * (0.7 + ((i * 37) % 30) / 100), 12);
      y += 26;
    }
    y += 34;
  });
  // yellow sticker
  ctx.save();
  ctx.translate(W - 190, H - 150);
  ctx.rotate(-0.18);
  ctx.fillStyle = C.yellow;
  ctx.beginPath();
  ctx.arc(0, 0, 110, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.black;
  ctx.textAlign = "center";
  ctx.font = `400 44px ${FONT_DISPLAY}`;
  ctx.fillText("TAP TO", 0, -6);
  ctx.fillText("SAVE", 0, 40);
  ctx.restore();
  return toTexture(canvas);
}

export function createCredentials({ position }) {
  const group = new THREE.Group();
  group.position.copy(position);

  const frameMat = new THREE.MeshStandardMaterial({ color: C.yellow, roughness: 0.4 });
  const standMat = new THREE.MeshStandardMaterial({ color: 0x151515, metalness: 0.7, roughness: 0.4 });

  const frames = [];
  function makeFrame(kind, item, x, yaw) {
    const pivot = new THREE.Group(); // rotates around the bottom edge
    pivot.position.set(x, 0, -1);
    pivot.rotation.y = yaw;
    const tilt = new THREE.Group();
    tilt.rotation.x = -0.18;
    pivot.add(tilt);

    const frame = new THREE.Mesh(new RoundedBoxGeometry(5.2, 3.8, 0.22, 3, 0.06), frameMat);
    frame.position.y = 1.95;
    frame.castShadow = true;
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(4.8, 3.456),
      new THREE.MeshStandardMaterial({ map: drawPlaque(kind, item), roughness: 0.55 }),
    );
    face.position.set(0, 1.95, 0.115);
    tilt.add(frame, face);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.12, 1.2), standMat);
    foot.position.set(0, 0.06, -0.3);
    foot.castShadow = true;
    foot.receiveShadow = true;
    pivot.add(foot);

    group.add(pivot);
    const f = { pivot, tilt, meshes: [frame, face] };
    f.meshes.forEach((m) => (m.userData.frame = f));
    frames.push(f);
    return f;
  }

  makeFrame("Certification", credentials.certification, -3.0, 0.22);
  makeFrame("Education", credentials.education, 3.0, -0.22);

  // resume sheet on the desk
  const sheet = new THREE.Mesh(
    new THREE.PlaneGeometry(2.55, 3.3),
    new THREE.MeshStandardMaterial({ map: drawResumeSheet(), roughness: 0.9 }),
  );
  sheet.rotation.x = -Math.PI / 2;
  sheet.rotation.z = 0.12;
  sheet.position.set(0.2, 0.012, 2.6);
  sheet.receiveShadow = true;
  sheet.userData.sheet = true;
  group.add(sheet);

  function wobble(f) {
    gsap.killTweensOf(f.tilt.rotation);
    gsap
      .timeline()
      .to(f.tilt.rotation, { x: -0.55, duration: 0.35, ease: "power2.out" })
      .to(f.tilt.rotation, { x: -0.18, duration: 1.2, ease: "elastic.out(1.2, 0.35)" });
  }

  function down({ object }) {
    if (object.userData.frame) wobble(object.userData.frame);
    if (object.userData.sheet) {
      gsap
        .timeline()
        .to(sheet.position, { y: 0.4, duration: 0.2 })
        .to(sheet.position, { y: 0.012, duration: 0.4, ease: "bounce.out" });
      downloadResume();
    }
    return true;
  }

  function intro() {
    frames.forEach((f, i) => {
      gsap.fromTo(
        f.tilt.rotation,
        { x: -Math.PI / 2 },
        { x: -0.18, duration: 1.4, delay: 0.2 + i * 0.15, ease: "elastic.out(1, 0.5)" },
      );
    });
  }

  return {
    group,
    hitMeshes: [...frames.flatMap((f) => f.meshes), sheet],
    down,
    move() {},
    up() {},
    hover: () => "pointer",
    intro,
  };
}
