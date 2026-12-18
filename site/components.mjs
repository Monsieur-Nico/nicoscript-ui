// What the gallery says about each component. The code itself (markup and levels) is read from components/.
// One entry per level file, in order: its name, one line on the idea it adds, and that idea's colour (the
// same colour the Level by Level video gives it). `support` lists what changes with the browser: a CSS
// @supports feature, and what the page says when this browser has it and when it doesn't. `videos` lists
// the component's videos: { label, url }. A level file numbered 0 (`0-base.css`) is level 0, the base every
// other level sits on. `preview` names one top-level piece of a markup with several (its class): the home
// page's card shows that piece alone, and the component's page shows them all.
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
    summary: "Four things people draw with images, made with one CSS property, corner-shape: an app icon and a button, a coupon, a price tag and chat bubbles. Every browser gets round corners; Chrome and Edge draw the shapes.",
    levels: [
      { name: "Base", colour: C.calm, blurb: "The four pieces with round corners: what every browser gets, and what browsers without corner-shape keep." },
      { name: "Squircle", colour: C.track, blurb: "Smoother than round on the same radius, like an app icon. The icon, the avatar and the button." },
      { name: "Scoop", colour: C.thumb, blurb: "The corners curve inwards, so the coupon looks punched out of a strip." },
      { name: "Bevel", colour: C.note, blurb: "A straight cut across each corner. On the tag's tall left corners, the cuts meet in a point." },
      { name: "Mix", colour: C.sun, blurb: "One value per corner: squircle bubbles with one bevelled corner pointing at whoever sent them." },
    ],
    preview: "corner-coupon",
    support: [{ feature: "corner-shape: squircle", yes: "Corner shapes in this browser", no: "Round corners in this browser (the fallback)" }],
    videos: [
      { label: "Instagram", url: "https://www.instagram.com/reel/DhF1eo2BVB7/" },
      { label: "YouTube", url: "https://youtube.com/shorts/hej6zT2GI6c" },
    ],
  },
};
