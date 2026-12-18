// 生成 Release 说明：从指定 commit 起，按 emoji 表格归类 commit 标题
// 用法: node release-notes.cjs <from-sha>
const { execFileSync } = require('node:child_process');

const from = process.argv[2];
if (!from) {
  console.error('用法: node release-notes.cjs <from-sha>');
  process.exit(1);
}

const log = execFileSync('git', ['log', '--pretty=%x00%H|%s%n%b', `${from}..HEAD`], {
  encoding: 'utf8',
  maxBuffer: 4 * 1024 * 1024,
});

const ORDER = ['🎉', '✨', '🐛', '⚡', '💥', '📝', '🔧', '👏', '⚠️', '🔒'];
const TITLES = [
  'Release Highlights',
  'New Feature',
  'Bug Fixes',
  'Performance',
  'Breaking Changes',
  'Documentation',
  'Chores/Dependencies',
  'Acknowledgements',
  'Notes/Deprecations',
  'Security Fixes',
];
const EMOJI = { feat: '✨', fix: '🐛', perf: '⚡', docs: '📝' };

const groups = {};
for (const commit of log.split('\u0000').filter((c) => c.trim())) {
  const commitLines = commit.split('\n').filter((l) => l.trim());
  if (commitLines.length === 0) continue;
  const meta = commitLines[0];
  const sep = meta.indexOf('|');
  const subject = meta.slice(sep + 1);
  if (subject.includes('flightdeck') || subject.startsWith('Merge ')) continue;
  let prefix = subject;
  let text = subject;
  if (subject.startsWith('[')) {
    const close = subject.indexOf(']');
    prefix = subject.slice(1, close);
    text = subject.slice(close + 1).trimStart();
  }
  // commit body 里的 [prefix] 明细行（按提交约定，多类型提交需写 body）
  const bodyLines = commitLines.slice(1).filter((l) => l.startsWith('['));
  const parts = prefix.split('/').map((part) => part.trim().toLowerCase());
  for (const part of parts) {
    const emoji = EMOJI[part] || '🔧';
    if (!groups[emoji]) groups[emoji] = [];
    const detail = bodyLines.find((l) => l.toLowerCase().startsWith(`[${part}] `));
    const entry = `- ${detail ? detail.slice(part.length + 3).trim() : text}`;
    if (!groups[emoji].includes(entry)) groups[emoji].push(entry);
  }
}

let body = '';
let firstSection = true;
for (let i = 0; i < ORDER.length; i++) {
  const items = groups[ORDER[i]];
  if (!items) continue;
  if (firstSection) firstSection = false;
  else body += '\n';
  body += `## ${ORDER[i]} ${TITLES[i]}\n\n`;
  body += items.join('\n');
  body += '\n';
}
process.stdout.write(body.trimEnd());
