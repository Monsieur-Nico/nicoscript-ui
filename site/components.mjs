// What the gallery says about each component. The code itself (markup and levels) is read from components/.
// One entry per level file, in order: its name, one line on the idea it adds, and that idea's colour (the
// same colour the Level by Level video gives it). `support` lists what changes with the browser: a CSS
// @supports feature, and what the page says when this browser has it and when it doesn't. `videos` lists
// the component's videos: { label, url }. A level file numbered 0 (`0-card.css`) is level 0, the base every
// other level sits on. `variants` is for a style whose levels are alternatives (one property, many values):
// the page then shows every level side by side, each on the base, and says which ones this browser draws.
const C = { track: "#6ea8fe", thumb: "#f78fb3", mint: "#00e0b0", motion: "#b9a3ff", note: "#ffb86b", calm: "#7ee787", sun: "#ffd866" };

export const components = {
  toggle: {
    title: "Toggle switch",
    summary: "A switch with a spring and squircle corners. It's a real checkbox underneath, so keyboards and screen readers work, and it stays still for anyone who turns motion down.",
    levels: [
      { name: "Track", colour: C.track, blurb: "Hide the checkbox but keep it for keyboards, then size the track and round it into a pill." },
      { name: "Thumb", colour: C.thumb, blurb: "An ::after element draws a square inside the track, and a 50% radius makes it round." },
      { name: "Switch", colour: C.mint, blurb: "When it's checked, the track turns mint and the thumb slides over. Plus a focus ring for keyboards." },
      { name: "Spring", colour: C.motion, blurb: "A linear() easing overshoots, then settles. It stays still for reduced motion." },
      { name: "Squircle", colour: C.track, blurb: "corner-shape smooths the ends where the browser supports it. Other browsers keep the round pill." },
    ],
    support: [{ feature: "corner-shape: squircle", yes: "Squircle corners in this browser", no: "Round pill in this browser (the fallback)" }],
    videos: [
      { label: "Instagram", url: "https://www.instagram.com/reel/DgzCzcEgNiJ/" },
      { label: "YouTube", url: "https://www.youtube.com/shorts/YA2aoqgBODw" },
      { label: "TikTok", url: "https://www.tiktok.com/@nicoscript/video/7717924926635658517" },
    ],
  },
  tooltip: {
    title: "Tooltip",
    summary: "A tooltip that sits on its button and flips below when there's no room above, with an arrow that follows. It opens on hover and keyboard focus, with zero JavaScript.",
    levels: [
      { name: "Bubble", colour: C.track, blurb: "The look: a small dark bubble. It's a hint popover, so it opens above the page, but for now it floats in the middle." },
      { name: "Anchor", colour: C.sun, blurb: "anchor-name marks the button, position-anchor ties the bubble to it, and position-area puts it on top, centred." },
      { name: "Flip", colour: C.thumb, blurb: "position-try-fallbacks: flip-block. When there's no room above, it moves below the button." },
      { name: "Arrow", colour: C.note, blurb: "An anchored container query knows which side it flipped to, so the arrow points at the button either way." },
      { name: "Slide", colour: C.motion, blurb: "It slides out from the side it opened on, because the flip swaps the margin too. Reduced motion gets a fade." },
      { name: "Everywhere", colour: C.calm, blurb: "interestfor opens it in Chrome and Edge. Everywhere else, hover and keyboard focus open it with CSS alone." },
    ],
    support: [
      { feature: "selector(:interest-source)", yes: "Opens with interestfor in this browser", no: "Opens with :hover and :focus in this browser (the fallback)" },
      { feature: "container-type: anchored", yes: "Arrow follows the flip in this browser", no: "No arrow in this browser (the fallback)" },
    ],
    videos: [
      { label: "Instagram", url: "https://www.instagram.com/reel/Dg4uJ15BjCE/" },
      { label: "YouTube", url: "https://youtube.com/shorts/zmZNWokOYs4" },
      { label: "TikTok", url: "https://www.tiktok.com/@nicoscript/video/7718110618758302997" },
    ],
  },
  dialog: {
    title: "Dialog",
    summary: "A modal dialog keyboards can't get stuck in: focus moves in, Tab stays inside, Escape and a click outside close it, and focus goes back to its button. Opened and closed by invoker commands, with zero JavaScript.",
    levels: [
      { name: "Card", colour: C.track, blurb: "A real <dialog>, opened as a modal by command=\"show-modal\". The look: padded, rounded, on the page's surface." },
      { name: "Backdrop", colour: C.sun, blurb: "::backdrop sits between the dialog and the page. Dim it and blur it, so the page reads as out of reach." },
      { name: "Actions", colour: C.thumb, blurb: "Cancel and Delete in a row on the right, Delete in red, and a ring on whichever one has keyboard focus." },
      { name: "Fade", colour: C.note, blurb: "@starting-style fades it in. allow-discrete keeps it in the top layer while it fades back out." },
      { name: "Spring", colour: C.motion, blurb: "A linear() easing overshoots, then settles. Reduced motion gets the fade alone." },
    ],
    support: [{ feature: "transition-behavior: allow-discrete", yes: "Fades in and out in this browser", no: "Opens without the fade in this browser (the fallback)" }],
    videos: [
      { label: "Instagram", url: "https://www.instagram.com/reel/Dg93zZRBk6F/" },
      { label: "YouTube", url: "https://youtube.com/shorts/JLYb4nrgsPY" },
      { label: "TikTok", url: "https://www.tiktok.com/@nicoscript/video/7719192921181900053" },
    ],
  },
  "corner-shapes": {
    title: "Corner shapes",
    summary: "One card and one CSS property, corner-shape, in five shapes: notch, scoop, bevel, squircle, and a mix. Every browser gets the round card; Chrome and Edge draw the shapes.",
    levels: [
      { name: "Card", colour: C.calm, blurb: "The base every shape sits on: a link card with round corners, which is also what browsers without corner-shape keep." },
      { name: "Notch", colour: C.motion, blurb: "A square step cut out of each corner. A smaller radius keeps the step neat." },
      { name: "Scoop", colour: C.thumb, blurb: "The corner curves inwards, like a ticket punched at the edges." },
      { name: "Bevel", colour: C.note, blurb: "A straight cut across each corner, from one end of the radius to the other." },
      { name: "Squircle", colour: C.track, blurb: "Smoother than round, like an app icon. It needs a bigger radius to curve as much, so this level sets one." },
      { name: "Mix", colour: C.sun, blurb: "Two values pair up opposite corners: squircle top left and bottom right, bevel on the other two." },
    ],
    support: [{ feature: "corner-shape: squircle", yes: "Corner shapes in this browser", no: "Round corners in this browser (the fallback)" }],
    variants: {
      property: "corner-shape",
      // What level 0 draws: corner-shape's initial value.
      initial: "round",
      title: "One card, five shapes",
      lead: "The same markup, six times: the round card from level 0, then each level's corner-shape on it. Pick one to see its code.",
      yes: "Your browser draws all six shapes.",
      no: "Your browser draws all six round, the fallback.",
      note: "corner-shape works in Chrome and Edge, version 139 and later. Firefox and Safari have it only in preview builds so far, so there the card keeps the round corners from level 0 and nothing breaks.",
    },
    videos: [],
  },
};
