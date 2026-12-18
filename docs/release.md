# babyGame 发布手册

> 适用范围：全书 28 个文档（前置 1 + 第 1-21 章 + 附录 A-F）、130 个游戏、520 张步骤图，书稿 v1.4。
> 应用为纯静态 SPA，无打包、无运行时依赖；数据与插画在提交前生成。
> 版本以 `package.json` 的 `version` 为准（当前 0.5.0）；本文只描述当前状态，历史决策见 `docs/adr/`。

## 1. 发布门禁

提交与发布前跑同一条只读门禁：

```bash
npm run check && npm test
```

- `npm run check`：
  - `node tools/check-imports.mjs`：按 `docs/architecture.md` §15 扫描分层依赖（越界依赖、深层 `../`、非相对导入）。
  - `node tools/check-docs.mjs`：文档中的仓库路径必须存在、已移除符号不得残留、`docs/release.md` 不得写死体积字面量（阈值统一指向 `tools/budgets.mjs`）。
  - `node tools/check-games.mjs`：独立复检产物——28 个文档、130 条游戏、分组覆盖、块结构（表格列宽、清单项、有序列表 `start`、小节与标题一致）、插画存在、目录索引逐条一致、体积预算与孤儿文件。
  - `node tools/check-prompts.mjs`：520 条步骤图提示词与图片双向一致、字典引用、禁画项与月龄对齐。
- `npm test`：`node --test` 覆盖数据管线、仓储、领域纯函数、清单编码、路由、发布预算与编码规范。条数以命令输出为准，不在此处硬写。
- 体积预算（目录 / 单文档 / 运行期 JS 未压缩 raw 与 gzip）由 `npm test` 与 `npm run check` 自动校验，阈值与计算口径定义在 `tools/budgets.mjs`；文档不重抄数字。

提交与推送跑的是同一条只读门禁 `npm run check && npm test`：本地见 `.githooks/pre-commit`，远端见 `.github/workflows/verify.yml`。CI 会先执行 `git config core.hooksPath .githooks` 接线，再跑 `npm run check`、`npm test` 与 `npm run smoke`（无 Chrome 时自动跳过）。

`npm run verify` 等价于 `npm run data && npm run check && npm test`；多出的 `npm run data` 会重写 `data/` 与 `assets/`，只在改稿或更新数据时用，不进任何门禁。新克隆启用本地钩子：

```bash
git config core.hooksPath .githooks
```

`tests/standards.test.mjs` 有一条机械检查：本地断言 `core.hooksPath` 已接上；CI 环境跳过该条，但任何环境都会检查 `.githooks/pre-commit` 存在且可执行。

源稿件路径默认是仓库同级的 `../books/0-3-game-book`，可用 `BOOK_DIR` 覆盖：

```bash
BOOK_DIR=/path/to/0-3-game-book npm run data
```

## 2. 本地验收

```bash
npm run serve
# 打开 http://localhost:5173/
# 或使用带端口检查的启动脚本
./start.sh
```

必须通过 HTTP 访问；`file://` 下浏览器会拦截 `fetch` 与 ES Modules。

预取开关：默认在文档渲染后 1 秒预取前后文档；访问 `http://localhost:5173/?prefetch=off` 可关闭，行为退化为严格按需加载，功能不变。

端到端冒烟（自带静态服务与 headless Chrome，不需要先开 `npm run serve`）：

```bash
npm run smoke
npm run smoke -- --perf          # 本地性能：FCP / 目录可交互 / 缓存命中切页 / CLS
npm run smoke -- --perf --slow   # 4G 模拟（40ms 延迟、1.5Mbps）
```

`smoke` 覆盖目录 28 行（含图文 / 纯文字徽标与 8 个月龄入口）、搜索（含能力 / 月龄维度）、清单刷新 / 重置 / 键盘、方向键翻页、深链详情页（`#/ch/10/game/76` 打开「儿歌接龙」，详情不是 `dialog`）、复制链接（工具栏与详情页，含 toast）、打印媒体下隐藏工具栏 / 页脚 / 详情导航 / 复制按钮、详情内切换游戏与滚动 / 焦点恢复、Esc 分层、图片大图、360/768/1440 宽表、断网重试、插画 404、前置 / 附录边界、首屏请求、预取开关与 `/babyGame/` 子目录部署。未找到 Chrome 时会跳过；可用 `CHROME=/path/to/chrome` 指定。

## 3. 部署

### 3.1 发布内容

只上传运行期需要的五项，不要把 `docs/`、`tests/`、`tools/`、`.scratch/` 一起发布：

```
index.html
styles/
src/
data/
assets/art/panel_web/
```

所有路径均为相对路径（`data/toc.json` 里的 `docs[].file` 与插画路径也同），因此可直接部署到站点根目录或任意子目录（例如 `https://example.com/babyGame/`）。

### 3.2 GitHub Pages

1. 将上述五项放在发布目录（仓库根或 Pages 指定的目录）。
2. Pages 的发布目录不要直接指向包含 `docs/release.md` 的 `docs/`，除非把运行期五项复制进去。
3. 不需要 Actions 构建，也不需要 404 重写；hash 路由不会产生服务器路径请求。

### 3.3 其他静态托管

对象存储 / Nginx / CloudBase：上传五项，默认首页设为 `index.html`。无需配置 SPA fallback。Lighthouse 的 nginx 实操见 `docs/deploy-lighthouse.md`。

### 3.4 缓存策略

| 资源 | 建议响应头 |
|---|---|
| `index.html` | `Cache-Control: no-cache` |
| `data/toc.json`、`data/chapters/*.json`、`data/docs/*.json` | `Cache-Control: public, max-age=300` |
| `assets/art/panel_web/**` | `Cache-Control: public, max-age=300`（过渡策略） |
| `src/**/*.js`、`styles/*.css` | `Cache-Control: public, max-age=300` |

水彩步骤图共 520 张（900×600 JPG，每游戏 4 张），首张兼作卡片主图。首屏不请求插画；卡片图片使用 `loading="lazy"` 与固定 3:2 比例，文档页按需加载。

`assets/art/panel_web/**` 目前是过渡策略：重画按游戏编号同名覆盖（如 `001-1.jpg`），若设一年长缓存会让老访客看不到新图，因此先与数据同用 `max-age=300`；版本目录或内容 hash 方案完成后再恢复长缓存。数据更新后最多 5 分钟生效；如需立即生效，可在发布时给 `data/*.json` 加版本查询参数，或刷新 CDN 缓存。

## 4. 验收清单

### 自动化

- [x] 体积预算（目录 / 单文档 / 运行期 JS raw 与 gzip）由 `npm test` 与 `npm run check` 自动校验，阈值与口径定义在 `tools/budgets.mjs`
- [x] 月龄入口 8 个 chip（0-3月 … 31-36月）由 docs 游戏章派生，点击直达对应游戏章（7-9月 → `#/ch/7`）
- [x] 搜索覆盖名称 / 能力 / 月龄与文档标题；「精细动作」20 条且 meta 含「能力：」，「7-9月」12 条（按龄游戏，meta 以「月龄：」开头；章节标题为「7-9个月」）
- [x] 复制链接：文档工具栏与详情页头部复制当前 URL 并 toast 反馈；HTTP 非安全上下文走 textarea 降级
- [x] 打印媒体：隐藏工具栏、页脚、详情翻页与复制按钮（`@media print` 静态规则 + smoke 模拟）
- [x] 28 个文档（前置 1 + 第 1-21 章 + 附录 A-F）、130 条游戏；编号 01-130 连续唯一
- [x] 分组恰好覆盖 28 个文档一次，顺序与 `docs` 一致
- [x] 附录 B 37 项清单解析为 6 个 `checklist` 块
- [x] 附录 A-D 共 13 张表，E/F 追加 4 张，合计 17 张；最宽 5 列，每行列数与表头一致
- [x] 附录 D 的 1-50、附录 E 的 1-30 跨块编号连续
- [x] 伪标题升级为 `h4`，带句末标点的整段加粗保留为段落
- [x] 目录索引以 `docId` 关联文档，并保留章号
- [x] 分层依赖由 `tools/check-imports.mjs` 强制，越界依赖会让 `npm run check` 失败
- [x] 所有导入、资源与插画路径均为相对路径
- [x] 运行期源码不使用 `innerHTML`
- [x] 写死颜色只出现在 `styles/tokens.css`；每个 `<img>` 声明 `decoding`
- [x] `data/chapters` 与 `data/docs` 无孤儿文件
- [x] 首屏只请求 `toc.json`，不请求 `chapters/` 或 `docs/` JSON
- [x] 进入第 5 章后请求 `ch05.json`；1 秒后预取 `ch04/ch06`
- [x] `?prefetch=off` 时不再请求相邻文档
- [x] 子目录部署（`/babyGame/`）下目录、深链与插画正常
- [x] 360 / 768 / 1440 三档无横向滚动；三档表格容器均可横向滚动，768/1440 小节导航布局正确
- [x] 断网进入未缓存文档显示错误块；恢复网络后重试成功
- [x] 插画 404 显示同尺寸占位，卡片高度不塌陷且整卡仍可进入详情
- [x] 清单可用空格键勾选；小节导航滚动且 URL 不变，移动端点击后自动收起
- [x] 深链 `#/ch/10/game/76` 打开「儿歌接龙」全屏详情页，页面中不存在 `dialog` 详情节点
- [x] 卡片整卡单入口进入详情；详情内方向键切上 / 下一个游戏；Esc 先关大图、再返回列表
- [x] 返回列表后恢复离开时的滚动位置与触发卡片焦点；深链返回时焦点落到游戏网格标题

### 性能实测

以下为 2026-10-21 在本机（headless Chrome 155，本地静态服务，360px 视口，禁用缓存）用 `npm run smoke -- --perf` 的实测值，仅作基线；发布前在目标托管环境复测一次：

| 指标 | 预算 | 实测 |
|---|---|---|
| 首屏可交互（目录 28 行出现） | 本地 < 1 s | 38.0 ms |
| 首屏 FCP | — | 44.0 ms |
| 4G 首屏可交互（`--perf --slow`） | < 2.5 s | 956.3 ms（40 ms 延迟、1.5 Mbps，缓存禁用） |
| 缓存命中切页（第 5 → 6 章） | < 50 ms | 5.1 ms |
| CLS（目录 / 文档） | < 0.02 | 0.000 / 0.000 |

测量方式：`PerformanceNavigationTiming`、`first-contentful-paint`、`layout-shift` PerformanceObserver，以及切页点击到文档标题更新的时间。CLS 从正文内容出现开始累计；数值随机器与网络波动，发布前建议在目标环境复测一次。

### 人工

首屏请求、预取开关、子目录、三档布局、断网重试、插画 404、清单空格与小节导航、深链详情、滚动 / 焦点恢复与大图层级已上移到自动化；以下条目仍需人眼复核。

- [x] 目录 28 行、6 个分组；前置 / 第一篇 / 第二篇 / 第三篇 / 第四篇 / 附录
- [x] 首屏 8 个月龄 chip；搜索输入非空时月龄入口隐藏，清除后恢复
- [x] 点击「7-9月」进入第 7 章；目录 → 文档 → 目录两次点击内完成
- [x] 第 4 章「下一页」进入第 5 章；第 12 章进入第 13 章；第 18 章进入第 19 章；第 21 章进入附录 A
- [x] 前置「上一页」禁用；附录 F「下一页」禁用
- [x] 搜索「躲猫猫」命中并直达游戏详情页；「精细动作」按能力命中 20 条；「7-9月」命中 12 个按龄游戏；「里程碑」命中附录 A
- [x] 搜索空态显示清除按钮，清除后输入框与目录同时恢复
- [x] 文档工具栏「复制本页链接」与详情页头部「复制链接」复制当前 URL，toast 提示正确
- [x] 深链 `#/ch/10/game/76` 刷新后仍打开「儿歌接龙」
- [x] 点击卡片任意位置打开全屏详情页；浏览器后退先回该章列表（详情内切游戏用 `replace`，后退一次即回列表）
- [x] 关闭详情后焦点回到触发卡片；深链进入时关闭后焦点落到游戏网格标题
- [x] 详情页 `Esc` 返回列表；大图打开时 `Esc` 只关大图；桌面左右方向键：列表内切页、详情内切上 / 下一个游戏
- [x] 目录加载失败显示整页错误块与重试
- [x] 文字章标题、表格、清单、引用与稿件一致；附录 B 37 项可勾选
- [x] 勾选后刷新仍保留；「重置本页勾选」清空并取消全部勾选
- [x] 点击详情页主图或步骤图打开大图；滚轮 / 双指缩放、拖拽平移、左右切换、`Esc` 关闭
- [x] 大图关闭后焦点回到被点击图片；从详情页打开时只关闭大图，游戏详情保留
- [x] 浏览器打印预览：导航 / 复制 / 翻页隐藏，图片与表格完整，无块跨页撕裂

### 抽出游戏做四格一致性检查（人眼）

每个游戏 4 张步骤图并排看，按 `GLOSSARY.md` 的三个口径逐项过；发现不一致按 panel-prompt-alignment 的理由码记录，不改 `prompts/` 里的格层状态：

- [ ] **画风一致**：四张同为透明水彩、暖米调、吉卜力式动画面部；无写实脸混入（A7 画风）
- [ ] **人物一致**：妈妈发色/发型/服装/体型四张相同，无孕妇化等设定外变化；宝宝月龄感与游戏月龄字段相符；道具玩偶造型一致
- [ ] **内容一致**：每张的场景、道具、动作与提示词相符（A1 场景 / A2 道具 / A3 动作 / A4 月龄 / A5 安全 / A6 禁画项）
- [ ] 判定与重画走 `.scratch/panel-prompt-alignment/` 的批次流程：备份旧图、记台账、盲审；不直接覆盖图片
- [ ] 重画批次按锚定规程执行：每格附参考图，盲审记录首行注明参考图 key，并检查是否被参考图带偏（见 `.scratch/panel-anchoring-rollout/runbook.md`）

## 5. 回滚

部署产物与 Git 提交一一对应。回滚时重新部署上一个通过的提交中的 `index.html`、`styles/`、`src/`、`data/` 与 `assets/art/panel_web/` 即可；不要单独手改 `data/*.json` 或 `assets/art/panel_web/**`，它们是构建产物。Lighthouse 的备份位置与回滚命令见 `docs/deploy-lighthouse.md`。

## 6. 数据更新流程

1. 先运行 `npm run baseline`，把输出与 spec 的验收数字对照；不一致时先确认以哪边为准。
2. 修改 `../books/0-3-game-book/manuscript/` 下对应稿件（游戏章 `ch05-08.md`、`ch09-12.md`、`ch13-18.md`；文字章 `front-matter.md`、`part1-ch01-02.md`、`part1-ch03-04.md`、`part4-ch19-21.md`、`appendix.md`）。
3. 运行 `npm run data`。
4. 运行 `npm run check`，失败时按输出的文档 id、行号与块号修稿。
5. 运行 `npm test`，确认目录索引、块结构与产物对账通过。
6. 提交 `data/` 与 `assets/art/panel_web/` 的变更；页面代码无需改动。

## 7. 图片大图

- 大图入口只在游戏详情页：详情主图与 4 张步骤图均可点击查看大图；列表卡片整卡单入口，只进详情。
- 使用第二个原生 `<dialog>` 叠层，不新增路由、不写 URL。
- 支持滚轮 / 双指缩放（1-6 倍）、拖拽平移、双击缩放、`+ / - / 0` 与左右方向键切换。
- `Esc` 只关闭最上层大图；关闭后焦点回到被点击的图片按钮，游戏详情保留。

## 8. 清单状态

- 存储键：`babyGame:checklist:{docId}`；值只包含已勾选项，形如 `["12:0","12:2"]`。
- 读取时忽略越界或未知键；块结构变化不会让页面报错。
- 隐私模式、配额不足或禁用 localStorage 时静默降级：本次会话内勾选有效，刷新后丢失。
- 「重置本页勾选」清空该文档的存储键并取消页面上全部勾选。
