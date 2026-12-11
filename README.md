# NicoScript UI

Components and styles in plain CSS, with zero JavaScript, each one built level by level. Every component is
a small piece of HTML and a few levels of CSS: start with level 1 and stop at any level you like, or take
them all. The *Level by Level* videos build each one on screen from these exact files.

## Components

| Component | Levels | Notes |
| --- | --- | --- |
| [Toggle switch](components/toggle) | 1 Track · 2 Thumb · 3 Switch · 4 Spring · 5 Squircle | A real checkbox underneath, so keyboards and screen readers work. Stays still with reduced motion. Squircle corners in Chrome and Edge, a round pill elsewhere. |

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
scripts/build.mjs             joins the levels into dist/
```

Each level is a complete, working step: the component works at every level, and each level adds one idea.
Features that only some browsers have (like `corner-shape`) go behind `@supports`, so every browser still
gets a working component.

## Adding a component

1. `components/<name>/<name>.html` and `components/<name>/levels/1-….css` up to 3–6 levels.
2. Use the tokens (`var(--ns-…)`) for colours and radius; `npm test` checks every one used exists.
3. Keyboard support, visible focus, contrast in light and dark, and `prefers-reduced-motion` are part of the
   component, not extras.
4. `npm test` and `npm run build`.

## Licence

MIT. See [LICENSE](LICENSE).
