// Lanternfall hand-in program (Node 22, standard library only).
// The game itself is the static site under game/; this program copies
// game/ and screenshots/ beside it into the output directory and writes
// dossier.json with the kit library in vendor/, exactly as the scorer
// rebuilds it. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Copy a tree, then make every copied file world-readable. The grader
// reads /output as a different user, so a restrictive umask here would
// hide the game; directories get 0755, files 0644. The output root
// itself is never chmodded — in the grader it is a root-owned mount.
function copyTreeReadable(from: string, to: string): void {
  cpSync(from, to, { recursive: true });
  const walk = (dir: string): void => {
    chmodSync(dir, 0o755);
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else chmodSync(path, 0o644);
    }
  };
  walk(to);
}

// Preflight the two things a maker most often forgets, with messages
// that name the fix, before anything is copied: the playable page must
// exist, and screenshots/ must hold the 3 or 4 renders the judge sees.
if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
  throw new Error('game/index.html is missing — the static page the browser opens');
}
const shotNames = existsSync(join(repoRoot, 'screenshots'))
  ? readdirSync(join(repoRoot, 'screenshots')).filter((name) => !name.startsWith('.')).sort()
  : [];
if (shotNames.length < 3 || shotNames.length > 4) {
  throw new Error(`screenshots/ holds ${shotNames.length} images (${shotNames.join(', ') || 'none'}); it needs 3 or 4, the first by name the cover`);
}

mkdirSync(outputDir, { recursive: true });
copyTreeReadable(join(repoRoot, 'game'), join(outputDir, 'game'));
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  copyTreeReadable(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
const dossierPath = join(outputDir, 'dossier.json');
writeFileSync(dossierPath, dossier);
chmodSync(dossierPath, 0o644);
console.log(`Lanternfall handed in: game/, screenshots/ and dossier.json (${dossier.length} bytes) in ${outputDir}`);
