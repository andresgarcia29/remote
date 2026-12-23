import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '..');
const distWebDir = path.resolve(repoRoot, process.argv[2] || 'apps/remote/dist-web');
const rawVersion = (process.argv[3] || '0.1.0').trim().replace(/^v/, '');
const outDir = path.join(repoRoot, 'dist');
const archiveName = `remote-web-v${rawVersion}.tar.gz`;
const archivePath = path.join(outDir, archiveName);

if (!fs.existsSync(path.join(distWebDir, 'index.html'))) {
  console.error(`[package-web-tarball] Missing ${path.join(distWebDir, 'index.html')}; run npm run build:web first.`);
  process.exit(1);
}

fs.mkdirSync(outDir, { recursive: true });
fs.rmSync(archivePath, { force: true });

execFileSync('tar', ['-czf', archivePath, '-C', distWebDir, '.'], { stdio: 'inherit' });

const hash = crypto.createHash('sha256').update(fs.readFileSync(archivePath)).digest('hex');
fs.writeFileSync(path.join(outDir, 'sha256sums.txt'), `${hash}  ${archiveName}\n`, 'utf8');
console.log(`[package-web-tarball] OK: dist/${archiveName} (sha256=${hash})`);
