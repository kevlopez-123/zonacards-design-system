// Arma lovable-kit/zonacards.css = tokens.css (única fuente, no se copia a mano) + el puente de Tailwind v4/shadcn.
//   node scripts/build-lovable-kit.mjs
import fs from 'node:fs';
const tokens = fs.readFileSync('projects/zonacards-tokens/styles/tokens.css', 'utf8');
const bridge = fs.readFileSync('lovable-kit/theme.bridge.v4.css', 'utf8');
fs.writeFileSync('lovable-kit/zonacards.css', tokens.replace(/\s+$/, '\n') + bridge);
console.log(`lovable-kit/zonacards.css listo (${(tokens.length + bridge.length) >> 10} KB).`);
