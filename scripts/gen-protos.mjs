import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '..');
const forceRemote = process.argv.includes('--remote');
const convergeTag = (process.env.CONVERGE_PROTO_TAG || 'v0.29.1').trim();

function resolveConvergeSource() {
  if (process.env.CONVERGE_PROTO_SOURCE?.trim()) {
    return process.env.CONVERGE_PROTO_SOURCE.trim();
  }
  const sibling = path.resolve(repoRoot, '..', 'converge', 'proto');
  if (!forceRemote && fs.existsSync(sibling)) {
    return sibling;
  }
  return `https://github.com/divergedev/converge.git#tag=${convergeTag},subdir=proto`;
}

const source = resolveConvergeSource();
console.log(`[gen-protos] Generating converge/v1 TypeScript protos from: ${source}`);

execFileSync('buf', ['generate', source, '--template', 'buf.gen.converge.yaml'], {
  cwd: repoRoot,
  stdio: 'inherit',
});
console.log('[gen-protos] OK');
