import { profile } from "./content.js";

const FILE_NAME = "Arigaran_S_Resume.pdf";

// Force a real download (not an in-browser preview) of the resume.
export async function downloadResume() {
  try {
    const res = await fetch(profile.resume);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = FILE_NAME;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (err) {
    // fall back to opening the file directly
    console.error("Resume download failed", err);
    window.open(profile.resume, "_blank", "noopener");
  }
}

// Make every element matching the selector download the resume on click.
export function bindResumeLinks(selector = "[data-resume]") {
  document.addEventListener("click", (e) => {
    const link = e.target.closest(selector);
    if (!link) return;
    e.preventDefault();
    downloadResume();
  });
}
