function matchRank(value, needle) {
  const text = String(value ?? '').toLowerCase();
  if (!text) return -1;
  if (text === needle) return 0;
  if (text.startsWith(needle)) return 1;
  if (text.includes(needle)) return 2;
  return -1;
}

export function groupDocs(toc) {
  const byId = new Map((toc?.docs ?? []).map((doc) => [doc.id, doc]));
  return (toc?.groups ?? []).map((group) => ({
    id: group.id,
    no: group.no ?? null,
    title: group.title,
    docs: (group.docIds ?? []).map((id) => byId.get(id)).filter(Boolean),
  }));
}

/** 月龄入口：docs 中 meta 为「N-M月」的游戏章，游戏数按 gameIndex 统计。 */
export function selectAgeEntries(toc) {
  const counts = new Map();
  for (const game of toc?.gameIndex ?? []) counts.set(game.docId, (counts.get(game.docId) ?? 0) + 1);
  return (toc?.docs ?? [])
    .filter((doc) => doc?.kind === 'games' && /^\d+-\d+月$/.test(doc.meta ?? ''))
    .map((doc) => ({ docId: doc.id, age: doc.meta, no: doc.no, count: counts.get(doc.id) ?? 0 }));
}

export function selectNeighbors(toc, docId) {
  const docs = toc?.docs ?? [];
  const index = docs.findIndex((doc) => doc.id === docId);
  if (index < 0) return { prev: null, next: null };
  return {
    prev: index > 0 ? docs[index - 1] : null,
    next: index < docs.length - 1 ? docs[index + 1] : null,
  };
}

/**
 * 搜索 130 个游戏（名称 / 能力 / 月龄）与 28 个文档标题/短标题。
 * 排序：完全匹配 → 前缀 → 包含；同分按全书顺序；同文档内游戏在文档前。
 * 游戏只出一条：最低 rank，同 rank 优先 name > ability > age；`matched` 记录维度。
 */
export function searchCatalog(toc, query) {
  const needle = String(query ?? '').trim().toLowerCase();
  if (!needle) return [];

  const docs = toc?.docs ?? [];
  const orderOf = new Map(docs.map((doc, index) => [doc.id, index]));
  const hits = [];

  for (const doc of docs) {
    const ranks = [matchRank(doc.title, needle), matchRank(doc.shortTitle, needle)]
      .filter((rank) => rank >= 0);
    if (ranks.length === 0) continue;
    hits.push({
      kind: 'doc',
      docId: doc.id,
      docNo: doc.no,
      docKind: doc.kind,
      meta: doc.meta,
      title: doc.title,
      matched: 'title',
      rank: Math.min(...ranks),
      order: orderOf.get(doc.id) ?? docs.length,
      tie: 1,
    });
  }

  for (const game of toc?.gameIndex ?? []) {
    const candidates = [
      ['name', matchRank(game.name, needle)],
      ['ability', matchRank(game.ability, needle)],
      ['age', matchRank(game.age, needle)],
    ].filter(([, rank]) => rank >= 0);
    if (candidates.length === 0) continue;
    const [matched, rank] = candidates.reduce((best, item) => (item[1] < best[1] ? item : best));
    hits.push({
      kind: 'game',
      docId: game.docId,
      docNo: game.chapterNo,
      gameId: game.id,
      title: game.name,
      age: game.age,
      ability: game.ability,
      matched,
      rank,
      order: orderOf.get(game.docId) ?? docs.length,
      tie: 0,
    });
  }

  hits.sort((a, b) => a.rank - b.rank || a.order - b.order || a.tie - b.tie);
  return hits;
}
