// Shared terminal-window look for the profile SVGs.
// GitHub strips <style>/<script> from README HTML, but an SVG loaded as an
// <img> keeps its own CSS — that's how the "custom page look" is done.

export const T = {
  font: "ui-monospace, SFMono-Regular, 'JetBrains Mono', Consolas, 'Liberation Mono', Menlo, monospace",
  size: 14,
  cw: 8.4, // forced width of one character (via textLength), keeps all fonts aligned
  lh: 22,
  padX: 24,
  bar: 36,
  bg: "#0d1117",
  bar_bg: "#161b22",
  border: "#30363d",
  green: "#39ff14",
  blue: "#58a6ff",
  cyan: "#56d4dd",
  purple: "#d2a8ff",
  yellow: "#e3b341",
  text: "#c9d1d9",
  dim: "#8b949e",
};

export const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// One run of monospace text, stretched to exactly len*cw so columns line up.
export function txt(x, y, s, fill, extra = "") {
  const len = [...s].length;
  if (!len) return "";
  return `<text x="${x}" y="${y}" fill="${fill}" textLength="${(len * T.cw).toFixed(1)}" lengthAdjust="spacingAndGlyphs"${extra}>${esc(s)}</text>`;
}

// Prompt "noble@github:~$ " — returns [svg, width in chars].
export function prompt(x, y, user = "noble") {
  const a = `${user}@github`;
  const parts = [
    [a, T.green],
    [":", T.text],
    ["~", T.blue],
    ["$ ", T.text],
  ];
  let out = "";
  let cx = x;
  let chars = 0;
  for (const [s, c] of parts) {
    out += txt(cx, y, s.trimEnd() || s, c);
    cx += [...s].length * T.cw;
    chars += [...s].length;
  }
  return [out, chars];
}

export function frame({ width, height, title, body, css = "", label }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(label)}">
<title>${esc(label)}</title>
<defs>
  <filter id="glow" x="-5%" y="-20%" width="110%" height="140%" color-interpolation-filters="sRGB">
    <feGaussianBlur stdDeviation="1.1" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse">
    <rect width="4" height="1" fill="#ffffff" opacity="0.025"/>
  </pattern>
  <clipPath id="win"><rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="10"/></clipPath>
</defs>
<style>
  text { font-family: ${T.font}; font-size: ${T.size}px; white-space: pre; }
  .t { font-size: 12px; }
  ${css}
</style>
<g clip-path="url(#win)">
  <rect width="${width}" height="${height}" fill="${T.bg}"/>
  <rect width="${width}" height="${T.bar}" fill="${T.bar_bg}"/>
  <line x1="0" y1="${T.bar}" x2="${width}" y2="${T.bar}" stroke="${T.border}"/>
  <circle cx="22" cy="18" r="6" fill="#ff5f56"/>
  <circle cx="42" cy="18" r="6" fill="#ffbd2e"/>
  <circle cx="62" cy="18" r="6" fill="#27c93f"/>
  <text class="t" x="${width / 2}" y="22" fill="${T.dim}" text-anchor="middle">${esc(title)}</text>
  <g filter="url(#glow)">
${body}
  </g>
  <rect width="${width}" height="${height}" fill="url(#scan)" pointer-events="none"/>
</g>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="10" fill="none" stroke="${T.border}"/>
</svg>
`;
}
