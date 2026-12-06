import { describe, expect, it } from 'vitest';
import { filterPosts } from '../src/lib/search';
import { mk } from './helpers';

const posts = [
  mk(1, { title: '경계값 분석', hashtags: ['경계값분석', '입력검증'], explanation: ['범위의 끝을 확인합니다.', '둘', '셋', '넷', '다섯'] }),
  mk(2, { title: '동등 분할', category: '테스트 전략', hashtags: ['대표값'], definition: '그룹마다 대표값 하나를 시험합니다.' }),
];

describe('검색', () => {
  it('제목, 본문, 태그로 찾는다', () => {
    expect(filterPosts(posts, { q: '동등' }).map((p) => p.no)).toEqual([2]);
    expect(filterPosts(posts, { q: '범위의 끝' }).map((p) => p.no)).toEqual([1]);
    expect(filterPosts(posts, { q: '#입력검증' }).map((p) => p.no)).toEqual([1]);
  });

  it('띄어쓰기가 달라도 찾고, 여러 단어는 모두 들어 있어야 한다', () => {
    expect(filterPosts(posts, { q: '경계값분석' }).map((p) => p.no)).toEqual([1]);
    expect(filterPosts(posts, { q: '대표값 그룹' }).map((p) => p.no)).toEqual([2]);
    expect(filterPosts(posts, { q: '대표값 범위' })).toEqual([]);
  });

  it('결과가 없으면 빈 목록, 분류 필터와 함께 쓸 수 있다', () => {
    expect(filterPosts(posts, { q: '없는단어' })).toEqual([]);
    expect(filterPosts(posts, { category: '테스트 전략' }).map((p) => p.no)).toEqual([2]);
    expect(filterPosts(posts, { q: '경계값', category: '테스트 전략' })).toEqual([]);
    expect(filterPosts(posts, {})).toHaveLength(2);
  });
});
