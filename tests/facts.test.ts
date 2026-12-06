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
  it('18번 부하 테스트: 20회 측정의 합계·평균·p95', () => {
    const samples = [...Array(18).fill(1), 2, 11].sort((a, b) => a - b);
    expect(samples).toHaveLength(20);
    const sum = samples.reduce((a, b) => a + b);
    expect(sum).toBe(31); // 18×1 + 2 + 11
    expect(sum / samples.length).toBe(1.55);
    expect(samples[Math.ceil(0.95 * samples.length) - 1]).toBe(2); // 작은 쪽에서 19번째
    expect(Math.max(...samples)).toBe(11);
    const t = text(post(18));
    for (const s of ['합계 31초', '31 ÷ 20 = 1.55초', '19번째 = 2초']) expect(t).toContain(s);
  });

  it('20번 테스트 데이터: 가리기 예시가 규칙대로 만들어지고 길이가 유지된다', () => {
    const phone = (s: string) => s.replace(/^(\d{3})-\d{4}-(\d{4})$/, '$1-****-$2');
    const card = (s: string) => s.replace(/^\d{4}-\d{4}-\d{4}-(\d{4})$/, '****-****-****-$1');
    const email = (s: string) => s.replace(/^(.)[^@]*@/, '$1***@');
    const birth = (s: string) => s.replace(/^(\d{4})-\d{2}-\d{2}$/, '$1-**-**');
    expect(phone('010-1234-5678')).toBe('010-****-5678');
    expect(card('1234-5678-9012-3456')).toBe('****-****-****-3456');
    expect(email('user01@example.com')).toBe('u***@example.com');
    expect(birth('1990-03-21')).toBe('1990-**-**');
    expect(phone('010-1234-5678')).toHaveLength('010-1234-5678'.length);
    expect(card('1234-5678-9012-3456')).toHaveLength('1234-5678-9012-3456'.length);
    const t = text(post(20));
    for (const s of ['010-****-5678', '****-****-****-3456', 'u***@example.com', '1990-**-**']) expect(t).toContain(s);
  });

  it('21번 종료 기준: 실행률 100%, 통과율 95%, 치명 결함 1건이면 보류', () => {
    expect((120 / 120) * 100).toBe(100);
    expect((114 / 120) * 100).toBe(95);
    const [executed, passed, critical] = [120, 114, 1];
    const meets = [executed / 120 >= 1, passed / executed >= 0.95, critical === 0];
    expect(meets).toEqual([true, true, false]);
    expect(meets.every(Boolean)).toBe(false); // 종합 판정: 출시 보류
    const t = text(post(21));
    for (const s of ['120 ÷ 120 = 100%', '114 ÷ 120 = 95%', '출시 보류']) expect(t).toContain(s);
  });

  it('22번 결함 누출률: 4/40=10%, 15/60=25%, 걸러 낸 비율 90%·75%', () => {
    const rate = (inTest: number, after: number) => (after / (inTest + after)) * 100;
    expect(rate(36, 4)).toBe(10);
    expect(rate(45, 15)).toBe(25);
    expect(100 - rate(36, 4)).toBe(90);
    expect(100 - rate(45, 15)).toBe(75);
    const t = text(post(22));
    for (const s of ['4 ÷ 40 = 10%', '15 ÷ 60 = 25%', '36 ÷ 40 = 90%', '45 ÷ 60 = 75%']) expect(t).toContain(s);
  });
});
