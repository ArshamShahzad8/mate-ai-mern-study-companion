const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const ignoredDirs = new Set(['node_modules', 'uploads']);

const collectJsFiles = (dir) => {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];

  entries.forEach((entry) => {
    if (entry.isDirectory()) {
      if (!ignoredDirs.has(entry.name)) {
        files.push(...collectJsFiles(path.join(dir, entry.name)));
      }
      return;
    }

    if (entry.isFile() && entry.name.endsWith('.js')) {
      files.push(path.join(dir, entry.name));
    }
  });

  return files;
};

const files = collectJsFiles(root).sort();

files.forEach((file) => {
  execFileSync(process.execPath, ['--check', file], { stdio: 'inherit' });
});

console.log(`Checked ${files.length} backend JavaScript files.`);
