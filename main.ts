// main.ts — hand the game in: copy game/ and screenshots/ to the output
// directory and write dossier.json with the kit's buildDossier.
// Node 22, standard library only, deterministic across runs.

import { cpSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outDir, { recursive: true });

for (const part of ['game', 'screenshots']) {
  const from = join(here, part);
  if (!existsSync(from)) throw new Error(`missing ${part}/ next to main.ts`);
  cpSync(from, join(outDir, part), { recursive: true });
}

const dossier = buildDossier(here, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`First Light Ledger handed in: game/, screenshots/, dossier.json (${dossier.length} bytes) -> ${outDir}`);
