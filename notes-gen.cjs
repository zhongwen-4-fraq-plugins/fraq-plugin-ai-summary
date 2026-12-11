          const fs = require('fs');
          const lines = fs.readFileSync('commits.txt', 'utf8').split('\n').filter(Boolean);
          const ORDER = ['🎉', '✨', '🐛', '⚡', '💥', '📝', '🔧', '👏', '⚠️', '🔒'];
          const TITLES = ['Release Highlights', 'New Feature', 'Bug Fixes', 'Performance', 'Breaking Changes', 'Documentation', 'Chores/Dependencies', 'Acknowledgements', 'Notes/Deprecations', 'Security Fixes'];
          const EMOJI = { feat: '✨', fix: '🐛', perf: '⚡', docs: '📝' };
          const groups = {};
          for (const line of lines) {
            const i = line.indexOf('|');
            const subject = line.slice(i + 1);
            if (subject.includes('flightdeck')) continue;
            if (subject.startsWith('Merge ')) continue;
            let prefix = subject;
            if (subject.startsWith('[')) prefix = subject.slice(1, subject.indexOf(']'));
            const first = prefix.split('/')[0].toLowerCase();
            const emoji = EMOJI[first] || '🔧';
            let text = subject;
            if (subject.startsWith('[')) text = subject.slice(subject.indexOf(']') + 1).trimStart();
            (groups[emoji] ||= []).push('- ' + text);
          }
          let body = '';
let firstSection = true;
for (let i = 0; i < ORDER.length; i++) {
  const items = groups[ORDER[i]];
  if (!items) continue;
  if (firstSection) firstSection = false; else body += '\n';
  body += `## ${ORDER[i]}${TITLES[i]}\n\n`;
  body += items.join('\n');
  body += '\n';
}
body = body.trimEnd();
fs.writeFileSync('body.md', body);
