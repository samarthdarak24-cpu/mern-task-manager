/**
 * Starts a local MongoDB instance using the project's ./data/db folder.
 * Usage: npm run db
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dbPath = process.env.MONGO_DATA_DIR || path.join(root, 'data', 'db');
const port = process.env.MONGO_PORT || '27017';

mkdirSync(dbPath, { recursive: true });

console.log(`Starting MongoDB on mongodb://127.0.0.1:${port} (data: ${dbPath})`);
console.log('Press Ctrl+C to stop.\n');

const child = spawn(
  'mongod',
  ['--dbpath', dbPath, '--port', port, '--bind_ip', '127.0.0.1', '--quiet'],
  { stdio: 'inherit' }
);

child.on('error', (err) => {
  console.error('Could not start mongod:', err.message);
  console.error('Make sure MongoDB is installed and its bin folder is on your PATH.');
  process.exit(1);
});

child.on('exit', (code) => process.exit(code ?? 0));
