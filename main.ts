import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Recursively copies regular files and directories in deterministic code-point order. */
function copySortedTree(srcDir: string, dstDir: string, skipDotfiles = false): number {
  mkdirSync(dstDir, { recursive: true });
  const names = readdirSync(srcDir).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  let fileCount = 0;

  for (const name of names) {
    if (skipDotfiles && name.startsWith('.')) continue;
    const srcPath = join(srcDir, name);
    const dstPath = join(dstDir, name);
    const st = lstatSync(srcPath);

    if (st.isSymbolicLink()) {
      throw new Error(`Refusing symlink at ${srcPath}; only plain files and directories are allowed.`);
    }
    if (st.isDirectory()) {
      fileCount += copySortedTree(srcPath, dstPath, false);
    } else if (st.isFile()) {
      copyFileSync(srcPath, dstPath);
      fileCount += 1;
    } else {
      throw new Error(`Unsupported special file at ${srcPath}.`);
    }
  }
  return fileCount;
}

function validateInputs(gameSrc: string, shotsSrc: string): void {
  const indexHtml = join(gameSrc, 'index.html');
  if (!existsSync(gameSrc) || !lstatSync(gameSrc).isDirectory()) {
    throw new Error('Missing game/ directory beside main.ts.');
  }
  if (!existsSync(indexHtml) || !lstatSync(indexHtml).isFile()) {
    throw new Error('Missing regular file game/index.html.');
  }
  if (!existsSync(shotsSrc) || !lstatSync(shotsSrc).isDirectory()) {
    throw new Error('Missing screenshots/ directory beside main.ts.');
  }
}

function main(): void {
  const gameSrc = join(repoRoot, 'game');
  const shotsSrc = join(repoRoot, 'screenshots');

  try {
    validateInputs(gameSrc, shotsSrc);
    mkdirSync(outDir, { recursive: true });
    rmSync(join(outDir, 'game'), { recursive: true, force: true });
    rmSync(join(outDir, 'screenshots'), { recursive: true, force: true });
    rmSync(join(outDir, 'dossier.json'), { force: true });

    copySortedTree(gameSrc, join(outDir, 'game'));
    const shotCount = copySortedTree(shotsSrc, join(outDir, 'screenshots'), true);
    if (shotCount < 3 || shotCount > 4) {
      throw new Error(`Expected 3 or 4 screenshots in screenshots/, found ${shotCount}.`);
    }

    const dossierJson = buildDossier(outDir, CAPS);
    writeFileSync(join(outDir, 'dossier.json'), dossierJson);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: buildDossier rejected output in ${outDir}: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    if (err instanceof Error) {
      console.error(`main.ts: hand-in preparation failed: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main();
