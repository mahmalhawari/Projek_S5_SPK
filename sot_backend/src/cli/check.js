import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

function collectJsFiles(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectJsFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      files.push(fullPath);
    }
  }
  return files;
}

const targets = [...collectJsFiles('src'), ...collectJsFiles('tests')];
for (const file of targets) {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
}

process.stdout.write(`Syntax check passed for ${targets.length} JavaScript files.\n`);
