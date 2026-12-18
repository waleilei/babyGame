import test from 'node:test';
import assert from 'node:assert/strict';

import { pathsIn, sizeLiteralsIn, staleTermsIn } from '../tools/check-docs.mjs';

test('文档路径提取：只保留仓库内、无通配符的反引号路径', () => {
  const text = [
    '`src/app.js`',
    '`data/*.json`',
    '`docs/architecture.md §15`',
    '`#/ch/5`',
    '`../books/0-3-game-book/manuscript/`',
    '`data/chapters/ch05.json`',
    '`docs/`',
  ].join(' ');
  assert.deepEqual(pathsIn(text), ['src/app.js', 'data/chapters/ch05.json', 'docs']);
});

test('文档旧符号识别', () => {
  assert.deepEqual(staleTermsIn('旧接口 getChapter 与 prefetchDoc 并存'), ['getChapter']);
  assert.deepEqual(staleTermsIn('当前接口 getDoc / prefetchDoc'), []);
});

test('体积字面量识别不区分单位大小写并带行号', () => {
  assert.deepEqual(
    sizeLiteralsIn('上限 80 KB / 20 kb\n文档 1.5 MB\n45mb').map((hit) => hit.value),
    ['80 KB', '20 kb', '1.5 MB', '45mb'],
  );
  assert.deepEqual(sizeLiteralsIn('没有体积字面量'), []);
  // 网络速率单位不是体积字面量，不能因大小写不敏感误伤。
  assert.deepEqual(sizeLiteralsIn('4G 模拟约 1.5Mbps'), []);
});
