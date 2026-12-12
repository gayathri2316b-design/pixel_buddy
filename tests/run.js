const path = require('path');
const { spawnSync } = require('child_process');

const tests = [
  path.join(__dirname, 'buddy.test.js'),
  path.join(__dirname, 'web.test.js'),
];

for (const testFile of tests) {
  const res = spawnSync(process.execPath, [testFile], { stdio: 'inherit' });
  if (res.status !== 0) {
    process.exit(res.status || 1);
  }
}
