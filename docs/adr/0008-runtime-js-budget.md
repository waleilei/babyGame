# 0008 运行期 JS 体积预算双口径（raw 与 gzip）

日期：2026-12-18　状态：已接受

## 背景

ADR-0002 的全屏详情与 v0.5 候选功能（月龄入口、搜索、复制链接）持续增加运行期代码。此前 `tools/budgets.mjs` 只有 `runtimeJs: 76 * 1024` 一条未压缩源码总量上限，实测 77,553 B，余量 271 B（不足 1%），新功能已无空间；同时项目坚持不打包、不压缩、零依赖，源码字节与用户实际下载量（托管层开启 gzip 后约 21,415 B）差异大。单一 raw 口径既容易触顶，也说不清用户侧成本。

## 决定

1. **保留 raw 预算并上调为 80 KB**：`runtimeJs: 80 * 1024`。raw 是零依赖、无构建、可在本机直接测定的口径，约束「不打包决策」下的源码规模与模块数量。
2. **新增 gzip 预算 30 KB**：`runtimeJsGzip: 30 * 1024`。用 `node:zlib` 的 `gzipSync(..., { level: 9 })` 计算运行期 JS 合并后的总压缩字节数（近似托管层开启 gzip 后的用户侧下载口径）。`tools/budgets.mjs` 导出 `gzipBytes(files)`，供 `tools/check-games.mjs` 与 `tests/release.test.mjs` 复用。
3. **两口径都硬失败**：`npm run check` 与 `npm test` 任一超限即失败，不设「只看 raw」的例外。
4. **警告阈值**：raw 用量超过预算 90%、gzip 用量超过预算 80% 时，由 `tools/check-games.mjs` 各输出一行警告；警告不影响退出码，超限仍硬失败。
5. **文档只写指针不抄数字**：`docs/release.md` 不写体积字面量，阈值以 `tools/budgets.mjs` 为唯一来源，并由 `tools/check-docs.mjs` 机械校验。

## 后果

- 无打包、零依赖的路线在 v0.5 仍成立；`runtimeJs` 80 KB 与 `runtimeJsGzip` 30 KB 是下一次复评前的边界。
- 新增功能需同时关注 raw 与 gzip 用量：重复语义或可压缩性差的代码即使 raw 未超限，也可能先撞上 gzip 阈值。
- **重估触发条件**：raw 用量超过预算 90%、gzip 用量超过预算 80%、引入任何打包或压缩构建步骤、或运行期模块数超过 `docs/architecture.md` 的切换阈值（模块数 > 50）时，重新评估双口径阈值或构建方案。
- 若托管层未开启 gzip，用户实际下载仍接近 raw 口径；此时 gzip 预算只作趋势指标。
