// All resume content lives here. Edit this file to update the site.

export const profile = {
  name: "Arigaran S",
  short: "ARIGARAN",
  role: "Software Developer",
  company: "Vish Gyana Technology Solutions",
  location: "Chennai, India",
  phone: "+91 93455 38396",
  phoneHref: "tel:+919345538396",
  email: "arigaran1504@gmail.com",
  linkedin: "linkedin.com/in/arigaran-s",
  linkedinHref: "https://www.linkedin.com/in/arigaran-s-781370219/",
  github: "github.com/sarigaran",
  githubHref: "https://github.com/sarigaran",
  resume: "./assets/Arigaran_S_Resume.pdf",
  photo: "./assets/arigaran.jpeg",
  summary:
    "Software Developer with 3+ years of experience building scalable, responsive web applications using React.js, JavaScript (ES6+), Redux Toolkit, React Query, Ant Design, Nx Monorepo and Vite. Currently building frontend modules for YoloWorks, a business and field force management SaaS platform. Working knowledge of Python, Django and Frappe, and a Claude Certified Architect – Foundations, applying AI-assisted development and MCP to speed up delivery.",
};

// 19 cards in the deck. `cat` drives sorting; `note` is printed on the back.
export const skills = [
  { name: "React.js", cat: "Frontend", note: "Main tool for 3+ years — YoloWorks and VetNVet." },
  { name: "JavaScript", sub: "ES6+", cat: "Frontend", note: "Modern JS across every module I ship." },
  { name: "HTML5", cat: "Frontend", note: "Semantic, accessible markup." },
  { name: "CSS3", cat: "Frontend", note: "Layouts, motion and responsive styling." },
  { name: "Redux Toolkit", cat: "Frontend", note: "App state for YoloWorks modules." },
  { name: "React Query", cat: "Frontend", note: "Server data fetching and caching." },
  { name: "Ant Design", cat: "Frontend", note: "Reusable UI components at both jobs." },
  { name: "Responsive UI", cat: "Frontend", note: "Screens that work from phone to desktop." },
  { name: "Nx Monorepo", cat: "Build", note: "Organising and scaling frontend apps." },
  { name: "Vite", cat: "Build", note: "Fast builds inside the Nx workspace." },
  { name: "npm · nvm", cat: "Build", note: "Packages and Node version control." },
  { name: "Python", cat: "Backend", note: "Full-stack support work." },
  { name: "Django", cat: "Backend", note: "Backend features and APIs." },
  { name: "Frappe", cat: "Backend", note: "Frappe Framework for business apps." },
  { name: "REST APIs", cat: "APIs", note: "Connecting frontend and backend services." },
  { name: "Claude", cat: "AI", note: "Claude Certified Architect – Foundations." },
  { name: "MCP", cat: "AI", note: "Model Context Protocol for debugging and delivery." },
  { name: "Agentic AI", sub: "Workflows", cat: "AI", note: "AI-assisted development in daily work." },
  { name: "Git · GitHub", sub: "VS Code · Cursor", cat: "Tools", note: "Version control and editors I use daily." },
];

export const categoryOrder = ["Frontend", "Build", "Backend", "APIs", "AI", "Tools"];

// Shown on the MacBook screen. Add a `url` to enable the "Open live site" button.
export const projects = [
  {
    id: "yoloworks",
    name: "YoloWorks",
    tagline: "Business & field force management SaaS",
    company: "Vish Gyana Technology Solutions",
    role: "Software Developer",
    dates: "Mar 2025 — Present",
    url: "", // TODO: add the public URL if there is one
    image: null,
    stack: ["React.js", "Redux Toolkit", "React Query", "Ant Design", "Nx", "Vite", "Python", "Django"],
    points: [
      "Frontend modules for a field force management SaaS platform.",
      "Customer management, route planning, beat allocation, employee tracking.",
      "Inventory, manufacturing, sales and purchase modules.",
      "Reusable UI components and responsive screens with Ant Design.",
      "State and server data with Redux Toolkit and React Query.",
      "Nx monorepo with Vite; REST APIs; Python, Django, Frappe; Claude + MCP.",
    ],
  },
  {
    id: "vetnvet",
    name: "VetNVet",
    tagline: "Veterinary hospital management",
    company: "Dart Innovations and Technologies",
    role: "Software Developer",
    dates: "Apr 2023 — Feb 2025",
    url: "", // TODO: add the public URL if there is one
    image: "./assets/vetnvet.png",
    stack: ["React.js", "Ant Design", "REST APIs"],
    points: [
      "Built the frontend of a veterinary hospital management product.",
      "Appointment booking, rescheduling and patient visit tracking.",
      "Pet owner and patient profiles with medical details and history.",
      "Visit records, payment and billing, appointment notifications.",
      "Reusable responsive components integrated with REST APIs.",
    ],
  },
];

export const credentials = {
  certification: { title: "Claude Certified Architect", sub: "Foundations", issuer: "Anthropic" },
  education: {
    title: "B.E. Computer Science",
    sub: "and Engineering",
    issuer: "Mount Zion College of Engineering and Technology",
    dates: "2018 — 2022",
  },
};
