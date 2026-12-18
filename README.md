# babyGame

面向 0-3 岁家长的亲子游戏图鉴静态站。内容来自《0-3岁亲子游戏图鉴》书稿：28 个文档（前置 + 第 1-21 章 + 附录 A-F）、130 个游戏、520 张水彩步骤图。纯静态 SPA，原生 ES Modules，零依赖、零打包。

## 本地跑

```bash
npm run serve        # http://localhost:5173/
# 或
./start.sh
```

必须经 HTTP 访问；`file://` 下浏览器会拦截 `fetch` 与 ES Modules。

## 门禁

```bash
npm run check        # 依赖分层 / 文档 / 数据产物与体积预算 / 提示词
npm test             # node --test 单元测试
npm run smoke        # headless Chrome 端到端冒烟（无 Chrome 自动跳过）
npm run verify       # = data + check + test；会重写 data/ 与 assets/，仅改稿时用
```

提交门禁是只读的 `npm run check && npm test`：本地由 `.githooks/pre-commit` 承担（新克隆执行一次 `git config core.hooksPath .githooks`），远端由 `.github/workflows/verify.yml` 执行。

## 改稿流程

书稿在仓库同级的 `../books/0-3-game-book`（可用 `BOOK_DIR` 覆盖）。修改稿件后运行 `npm run data` 重新生成 `data/` 与 `assets/art/panel_web/`，再跑 `npm run verify`。`npm run data` 不属于日常门禁。

## 部署

线上站点：http://170.106.159.211:8088/ 。发布门禁、验收清单与回滚见 `docs/release.md`；Lighthouse 部署实操（nginx、缓存、git 部署与备份）见 `docs/deploy-lighthouse.md`。

## 文档地图

- `AGENTS.md`：仓库入口与 Agent 约定
- `docs/architecture.md`：当前架构（分层、路由、数据契约、性能预算、质量保障）
- `docs/release.md`：发布手册（门禁、验收、部署、回滚）
- `docs/deploy-lighthouse.md`：Lighthouse 部署实操与实测记录
- `GLOSSARY.md`：领域术语
- `docs/adr/`：架构决策记录

当前版本：0.5.0（以 `package.json` 为准）。
