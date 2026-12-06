import { describe, expect, it } from 'vitest';
import { loadPosts } from '../scripts/lib/posts';
import type { Post } from '../src/types';

const post = (no: number): Post => loadPosts().find((p) => p.no === no)!;
const text = (p: Post) => JSON.stringify(p);

describe('글 속 숫자와 계산 확인', () => {
  it('1번 경계값: 허용 1~4장일 때 0·1·4·5장의 판정', () => {
    const allowed = (n: number) => n >= 1 && n <= 4;
    for (const e of post(1).examples) {
      const n = Number.parseInt(e.condition, 10);
      expect(e.result.startsWith(allowed(n) ? '허용' : '거부')).toBe(true);
    }
  });

  it('3번 결정 테이블: 조건 2개의 조합은 2²=4개이고 연장 가능은 한 곳뿐', () => {
    const p = post(3);
    expect(p.examples).toHaveLength(2 ** 2);
    expect(new Set(p.examples.map((e) => e.condition)).size).toBe(4);
    expect(p.examples.filter((e) => e.result === '연장 가능')).toHaveLength(1);
    expect(2 ** 3).toBe(8); // 체크 포인트의 '2×2×2 = 8개'
  });

  it('5번 페어와이즈: 27, 9, 81 과 9개 조합이 모든 값 쌍을 덮는다', () => {
    const p = text(post(5));
    expect(3 * 3 * 3).toBe(27);
    expect(3 ** 4).toBe(81);
    expect(p).toContain('3×3×3 = 27개');
    expect(p).toContain('3×3 = 9쌍');
    expect(p).toContain('전체 81개');
    // 변수 4개, 값 3개씩인 9개 조합(직교배열)이 어느 두 변수의 값 쌍도 빠뜨리지 않는다
    const rows = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => [i, j, (i + j) % 3, (i + 2 * j) % 3]));
    expect(rows).toHaveLength(9);
    for (let a = 0; a < 4; a++)
      for (let b = a + 1; b < 4; b++) expect(new Set(rows.map((r) => `${r[a]}${r[b]}`)).size).toBe(9);
  });

  it('12번 테스트 피라미드: 700+200+100 = 1,000 이고 비율은 70·20·10%', () => {
    const counts = [700, 200, 100];
    const total = counts.reduce((a, b) => a + b);
    expect(total).toBe(1000);
    expect(counts.map((c) => (c / total) * 100)).toEqual([70, 20, 10]);
    expect(text(post(12))).toContain('1,000개');
  });

  it('16번 커버리지: 170/200, 6/8, 18/20 의 비율', () => {
    expect((170 / 200) * 100).toBe(85);
    expect((6 / 8) * 100).toBe(75);
    expect((18 / 20) * 100).toBe(90);
    const t = text(post(16));
    for (const s of ['170 ÷ 200 = 85%', '6 ÷ 8 = 75%', '18 ÷ 20 = 90%']) expect(t).toContain(s);
  });

  it('17번 불안정한 테스트: 20번 중 17번 성공은 85%', () => {
    expect((17 / 20) * 100).toBe(85);
    expect(20 - 17).toBe(3);
    expect(text(post(17))).toContain('20번 중 17번 성공 (85%)');
  });

  it('7번 리스크: 가능성×영향 점수와 내림차순 순서', () => {
    const p = post(7);
    const scores = p.examples.map((e) => {
      const m = /\((\d)×(\d)\)/.exec(e.condition)!;
      const [x, y] = [Number(m[1]), Number(m[2])];
      expect(e.result).toBe(`${x}×${y} = ${x * y}`);
      return x * y;
    });
    expect(scores).toEqual([15, 10, 8, 4]);
    expect(5 * 5).toBe(25); // '최대 25점'
  });
});
