// Calcula a razão de contraste (WCAG) entre cores do projeto.
// Uso: node contraste.mjs                       → pares comuns do app
//      node contraste.mjs <texto> <fundo>       → ex.: ct-black/60 ct-gray
// Aceita tokens de globals.css, white, black e #rrggbb, com opacidade opcional (/60).
// Fundo com opacidade é composto sobre branco.
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../../../src/app/globals.css", import.meta.url), "utf8");
const tokens = { white: "#ffffff", black: "#000000" };
for (const [, name, hex] of css.matchAll(/--color-([\w-]+):\s*(#[\da-f]{6})\b/gi)) tokens[name] = hex;

function parse(value) {
  const [name, opacity = "100"] = value.split("/");
  const hex = tokens[name] ?? name;
  const alpha = Number(opacity) / 100;
  if (!/^#[\da-f]{6}$/i.test(hex) || !(alpha >= 0 && alpha <= 1)) {
    console.error(`Cor inválida: "${value}". Use #rrggbb ou: ${Object.keys(tokens).join(", ")} (opacidade: /0 a /100)`);
    process.exit(1);
  }
  return { rgb: [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), alpha };
}

const blend = ({ rgb, alpha }, base) => rgb.map((channel, i) => channel * alpha + base[i] * (1 - alpha));

function luminance(rgb) {
  const [r, g, b] = rgb.map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function report(text, background) {
  const bg = blend(parse(background), [255, 255, 255]);
  const [light, dark] = [luminance(blend(parse(text), bg)), luminance(bg)].sort((a, b) => b - a);
  const ratio = (light + 0.05) / (dark + 0.05);
  const verdict = ratio >= 4.5 ? "passa" : ratio >= 3 ? "só texto grande, ícones e bordas" : "não passa";
  // Trunca em vez de arredondar: 4.499 não pode aparecer como 4.50.
  console.log(`${text} sobre ${background}: ${(Math.floor(ratio * 100) / 100).toFixed(2)}:1 (${verdict})`);
}

const args = process.argv.slice(2);
if (args.length === 2) {
  report(...args);
} else if (args.length === 0) {
  const pairs = [
    ["ct-black", "ct-gray"],
    ["ct-black/60", "white"],
    ["ct-black/60", "ct-gray"],
    ["ct-orange", "white"],
    ["ct-orange", "ct-gray"],
    ["ct-orange", "ct-orange-soft"],
    ["ct-orange", "ct-black"],
    ["white", "ct-orange"],
    ["white", "ct-orange-dark"],
    ["ct-black", "ct-orange"],
    ["white", "danger"],
    ["danger", "white"],
    ["danger", "danger/10"],
    ["success", "success/10"],
  ];
  for (const pair of pairs) report(...pair);
} else {
  console.error("Uso: node contraste.mjs [<texto> <fundo>]");
  process.exit(1);
}
