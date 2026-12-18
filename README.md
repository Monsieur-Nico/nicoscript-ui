# NicoScript UI

Components and styles in plain CSS, with zero JavaScript, each one built level by level. Every component is
a small piece of HTML and a few levels of CSS: start with level 1 and stop at any level you like, or take
them all. The *Level by Level* videos build each one on screen from these exact files.

**Gallery:** [monsieur-nico.github.io/nicoscript-ui](https://monsieur-nico.github.io/nicoscript-ui/): every
component live, with a slider that builds it level by level and buttons to copy the markup and the CSS.

## Components

| Component | Levels | Notes |
| --- | --- | --- |
| [Toggle switch](https://monsieur-nico.github.io/nicoscript-ui/toggle/) ([code](components/toggle)) | 1 Track · 2 Thumb · 3 Switch · 4 Spring · 5 Squircle | A real checkbox underneath, so keyboards and screen readers work. Stays still with reduced motion. Squircle corners in Chrome and Edge, a round pill elsewhere. |
| [Tooltip](https://monsieur-nico.github.io/nicoscript-ui/tooltip/) ([code](components/tooltip)) | 1 Bubble · 2 Anchor · 3 Flip · 4 Arrow · 5 Slide · 6 Everywhere | A hint popover tied to its button with anchor positioning; flips below when there's no room above. Opens with `interestfor` in Chrome and Edge (Escape closes it), and with `:hover` and `:focus-visible` everywhere else. The arrow follows the flip where anchored container queries exist (Chrome, Edge). Only a fade with reduced motion. |
| [Dialog](https://monsieur-nico.github.io/nicoscript-ui/dialog/) ([code](components/dialog)) | 1 Card · 2 Backdrop · 3 Actions · 4 Fade · 5 Spring | A real `<dialog>` opened as a modal by `command="show-modal"`: focus moves in, Tab stays inside, Escape and a click outside close it. Fades in and out of the top layer where `transition-behavior: allow-discrete` exists. Only a fade with reduced motion. |
| [Corner shapes](https://monsieur-nico.github.io/nicoscript-ui/corner-shapes/) ([code](components/corner-shapes)) | 0 Base · 1 Squircle · 2 Scoop · 3 Bevel · 4 Mix | An app icon and a button, a coupon, a price tag and chat bubbles, with no images: one property, `corner-shape`. Level 0 is the round version every browser gets; each level after it adds `corner-shape` behind `@supports`, drawn in Chrome and Edge 139+ (Firefox and Safari only have it in preview builds so far). Nothing moves. |

## Use it

Copy `tokens/tokens.css` once, then the component's markup and CSS:

```html
<label class="toggle">
  <input type="checkbox" role="switch">
  <span class="track"></span>
  Wi-Fi
</label>
```

`npm run build` writes the ready-to-copy CSS to `dist/`: one file per component (`dist/toggle.css`) and the
whole library with the tokens first (`dist/nicoscript-ui.css`).

## How it's organised

```
tokens/tokens.css             colours, radius: every component reads these (--ns-*)
components/<name>/
  <name>.html                 the markup
  levels/1-<step>.css …       one file per level, 3 to 6, in order; each adds to the one before
  levels/0-<base>.css         optional: level 0, the base a style's levels all sit on (corner-shapes)
scripts/build.mjs             joins the levels into dist/
scripts/site.mjs              builds the gallery into _site/ from the same files
site/                         the gallery's look, its slider and copy script, and what it says about each component
e2e/                          the gallery's browser tests (Playwright)
```

Each level is a complete, working step: the component works at every level, and each level adds one idea.
Features that only some browsers have (like `corner-shape`) go behind `@supports`, so every browser still
gets a working component.

## Adding a component

1. `components/<name>/<name>.html` and `components/<name>/levels/1-….css` up to 3–6 levels.
2. Use the tokens (`var(--ns-…)`) for colours and radius; `npm test` checks every one used exists.
3. Give it an entry in `site/components.mjs`: its title, a summary, and a name, blurb and colour per level.
4. Keyboard support, visible focus, contrast in light and dark, and `prefers-reduced-motion` are part of the
   component, not extras.
5. `npm test`, `npm run build` and `npm run test:e2e` (or all three: `npm run verify`).

## The gallery

`npm run build` also writes the gallery to `_site/`; `npm run serve` shows it at
http://localhost:4173/nicoscript-ui/. The components stay zero-JS: the gallery's own script (`site/site.js`)
only runs its level slider and copy buttons. Every push to `main` publishes it to GitHub Pages; every pull
request runs the tests, including the browser tests and the light and dark contrast checks.

## Licence

MIT. See [LICENSE](LICENSE).
