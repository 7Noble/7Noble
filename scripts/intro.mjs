// Generates assets/terminal.svg — the animated "typing in a terminal" header.
// Edit SCRIPT below, then run:  node scripts/intro.mjs
import { writeFileSync } from "node:fs";
import { T, txt, prompt, frame } from "./term.mjs";

// cmd = typed after the prompt, out = printed instantly (array of [text, color] runs)
const SCRIPT = [
  { cmd: "whoami" },
  { out: [["Noble", T.green], [" — developer · tinkerer · builds things that talk over the network", T.text]] },
  { cmd: "cat stack.txt" },
  { out: [["Go", T.cyan], ["  ·  ", T.dim], ["C++", T.blue], ["  ·  ", T.dim], ["Python", T.yellow], ["  ·  ", T.dim], ["TypeScript", T.blue], ["  ·  ", T.dim], ["Java", T.purple], ["  ·  ", T.dim], ["SQL", T.cyan]] },
  { cmd: "ls ~/projects" },
  { out: [["adlerka.space/", T.blue], ["    ", T.text], ["BPC-PC2T-Final/", T.blue]] },
  { cmd: "echo $STATUS" },
  { out: [["> ", T.green], ["building something new... stay tuned", T.text]] },
  { cmd: "", last: true },
];

const W = 860;
const CHAR_MS = 0.065; // typing speed (s per char)
const START = 0.6;
const AFTER_CMD = 0.35;
const AFTER_OUT = 0.45;

const top = T.bar + 30;
const height = top + SCRIPT.length * T.lh + 10;

let css = `
  .h { opacity: 0; animation: show 0.01s linear forwards; }
  .cur { fill: ${T.green}; }
  .blink { animation: show 0.01s linear forwards, blink 1s step-end infinite; }
  @keyframes show { to { opacity: 1; } }
  @keyframes hide { to { opacity: 0; } }
  @keyframes blink { 50% { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) {
    .h, .typ, .cg { animation-duration: 0s !important; animation-delay: 0s !important; }
  }`;

let body = "";
let t = START;

SCRIPT.forEach((line, i) => {
  const y = top + i * T.lh;
  const x = T.padX;
  if (line.out) {
    let cx = x;
    let runs = "";
    for (const [s, c] of line.out) {
      runs += txt(cx, y, s, c);
      cx += [...s].length * T.cw;
    }
    body += `<g class="h" style="animation-delay:${t.toFixed(2)}s">${runs}</g>\n`;
    t += AFTER_OUT;
    return;
  }

  const [p, pc] = prompt(x, y);
  const cx = x + pc * T.cw;
  const n = [...line.cmd].length;
  const curY = y - T.size + 2;

  if (line.last) {
    body += `<g class="h" style="animation-delay:${t.toFixed(2)}s">${p}</g>\n`;
    body += `<rect class="cur h blink" x="${cx}" y="${curY}" width="${T.cw}" height="${T.size + 3}" style="animation-delay:${t.toFixed(2)}s, ${t.toFixed(2)}s"/>\n`;
    return;
  }

  const dur = n * CHAR_MS;
  const shift = (n * T.cw).toFixed(1);
  css += `\n  @keyframes ty${i} { to { transform: translateX(${shift}px); } }`;
  const coverW = (n + 2) * T.cw;
  // cover (background-coloured) + cursor slide right one char at a time = typewriter
  body += `<g class="h" style="animation-delay:${t.toFixed(2)}s">${p}${txt(cx, y, line.cmd, T.text)}
  <g class="typ" style="animation: ty${i} ${dur.toFixed(2)}s steps(${n}) ${t.toFixed(2)}s forwards">
    <rect class="cg" x="${cx + T.cw}" y="${y - T.size - 2}" width="${coverW}" height="${T.lh}" fill="${T.bg}" style="animation: hide 0.01s linear ${(t + dur).toFixed(2)}s forwards"/>
    <rect class="cur cg" x="${cx}" y="${curY}" width="${T.cw}" height="${T.size + 3}" style="animation: hide 0.01s linear ${(t + dur + AFTER_CMD).toFixed(2)}s forwards"/>
  </g>
</g>\n`;
  t += dur + AFTER_CMD;
});

const svg = frame({
  width: W,
  height,
  title: "noble@github: ~",
  body,
  css,
  label: "Terminal intro: whoami — Noble, developer. Stack: Go, C++, Python, TypeScript, Java, SQL.",
});

writeFileSync(new URL("../assets/terminal.svg", import.meta.url), svg);
console.log(`assets/terminal.svg written (${W}x${height}, ${t.toFixed(1)}s animation)`);
