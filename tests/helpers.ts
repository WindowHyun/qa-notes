import { pad, type HistoryEntry, type Post } from '../src/types';
import type { RawPost } from '../scripts/lib/posts';

/** 글마다 겹치지 않는 한글 글자로 채워서, 서로 다른 글끼리는 유사도가 0이 되게 합니다. */
export const uniq = (no: number, len: number, salt = 0) =>
  Array.from({ length: len }, (_, i) => String.fromCharCode(0xac00 + no * 300 + salt * 100 + i)).join('');

export const mk = (no: number, o: Partial<Post> = {}): Post => ({
  no,
  topicId: `topic-${no}`,
  publishDate: `2026-12-${String(no).padStart(2, '0')}`,
  category: '테스트 설계',
  series: { id: 'design', name: '테스트 설계 기법' },
  draft: false,
  title: uniq(no, 6, 0),
  definition: uniq(no, 30, 1),
  usage: uniq(no, 20, 2),
  exampleHeaders: ['입력', '결과'],
  examples: [0, 1, 2].map((i) => ({ condition: uniq(no, 8, 0) + i, result: uniq(no, 8, 1) + i })),
  checkPoints: [uniq(no, 12, 2), uniq(no, 14, 2)],
  plannerRoles: [uniq(no, 20, 1), uniq(no, 22, 1)],
  developerRoles: [uniq(no, 20, 2), uniq(no, 22, 2)],
  explanation: [1, 2, 3, 4, 5].map((i) => uniq(no, 20 + i, 1)),
  hashtags: ['태그'],
  ...o,
});

export const raw = (p: Post): RawPost => ({ file: `${pad(p.no)}.json`, data: p });
export const hist = (p: Post): HistoryEntry => ({
  no: p.no, topicId: p.topicId, title: p.title, publishDate: p.publishDate, status: 'active',
});
