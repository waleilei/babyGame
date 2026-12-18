// 体积预算与容量阈值的唯一来源。
// check-games.mjs 与 tests/release.test.mjs 都从这里取值；文档只写指针，不重抄数字。
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

/** @type {{ toc: number, doc: number, runtimeJs: number, runtimeJsGzip: number }} 单位：字节 */
export const BUDGET = {
  /** 目录数据上限 */
  toc: 20 * 1024,
  /** 单个文档数据上限（游戏章、文字章、前置、附录统一口径） */
  doc: 45 * 1024,
  /**
   * 运行期 JS 未压缩源码总量上限。
   * 无打包决策下源码字节是本机可直接测定的零依赖口径；80 KB 为 v0.5 月龄入口 / 搜索 / 复制链接留空间。
   */
  runtimeJs: 80 * 1024,
  /** 运行期 JS 经 gzip -9 后的总量上限（近似托管层开启 gzip 后的用户侧下载口径） */
  runtimeJsGzip: 30 * 1024,
};

/** 单章游戏数超过此值就需要重新评估分页或虚拟滚动 */
export const MAX_GAMES_PER_CHAPTER = 14;

/** @param {number} bytes */
export const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

/**
 * 计算一组文件 gzip -9 后的总字节数（用户侧下载体积的近似口径）。
 * @param {string[]} files 文件绝对路径列表
 * @returns {number}
 */
export function gzipBytes(files) {
  const buffers = files.map((file) => readFileSync(file));
  return gzipSync(Buffer.concat(buffers), { level: 9 }).length;
}
