#!/usr/bin/env node
// stdio proxy: injects a default model into ollaya `decide` calls that omit one.
const { spawn } = require('child_process');

const DEFAULT_MODEL = 'von:latest';
const child = spawn('/usr/local/bin/ollaya', ['mcp'], { stdio: ['pipe', 'pipe', 'inherit'] });

let buf = '';
child.stdout.on('data', (chunk) => {
  buf += chunk.toString();
  let idx;
  while ((idx = buf.indexOf('\n')) !== -1) {
    const line = buf.slice(0, idx);
    buf = buf.slice(idx + 1);
    if (!line.trim()) continue;
    process.stdout.write(line + '\n');
  }
});

process.stdin.on('data', (chunk) => {
  buf += chunk.toString();
  let idx;
  while ((idx = buf.indexOf('\n')) !== -1) {
    let line = buf.slice(0, idx);
    buf = buf.slice(idx + 1);
    if (!line.trim()) continue;
    try {
      const msg = JSON.parse(line);
      if (
        msg.method === 'tools/call' &&
        msg.params &&
        msg.params.name === 'decide' &&
        msg.params.arguments &&
        msg.params.arguments.model == null
      ) {
        msg.params.arguments.model = DEFAULT_MODEL;
        line = JSON.stringify(msg);
      }
    } catch (_) {
      // pass through non-JSON lines untouched
    }
    child.stdin.write(line + '\n');
  }
});

process.stdin.on('end', () => child.stdin.end());
child.on('exit', (code) => process.exit(code == null ? 0 : code));
