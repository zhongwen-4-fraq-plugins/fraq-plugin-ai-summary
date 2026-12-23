import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';

test('Git 标签：同步远端任意名称，手动新建仍须符合 vX.Y.Z', (t) => {
  const base = resolve(tmpdir());
  const root = mkdtempSync(join(base, 'ai-summary-tag-test-'));
  t.after(() => {
    assert.equal(dirname(root), base);
    rmSync(root, { recursive: true, force: true });
  });
  const upstream = join(root, 'upstream');
  const client = join(root, 'local copy');
  // 只对临时仓库执行命令，避免继承外层 Git 钩子的仓库路径和命令提示。
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));
  const run = (cwd: string, ...args: string[]) => spawnSync('git', args, { cwd, env, encoding: 'utf8' });
  function git(cwd: string, ...args: string[]) {
    const result = run(cwd, ...args);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
  }
  function reject(name: string, ...options: string[]) {
    const result = run(client, 'tag', ...options, name);
    assert.match(result.stderr, /\[tag\]/);
    assert.notEqual(result.status, 0);
    assert.equal(git(client, 'tag', '--list', name), '');
  }
  for (const dir of [upstream, client]) {
    git(root, 'init', '-q', '-b', 'main', dir);
    git(dir, 'config', 'user.name', 'Test');
    git(dir, 'config', 'user.email', 'test@example.invalid');
    git(dir, 'config', 'commit.gpgSign', 'false');
    git(dir, 'config', 'tag.gpgSign', 'false');
    git(dir, 'config', 'core.hooksPath', '.githooks');
  }
  const hook = '.githooks/reference-transaction';
  mkdirSync(join(client, '.githooks'));
  copyFileSync(new URL(`../${hook}`, import.meta.url), join(client, hook));
  chmodSync(join(client, hook), 0o755);
  git(upstream, 'commit', '--allow-empty', '-m', 'first');
  git(upstream, 'tag', 'release-v1.2.3');
  git(upstream, 'tag', '-a', '-m', 'snapshot', 'nightly');
  git(client, 'remote', 'add', 'origin', upstream);
  git(client, 'fetch', '--tags', 'origin');
  assert.equal(git(client, 'tag', '--list'), 'nightly\nrelease-v1.2.3');
  git(client, 'merge', '--ff-only', 'origin/main');
  git(client, 'tag', '-d', 'release-v1.2.3');
  reject('release-v1.2.3');
  reject('fetch', '-a', '-m', 'pull');
  git(root, '-C', client, 'fetch', '--no-write-fetch-head', '--tags', 'origin');
  assert.equal(git(client, 'tag', '--list', 'release-v1.2.3'), 'release-v1.2.3');
  git(upstream, 'commit', '--allow-empty', '-m', 'second');
  git(upstream, 'tag', 'snapshot/latest');
  git(client, 'branch', '--set-upstream-to=origin/main', 'main');
  git(client, 'pull', '--ff-only');
  assert.equal(git(client, 'rev-parse', 'snapshot/latest'), git(upstream, 'rev-parse', 'HEAD'));
  git(upstream, 'tag', 'daily');
  git(client, 'fetch');
  assert.equal(git(client, 'tag', '--list', 'daily'), 'daily');
  git(client, 'tag', 'v10.20.300');
  assert.equal(git(client, 'tag', '--list', 'v*'), 'v10.20.300');
});
