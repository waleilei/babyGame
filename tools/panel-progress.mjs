#!/usr/bin/env node
// 生成步骤图重画进度报告：读 prompts/chNN.md + reports/panel-ledger/*.csv
// 用法：node tools/panel-progress.mjs [--out reports/step-panel-progress.md]
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = (() => {
  const i = process.argv.indexOf('--out');
  return path.resolve(ROOT, i > 0 ? process.argv[i + 1] : 'reports/step-panel-progress.md');
})();

const readLedger = () => {
  const dir = path.join(ROOT, 'reports/panel-ledger');
  const map = new Map();
  for (const f of fs.readdirSync(dir).filter((n) => /^ch\d+\.csv$/.test(n)).sort()) {
    const lines = fs.readFileSync(path.join(dir, f), 'utf8').trim().split('\n');
    const head = lines[0].split(',');
    for (const line of lines.slice(1)) {
      const cells = line.split(',');
      const row = Object.fromEntries(head.map((h, i) => [h, cells[i]]));
      if (row.key) map.set(row.key, { ...row, file: f });
    }
  }
  return map;
};

const parseChapter = (file) => {
  const text = fs.readFileSync(path.join(ROOT, 'prompts', file), 'utf8');
  const title = (text.match(/^#\s*(.+)$/m) || [, file])[1].trim();
  const games = new Map();
  const re = /^###\s*(\d{3})-(\d)\s*[\u3000 ]*(.+?)｜/gm;
  let m;
  while ((m = re.exec(text))) {
    const [, id, , name] = m;
    if (!games.has(id)) games.set(id, { id, name: name.trim(), keys: [] });
    games.get(id).keys.push(`${id}-${m[2]}`);
  }
  return { file, title, games: [...games.values()] };
};

const led = readLedger();
const chapters = fs
  .readdirSync(path.join(ROOT, 'prompts'))
  .filter((n) => /^ch\d+\.md$/.test(n))
  .sort()
  .map(parseChapter);

const cell = (key) => {
  const r = led.get(key);
  if (!r) return '-';
  if (r.status === 'needs-human') return 'N';
  if (r.decision === 'pass') return 'P';
  return 'R';
};

const out = [];
const push = (s = '') => out.push(s);

let tot = { games: 0, done: 0, partial: 0, untouched: 0, panels: 0, covered: 0, verified: 0, needs: 0, pass: 0, regen: 0, retries: 0 };
const needsList = [];
const chapterRows = [];

push('# 步骤图重画进度');
push();
push(`> 由 \`tools/panel-progress.mjs\` 从 \`prompts/ch*.md\` + \`reports/panel-ledger/*.csv\` 生成，请勿手改。`);
push(`> 格位：**R**=重画并复核通过　**P**=审计通过保留原图　**N**=needs-human 待人工定夺　**-**=未入台账`);
push();

for (const ch of chapters) {
  const no = ch.file.replace(/ch|\.md/g, '');
  push(`## ${ch.title}`);
  push();
  push('| 游戏 | 名称 | 4 格 | 结论 |');
  push('|---|---|---|---|');
  let done = 0;
  let partial = 0;
  for (const g of ch.games) {
    const cells = g.keys.map(cell);
    const n = cells.filter((c) => c !== '-').length;
    const hasN = cells.includes('N');
    const full = n === g.keys.length;
    let concl;
    if (full && hasN) {
      concl = '✅ 完成（含 needs-human）';
      for (const k of g.keys) {
        if (cell(k) === 'N') {
          const r = led.get(k);
          needsList.push({ key: k, name: g.name, reason: r.reason, attempt: r.attempt, batch: r.batch, file: r.file });
        }
      }
    } else if (full) concl = '✅ 完成';
    else if (n > 0) concl = `◐ 部分（${n}/${g.keys.length}）`;
    else concl = '· 未动';
    if (full) done += 1;
    else if (n > 0) partial += 1;
    push(`| ${g.id} | ${g.name} | ${cells.join('')} | ${concl} |`);
    tot.games += 1;
    tot.panels += g.keys.length;
    tot.covered += n;
    for (const k of g.keys) {
      const r = led.get(k);
      if (!r) continue;
      if (r.status === 'verified') tot.verified += 1;
      if (r.status === 'needs-human') tot.needs += 1;
      if (r.decision === 'pass') tot.pass += 1;
      if (r.decision === 'regen') tot.regen += 1;
      if (Number(r.attempt) >= 2) tot.retries += 1;
    }
  }
  const untouched = ch.games.length - done - partial;
  tot.done += done;
  tot.partial += partial;
  tot.untouched += untouched;
  chapterRows.push({ title: ch.title, games: ch.games.length, done, partial, untouched });
  push();
}

push('## 汇总');
push();
push('| 章 | 游戏数 | 完成 | 部分 | 未动 |');
push('|---|---|---|---|---|');
for (const r of chapterRows) push(`| ${r.title} | ${r.games} | ${r.done} | ${r.partial} | ${r.untouched} |`);
push(`| **合计** | **${tot.games}** | **${tot.done}** | **${tot.partial}** | **${tot.untouched}** |`);
push();

const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
push('## 硬数');
push();
push('| 指标 | 值 |');
push('|---|---|');
push(`| 格位覆盖 | ${tot.covered}/${tot.panels}（${pct(tot.covered, tot.panels)}%） |`);
push(`| 台账行 | ${tot.verified + tot.needs}（verified ${tot.verified} + needs-human ${tot.needs}） |`);
push(`| 判定：重画 / 保留 | ${tot.regen} / ${tot.pass} |`);
push(`| 二次以上尝试 | ${tot.retries} 格（占入账 ${pct(tot.retries, tot.verified + tot.needs)}%） |`);
push();

push('## 理由码分布（按章）');
push();
const REASONS = ['A1-scene', 'A2-prop', 'A3-action', 'A4-age', 'A5-safety', 'A6-forbidden', 'A7-style'];
push(`| 章 | ${REASONS.join(' | ')} | 重画合计 |`);
push(`|---|${REASONS.map(() => '---').join('|')}|---|`);
for (const ch of chapters) {
  const ids = new Set(ch.games.map((g) => g.id));
  const cnt = Object.fromEntries(REASONS.map((r) => [r, 0]));
  let sum = 0;
  for (const [key, r] of led) {
    if (!ids.has(key.split('-')[0])) continue;
    if (r.decision === 'regen') {
      sum += 1;
      if (cnt[r.reason] != null) cnt[r.reason] += 1;
    }
  }
  push(`| ${ch.title.replace(/\|/g, '/')} | ${REASONS.map((r) => cnt[r] || '').join(' | ')} | ${sum} |`);
}
push();

push('## 三段式读法');
push();
push('| 阶段 | 章 | 主导理由码 | 说明 |');
push('|---|---|---|---|');
push('| 旧口径审计 | ch05-ch07 | A4-age → A3 → A1/A2 | 早期图整体月龄感跑偏（小月龄画大），逐格判重画/保留，保留 57 格 |');
push('| 全章重画 | ch08-ch09 | A2-prop 压倒性 | 旧图普遍乱加玩具/换错道具、人物身份漂移，整组重画，pass 仅 4 格 |');
push('| 全章重画（进行中） | ch10- | A3-action 为主 | 19-24 月起以动作终态为主，双动作与遮挡关系是模型弱项 |');
push();
push('结论：旧图的质量缺陷随章节推进从「月龄/风格」转向「道具与动作」，早期章节可审计保留，ch08 之后一律整组重画。');
push();

if (needsList.length) {
  push('## needs-human 清单');
  push();
  push('| 格位 | 游戏 | 理由码 | 尝试 | 批次 | 待决事项 |');
  push('|---|---|---|---|---|---|');
  const why = {
    'A1-scene': '场景与格层不符，重试两次仍跑偏',
    'A2-prop': '道具形态/数量不符，两次未稳定',
    'A3-action': '动作主体或动作终态画不出，两次未过',
    'A4-age': '月龄感不符',
    'A5-safety': '安全语义需人工确认',
    'A6-forbidden': '出现禁止元素',
    'A7-style': '画风/身份漂移',
  };
  for (const n of needsList) push(`| ${n.key} | ${n.name} | ${n.reason} | ${n.attempt} | ${n.batch} | ${why[n.reason] || '待定'} |`);
  push();
}

fs.writeFileSync(OUT, out.join('\n') + '\n');
console.log(`written: ${path.relative(ROOT, OUT)}`);
console.log(`games ${tot.done}/${tot.games} done, ${tot.partial} partial; panels ${tot.covered}/${tot.panels}; needs-human ${tot.needs}`);
