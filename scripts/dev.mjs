import { spawn } from 'node:child_process';

const procs = [
  spawn('npm', ['--prefix', 'server', 'run', 'dev'], { stdio: 'inherit', shell: process.platform === 'win32' }),
  spawn('npm', ['--prefix', 'web', 'run', 'dev'], { stdio: 'inherit', shell: process.platform === 'win32' }),
];

function shutdown() {
  for (const p of procs) {
    if (!p.killed) p.kill('SIGTERM');
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
