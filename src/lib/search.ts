import type { Post } from '../types';

const norm = (s: string) => s.normalize('NFC').toLowerCase();

/** 제목, 본문, 예시, 역할, 해시태그를 한 덩어리로 만든 검색 대상 문자열 */
export const searchText = (p: Post) =>
  norm(
    [
      p.title, p.definition, p.usage,
      ...p.examples.flatMap((e) => [e.condition, e.result]),
      ...p.checkPoints, ...p.plannerRoles, ...p.developerRoles, ...p.explanation, ...p.hashtags,
    ].join(' '),
  );

/** 검색어는 공백으로 나눈 모든 단어가 들어 있어야 맞습니다. '#태그' 표기와 띄어쓰기 차이는 무시합니다. */
export function filterPosts(posts: Post[], { q = '', category = '' }: { q?: string; category?: string }): Post[] {
  const terms = norm(q).split(/\s+/).map((t) => t.replace(/^#/, '')).filter(Boolean);
  return posts.filter((p) => {
    if (category && p.category !== category) return false;
    const text = searchText(p);
    const compact = text.replace(/\s+/g, '');
    return terms.every((t) => text.includes(t) || compact.includes(t));
  });
}
