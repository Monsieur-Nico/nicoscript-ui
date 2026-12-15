// The gallery's only script: the level slider and the copy buttons. The components themselves use none.
const src = JSON.parse(document.getElementById("sources").textContent);
const build = document.querySelector("[data-levels]");
const slider = build.querySelector(".slider");
const range = slider.querySelector("input");
const styles = [...document.querySelectorAll("style[data-level]")];
const blocks = [...build.querySelectorAll(".code .lv")];
const ticks = [...slider.querySelectorAll("[data-go]")];
// A style's shelf (every level side by side) has a button per level too.
const shelfButtons = [...document.querySelectorAll(".shelf [data-go]")];
const now = Object.fromEntries([...build.querySelectorAll("[data-now]")].map((el) => [el.dataset.now, el]));
const levelButton = build.querySelector('[data-copy="level"]');
// Levels are numbered by their files: most start at 1, a style with a base starts at 0.
const first = +range.min;
const max = +range.max;
let level = max;

function show(n) {
  level = n;
  const meta = src.meta[n - first];
  styles.forEach((s) => (s.disabled = +s.dataset.level > n));
  blocks.forEach((b) => {
    b.hidden = +b.dataset.level > n;
    b.classList.toggle("is-new", +b.dataset.level === n);
  });
  ticks.forEach((t) => {
    t.setAttribute("aria-pressed", String(+t.dataset.go === n));
    t.classList.toggle("is-done", +t.dataset.go < n);
  });
  shelfButtons.forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.go === n)));
  range.value = n;
  range.setAttribute("aria-valuetext", `Level ${n}: ${meta.name}`);
  range.style.setProperty("--fill", `${((n - first) / (max - first)) * 100}%`);
  now.n.textContent = n;
  now.name.textContent = meta.name;
  now.blurb.textContent = meta.blurb;
  now.file.textContent = `levels/${meta.file}`;
  now.size.textContent = meta.size;
  now.n.closest(".level-now").style.setProperty("--lv", ticks[n - first].style.getPropertyValue("--lv"));
  levelButton.textContent = `Copy level ${n}`;
  openDemo();
}

// A demo that is a popover (the tooltip) starts open and opens again at each level, so every level shows.
const demoPopover = build.querySelector(".stage [popover]");
function openDemo() {
  if (demoPopover && !demoPopover.matches(":popover-open")) demoPopover.showPopover();
}

range.addEventListener("input", () => show(+range.value));
[...ticks, ...shelfButtons].forEach((t) => t.addEventListener("click", () => show(+t.dataset.go)));
slider.hidden = false;
openDemo();

const toast = document.querySelector(".toast");
let toastTimer;
function say(text) {
  toast.textContent = text;
  toast.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-on"), 2200);
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = Object.assign(document.createElement("textarea"), { value: text });
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;opacity:0";
    document.body.append(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
}

const what = {
  markup: () => [src.markup, "Markup copied"],
  level: () => [src.levels[level - first], `Level ${level} copied`],
  component: () => [src.component, `All ${src.levels.length} levels copied`],
  tokens: () => [src.tokens, "tokens.css copied"],
};
document.querySelectorAll("[data-copy]").forEach((b) =>
  b.addEventListener("click", async () => {
    const [text, message] = what[b.dataset.copy]();
    await copy(text);
    say(message);
  }),
);
