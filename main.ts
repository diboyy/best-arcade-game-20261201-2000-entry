// Starforge Salvage — make.fun entry program (Node 22, standard library only).
//
// The game is plain static files under game/ (game/index.html plus its ES
// modules, no library, no network request). This program hands it in: it
// copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library (vendor/makefun-game.ts, the kit's copy, unchanged).
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program must be deterministic: two runs write byte-identical bytes.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the rest
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  // Success line for the local run: the byte count is the quick check that
  // the dossier stayed under its 1.5 MiB cap (buildDossier refuses above it).
  console.log(`dossier.json: ${dossier.length.toLocaleString('en-US')} bytes written to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; list every one so a local run
  // (above) shows all of them at once, then exit 1. The grader keeps a
  // run's output from you, so the local run is where you read this.
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals (own report; buildDossier itself stops at the first) ----

function fmt(n: number): string {
  return n.toLocaleString('en-US');
}

interface FoundFile {
  rel: string;
  bytes: number;
  isDir: boolean;
}

// Walk game/ the way buildDossier walks it: every entry counts, files sum.
function walkGame(root: string): { files: FoundFile[]; entries: number; totalBytes: number; problems: string[] } {
  const files: FoundFile[] = [];
  const problems: string[] = [];
  let entries = 0;
  let totalBytes = 0;
  const stack: string[] = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    const dir = rel === '' ? root : join(root, rel);
    let listing;
    try {
      listing = readdirSync(dir, { withFileTypes: true });
    } catch {
      problems.push(`dossier: game/${rel === '' ? '' : `${rel}/`} cannot be read`);
      continue;
    }
    for (const e of listing) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) {
        problems.push(`dossier cap: game/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(GAME_PATH_MAX_BYTES)})`);
      }
      entries++;
      const st = lstatSync(join(root, path));
      if (st.isDirectory()) {
        files.push({ rel: path, bytes: 0, isDir: true });
        stack.push(path);
      } else if (st.isFile()) {
        files.push({ rel: path, bytes: st.size, isDir: false });
        totalBytes += st.size;
      } else {
        problems.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
  }
  return { files, entries, totalBytes, problems };
}

function checkShots(dir: string): string[] {
  const problems: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  let listing;
  try {
    listing = readdirSync(shotsDir, { withFileTypes: true });
  } catch {
    return ['dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)'];
  }
  const shots = listing.filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => e.name).sort();
  if (shots.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (shots.length > DOSSIER_MAX_IMAGES) {
    problems.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(DOSSIER_MAX_IMAGES)}): ${shots.join(', ')}`);
  }
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const bytes = lstatSync(join(shotsDir, name)).size;
    if (bytes > DOSSIER_MAX_BYTES) {
      problems.push(`dossier cap: screenshots/${name} is ${fmt(bytes)} bytes (max ${fmt(DOSSIER_MAX_BYTES)})`);
    }
    const head = readFileSync(join(shotsDir, name)).subarray(0, 8);
    const isPng = head.equals(pngMagic);
    const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!isPng && !isJpeg) {
      problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
    }
  }
  return problems;
}

// Every refusal buildDossier would make of the copied tree, one line each.
function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  try {
    const gameRoot = join(dir, 'game');
    if (!existsSync(gameRoot) || !lstatSync(gameRoot).isDirectory()) {
      found.push('dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
    } else {
      const { files, entries, totalBytes, problems } = walkGame(gameRoot);
      found.push(...problems);
      const maxFiles = caps.game_max_files ?? Infinity;
      const maxBytes = caps.game_max_bytes ?? Infinity;
      if (entries > maxFiles) {
        found.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max ${fmt(maxFiles)})`);
      }
      if (totalBytes > maxBytes) {
        const largest = [...files].filter((f) => !f.isDir).sort((a, b) => b.bytes - a.bytes).slice(0, 3)
          .map((f) => `game/${f.rel} (${fmt(f.bytes)} bytes)`);
        found.push(`dossier cap: game/'s files come to ${fmt(totalBytes)} bytes (max ${fmt(maxBytes)}); the largest: ${largest.join(', ')}`);
      }
      const index = files.find((f) => f.rel === 'index.html' && !f.isDir);
      if (index === undefined) found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
      else if (index.bytes > INDEX_HTML_MAX_BYTES) {
        found.push(`dossier cap: game/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
      }
    }
    found.push(...checkShots(dir));
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still
    // name what it refused.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
