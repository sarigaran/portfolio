// Final "Say hi" section: character entrance, scroll-revealed contact form,
// details, resume download, and a sad exit if the visitor leaves without interacting.
import { profile } from "./content.js";

const EMAILJS = { key: "user_TTDmetQLYgWCLzHTDgqxm", service: "contact_service", template: "template_contact" };

export function createFinale({ el, character, reduceMotion, onCycleEnd }) {
  const form = el.querySelector("#finaleForm");
  const status = form.querySelector(".f-status");
  const resumeBtn = el.querySelector("#resumeDownload");
  const isNarrow = () => window.matchMedia("(max-width: 760px)").matches;

  let cycle = null;
  let triggers = [];
  let isOpen = false;

  function newCycle() {
    cycle = { entered: false, guided: false, interacted: false, ended: false, pendingGuide: false, pendingEnd: false };
  }
  newCycle();

  /* ---------- interaction tracking ---------- */
  const markInteracted = () => {
    if (!cycle.interacted) cycle.interacted = true;
  };
  form.addEventListener("pointerdown", markInteracted);
  form.addEventListener("focusin", markInteracted);
  resumeBtn.addEventListener("click", () => {
    markInteracted();
    if (cycle.entered) character.happy("Great, enjoy the read!");
  });

  /* ---------- form ---------- */
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    markInteracted();
    status.className = "f-status";
    const fields = [...form.querySelectorAll("[required]")];
    const bad = fields.find((f) => !f.value.trim() || !f.checkValidity());
    fields.forEach((f) => f.classList.toggle("is-invalid", !f.value.trim() || !f.checkValidity()));
    if (bad) {
      status.textContent = "Please add your name, a valid email and a message.";
      bad.focus();
      return;
    }
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    status.textContent = "Sending…";
    try {
      if (typeof emailjs === "undefined") throw new Error("EmailJS not loaded");
      emailjs.init(EMAILJS.key);
      await emailjs.sendForm(EMAILJS.service, EMAILJS.template, form);
      form.reset();
      status.textContent = "Sent! I'll get back to you soon.";
      status.classList.add("is-ok");
      character.happy("Message sent!");
    } catch (err) {
      console.error("EmailJS failed", err);
      // fall back to the visitor's own mail app
      const data = new FormData(form);
      const body = `${data.get("message")}\n\n— ${data.get("name")} (${data.get("email")})`;
      status.innerHTML = `Couldn't send from here. <a href="mailto:${profile.email}?subject=${encodeURIComponent(
        "Hello from your portfolio",
      )}&body=${encodeURIComponent(body)}">Open it in your mail app</a> instead.`;
    } finally {
      btn.disabled = false;
    }
  });

  /* ---------- sequence ---------- */
  async function runEntrance() {
    await character.enter();
    if (!isOpen) return;
    cycle.entered = true;
    if (cycle.pendingGuide) guide();
    if (cycle.pendingEnd) end();
  }

  async function guide() {
    if (cycle.guided) return;
    if (!cycle.entered) {
      cycle.pendingGuide = true;
      return;
    }
    cycle.guided = true;
    await character.guide(isNarrow() ? "up" : "left");
    if (cycle.pendingEnd) end();
  }

  async function end() {
    if (cycle.ended) return;
    if (!cycle.entered || (cycle.pendingGuide && !cycle.guided)) {
      cycle.pendingEnd = true;
      return;
    }
    cycle.ended = true;
    if (cycle.interacted) {
      character.happy();
      return;
    }
    await character.sad();
    if (!isOpen) return;
    // back to the starting stage: next visit starts a fresh cycle
    onCycleEnd?.();
  }

  /* ---------- scroll animations (scroller = the section itself) ---------- */
  function buildTriggers() {
    const st = (vars) => {
      const t = ScrollTrigger.create({ scroller: el, ...vars });
      triggers.push(t);
      return t;
    };
    const tween = (targets, from, to, trig) => {
      const tw = gsap.fromTo(targets, from, { ...to, scrollTrigger: { scroller: el, ...trig } });
      triggers.push(tw.scrollTrigger);
      return tw;
    };

    // progressive reveals tied to scroll position
    el.querySelectorAll(".f-reveal").forEach((item) => {
      tween(
        item,
        { autoAlpha: 0, y: 60 },
        { autoAlpha: 1, y: 0, ease: "none" },
        { trigger: item, start: "top 96%", end: "top 70%", scrub: reduceMotion ? false : 0.6 },
      );
    });
    el.querySelectorAll(".f-detail").forEach((item, i) => {
      tween(
        item,
        { autoAlpha: 0, x: i % 2 ? 40 : -40 },
        { autoAlpha: 1, x: 0, ease: "none" },
        { trigger: item, start: "top 96%", end: "top 75%", scrub: reduceMotion ? false : 0.6 },
      );
    });
    tween(
      ".f-resume",
      { autoAlpha: 0, scale: 0.85 },
      { autoAlpha: 1, scale: 1, ease: "none" },
      { trigger: ".f-resume", start: "top 95%", end: "top 70%", scrub: reduceMotion ? false : 0.6 },
    );

    // character's head follows the scroll
    st({
      trigger: ".finale-content",
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => character.setScroll(self.progress),
    });

    // guide toward the form once it comes into view
    st({ trigger: "#finaleForm", start: "top 80%", once: true, onEnter: guide });

    // reached the very end
    st({
      trigger: "#finaleEnd",
      start: "bottom bottom+=2",
      onEnter: () => {
        if (el.scrollTop > 40) end();
      },
    });
  }

  function killTriggers() {
    triggers.forEach((t) => t?.kill());
    triggers = [];
  }

  /* ---------- open / close ---------- */
  function open() {
    if (isOpen) return;
    isOpen = true;
    newCycle();
    el.hidden = false;
    el.scrollTop = 0;
    document.body.classList.add("finale-open");
    if (reduceMotion) {
      gsap.set(el, { autoAlpha: 1 });
    } else {
      gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: "power2.out" });
      // headline words rise in
      gsap.fromTo(
        ".f-title .w",
        { yPercent: 110 },
        { yPercent: 0, duration: 1, stagger: 0.08, ease: "power4.out", delay: 0.2 },
      );
      gsap.fromTo(".f-hero .f-fade", { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.1, delay: 0.6 });
    }

    character.resize();
    buildTriggers();
    ScrollTrigger.refresh();
    gsap.delayedCall(reduceMotion ? 0 : 0.5, runEntrance);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    killTriggers();
    character.reset();
    document.body.classList.remove("finale-open");
    gsap.to(el, {
      autoAlpha: 0,
      duration: 0.4,
      onComplete: () => {
        if (!isOpen) el.hidden = true;
      },
    });
  }

  return {
    open,
    close,
    get isOpen() {
      return isOpen;
    },
    get atTop() {
      return el.scrollTop <= 0;
    },
  };
}
