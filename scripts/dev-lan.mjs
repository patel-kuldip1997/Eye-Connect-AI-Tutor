import { spawn } from 'node:child_process';

const viteBin = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const child = spawn(viteBin, ['vite', '--host'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: {
    ...process.env,
    VITE_HTTPS: 'true',
  },
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
