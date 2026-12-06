import type { Post } from '../types';

/** 같은 시리즈 안에서 이전·다음 글. 넘겨 주는 목록(공개된 글)만 대상으로 합니다. */
export function seriesNav(published: Post[], post: Post) {
  const s = published.filter((p) => p.series.id === post.series.id).sort((a, b) => a.no - b.no);
  const i = s.findIndex((p) => p.no === post.no);
  return { prev: i > 0 ? s[i - 1] : undefined, next: i >= 0 ? s[i + 1] : undefined };
}

export function groupSeries(posts: Post[]) {
  const m = new Map<string, { id: string; name: string; posts: Post[] }>();
  for (const p of [...posts].sort((a, b) => a.no - b.no)) {
    const s = m.get(p.series.id) ?? { ...p.series, posts: [] };
    s.posts.push(p);
    m.set(p.series.id, s);
  }
  return [...m.values()];
}
