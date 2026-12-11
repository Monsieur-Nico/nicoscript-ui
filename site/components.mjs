// What the gallery says about each component. The code itself (markup and levels) is read from components/.
// One entry per level file, in order: its name, one line on the idea it adds, and that idea's colour (the
// same colour the Level by Level video gives it). `videos` lists the component's videos: { label, url }.
const C = { track: "#6ea8fe", thumb: "#f78fb3", mint: "#00e0b0", motion: "#b9a3ff" };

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
    support: { feature: "corner-shape: squircle", yes: "Squircle corners in this browser", no: "Round pill in this browser (the fallback)" },
    videos: [],
  },
};
