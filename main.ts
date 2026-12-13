// Lantern Labyrinth hand-in program.
//
// Copies the static game and its screenshots into the output directory
// and writes the dossier the judge reads, using the kit library in
// vendor/makefun-game.ts. Runs under Node 22 with no build step and
// no dependencies beyond the standard library.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const GAME_DIR = 'game';
const SCREENSHOTS_DIR = 'screenshots';

// The caps the scorer itself applies, so this program fails exactly
// where the scorer would refuse the entry.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function requireDirectory(name: string): string {
  const path = join(repoRoot, name);
  if (!existsSync(path)) {
    throw new Error('missing required directory: ' + name);
  }
  return path;
}

function copyTree(sourceName: string): void {
  const from = requireDirectory(sourceName);
  const to = join(outputDir, sourceName);
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  copyTree(GAME_DIR);
  copyTree(SCREENSHOTS_DIR);
  const dossier = buildDossier(outputDir, DOSSIER_CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log('Lantern Labyrinth handed in: game, screenshots, dossier.json');
}

main();
