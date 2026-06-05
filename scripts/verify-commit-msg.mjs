import { readFileSync } from 'node:fs';

const messageFile = process.argv[2];
if (!messageFile) {
  console.error('Usage: node scripts/verify-commit-msg.mjs <commit-msg-file>');
  process.exit(1);
}

const firstLine = readFileSync(messageFile, 'utf8').split('\n')[0]?.trim() ?? '';
const pattern =
  /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9_-]+\))?: .+/;

if (!pattern.test(firstLine)) {
  console.error('Commit message must follow <type>(<scope>): <subject>');
  console.error(`Received: "${firstLine}"`);
  console.error('Allowed types: feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert');
  process.exit(1);
}
