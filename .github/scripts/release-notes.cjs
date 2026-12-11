// 生成 Release 说明：从指定 commit 起，按 emoji 表格归类 commit 标题
// 用法: node release-notes.cjs <from-sha>
const { execFileSync } = require('node:child_process');

const from = process.argv[2];
if (!from) {
  console.error('用法: node release-notes.cjs <from-sha>');
  process.exit(1);
}

const log = execFileSync('git', ['log', '--pretty=%H|%s', `${from}..HEAD`], {
  encoding: 'utf8',
  maxBuffer: 4 * 1024 * 1024,
});

// 表格（Emoji,含义）与分区顺序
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
// 前缀 -> emoji；表格里没有的前缀一律 🔧
const EMOJI = { feat: '✨', fix: '🐛', perf: '⚡', docs: '📝' };

const groups = {};
for (const line of log.split('\n').filter(Boolean)) {
  const sep = line.indexOf('|');
  const subject = line.slice(sep + 1);
  // flightdeck 记录与 merge commit 不进 Release
  if (subject.includes('flightdeck') || subject.startsWith('Merge ')) continue;
  // 归类按 [前缀]；标题剥掉中括号及其中内容
  let prefix = subject;
  let text = subject;
  if (subject.startsWith('[')) {
    const close = subject.indexOf(']');
    prefix = subject.slice(1, close);
    text = subject.slice(close + 1).trimStart();
  }
  const emoji = EMOJI[prefix.split('/')[0].toLowerCase()] ?? '🔧';
  if (!groups[emoji]) groups[emoji] = [];
  groups[emoji].push(`- ${text}`);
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
