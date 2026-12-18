import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// 只放机械可判的规则：文本里能一票判定的，才写在这里。
// 需要判断「像不像周围代码」的，留给 code review 的 standards 轴。

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}

function offendersIn(files, pattern) {
  const found = [];
  for (const file of files) {
    readFileSync(file, 'utf8').split('\n').forEach((line, index) => {
      if (pattern.test(line)) found.push(`${relative(ROOT, file)}:${index + 1} ${line.trim()}`);
    });
  }
  return found;
}

// 只管十六进制：品牌色与静态调色板必须走令牌。rgba() 的透明遮罩是覆盖层的 alpha 组合，
// 不是可复用的调色板色，令牌化只会造出 --white-a06 这类噪音，因此不在本条范围内。
test('十六进制颜色只允许出现在 styles/tokens.css', () => {
  const stylesheets = readdirSync(join(ROOT, 'styles'))
    .filter((name) => name.endsWith('.css') && name !== 'tokens.css')
    .map((name) => join(ROOT, 'styles', name));

  const found = offendersIn(stylesheets, /#[0-9a-fA-F]{3,8}\b/);
  assert.deepEqual(found, [], `颜色改用 var(--token)，并在 tokens.css 里定义：\n${found.join('\n')}`);
});

test('运行期每个 <img> 都声明 decoding 策略', () => {
  const sources = walk(join(ROOT, 'src')).filter((file) => file.endsWith('.js'));
  const found = [];

  for (const file of sources) {
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(/el\(\s*['"]img['"]\s*,\s*\{([^}]*)\}/g)) {
      if (/decoding\s*:/.test(match[1])) continue;
      const line = source.slice(0, match.index).split('\n').length;
      found.push(`${relative(ROOT, file)}:${line}`);
    }
  }

  assert.deepEqual(found, [], `<img> 需要 decoding: 'async'：\n${found.join('\n')}`);
});

// base.css 的 html { scroll-behavior: smooth } 会让 behavior:'auto'（含两参 scrollTo）变成
// 动画滚动，编程式滚动复位（详情返回恢复、切页回顶）会慢半拍且断言漂移。
// scrollIntoView 不在列：小节导航的平滑滚动是产品特性，由 prefers-reduced-motion 控制。
test('运行期 scrollTo 必须显式 behavior: instant', () => {
  const sources = walk(join(ROOT, 'src')).filter((file) => file.endsWith('.js'));
  const found = [];

  for (const file of sources) {
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(/\.scrollTo\(\s*([^)]*)\)/g)) {
      const args = match[1];
      if (/^\s*\{/.test(args) && /behavior\s*:\s*['"]instant['"]/.test(args)) continue;
      const line = source.slice(0, match.index).split('\n').length;
      found.push(`${relative(ROOT, file)}:${line} ${match[0].trim()}`);
    }
  }

  assert.deepEqual(
    found,
    [],
    `scrollTo 需要 { behavior: 'instant' }（smooth CSS 会把 auto 变成动画滚动）：\n${found.join('\n')}`,
  );
});

// 提交门禁的权威文件在 .githooks/，但 git 只认 core.hooksPath。克隆后若没执行
// git config core.hooksPath .githooks，git 会静默用不到任何钩子（或旧拷贝），
// 文档声称的本地门禁就不存在了。这里把「接没接上」变成一票可判的事实。
// CI 每次 checkout 都是全新仓库，git config 不会跨运行保留；工作流会先执行
// git config core.hooksPath .githooks 再跑测试，因此 hooksPath 断言只在本地强制。
const IS_CI = Boolean(process.env.CI);

test(
  'pre-commit 钩子已通过 core.hooksPath 接到 .githooks',
  { skip: IS_CI && 'CI 每次 checkout 重建仓库，由 .github/workflows/verify.yml 先接入 hooksPath' },
  () => {
    let hooksPath = '';
    try {
      hooksPath = execFileSync('git', ['config', 'core.hooksPath'], { cwd: ROOT, encoding: 'utf8' }).trim();
    } catch {
      // git config 未设置时以非零退出，hooksPath 保持空串。
    }

    assert.equal(hooksPath, '.githooks', '克隆后执行：git config core.hooksPath .githooks');
  },
);

// 打印样式必须真的隐藏导航类交互控件；只断言存在 @media print 块与关键选择器，
// 具体视觉留给人工打印预览。
test('打印样式隐藏交互控件与详情导航', () => {
  const css = readFileSync(join(ROOT, 'styles', 'app.css'), 'utf8');
  const start = css.indexOf('@media print');
  assert.ok(start >= 0, 'styles/app.css 缺少 @media print 块');
  const block = css.slice(start);
  assert.match(block, /\.chapter-bar\b/, '打印样式需隐藏 .chapter-bar');
  assert.match(block, /\.chapter-footer\b/, '打印样式需隐藏 .chapter-footer');
  assert.match(block, /\.game-detail__pager\b/, '打印样式需隐藏 .game-detail__pager');
  assert.match(block, /display:\s*none/, '打印样式需包含 display: none 规则');
});

// 任何环境（含 CI）都成立的事实：权威钩子文件在仓库里且可执行。
// 否则即使 hooksPath 接对了，git 也会静默跳过不可执行的钩子。
test('pre-commit 钩子文件存在且可执行', () => {
  const hook = join(ROOT, '.githooks', 'pre-commit');
  assert.ok(existsSync(hook), '缺少 .githooks/pre-commit');
  const { mode } = statSync(hook);
  assert.ok((mode & 0o111) !== 0, '.githooks/pre-commit 必须可执行（chmod +x）');
});
