import { copyFile, mkdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = path.join(root, 'dist');
const files = [
  'index.html',
  'style.css',
  'app.js',
  'assets/fabric.jpg',
  'assets/yarn.jpg',
  'assets/fashion.jpg',
];

// Check every required file before preparing a deployment.
for (const file of files) {
  const source = path.join(root, file);
  const details = await stat(source);
  if (!details.isFile() || details.size === 0) {
    throw new Error(`Required deployment file is missing or empty: ${file}`);
  }
}
for (const file of files) {
  const destination = path.join(output, file);
  await mkdir(path.dirname(destination), { recursive: true });
  await copyFile(path.join(root, file), destination);
}
console.log(`Prepared ${files.length} files in dist/, including all three images.`);
