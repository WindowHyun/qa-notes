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
  it('25번 데이터 이관: 10,000 − 9,987 = 13명, 누락 비율 0.13%', () => {
    expect(10000 - 9987).toBe(13);
    expect((13 / 10000) * 100).toBeCloseTo(0.13, 10);
    const t = text(post(25));
    for (const s of ['10,000 − 9,987 = 13명', '13 ÷ 10,000 = 0.13%']) expect(t).toContain(s);
  });

  it('26번 테스트 계획: 60개 ÷ 하루 12개 = 5일, 하루 지연되면 6일', () => {
    expect(60 / 12).toBe(5);
    expect(60 / 12 + 1).toBe(6);
    const t = text(post(26));
    for (const s of ['60개 ÷ 하루 12개 = 5일', '→ 6일']) expect(t).toContain(s);
  });

  it('28번 자동화 대상 선정: 200분, 3개월, 월 40분, 15개월', () => {
    expect(20 * 10).toBe(200);
    expect(600 / 200).toBe(3);
    expect(20 * 2).toBe(40);
    expect(600 / 40).toBe(15);
    const t = text(post(28));
    for (const s of ['20분 × 10회 = 200분', '600 ÷ 200 = 3개월', '600 ÷ 40 = 15개월']) expect(t).toContain(s);
  });

  it('29번 날짜와 시간: 30일 이용권 만료일과 윤년 규칙', () => {
    const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    expect([leap(2028), leap(2027), leap(2100), leap(2000)]).toEqual([true, false, false, true]);
    const plus30 = (iso: string) => {
      const d = new Date(`${iso}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() + 30);
      return d.toISOString().slice(0, 10);
    };
    expect(plus30('2028-02-01')).toBe('2028-03-02');
    expect(plus30('2027-02-01')).toBe('2027-03-03');
    expect(plus30('2027-01-31')).toBe('2027-03-02');
    expect(plus30('2100-02-01')).toBe('2100-03-03');
    const t = text(post(29));
    for (const s of ['2028-03-02', '2027-03-03', '2027-03-02', '2100-03-03']) expect(t).toContain(s);
  });

  it('30번 호환성: 브라우저 점유율의 합과 누적값', () => {
    const share = [45, 28, 14, 9, 4];
    expect(share.reduce((a, b) => a + b, 0)).toBe(100);
    const cum = share.map((_, i) => share.slice(0, i + 1).reduce((a, b) => a + b, 0));
    expect(cum).toEqual([45, 73, 87, 96, 100]);
    const t = text(post(30));
    for (const s of ['누적 45%', '누적 73%', '누적 87%', '누적 96%', '누적 100%']) expect(t).toContain(s);
  });

  it('32번 변이 테스트: 살아남은 10개, 변이 점수 80%', () => {
    expect(50 - 40).toBe(10);
    expect((40 / 50) * 100).toBe(80);
    const t = text(post(32));
    for (const s of ['50 − 40', '40 ÷ 50 = 80%']) expect(t).toContain(s);
  });

  it('33번 사용성: 참가자 5명의 성공률 100·80·60·20%', () => {
    expect([5, 4, 3, 1].map((n) => (n / 5) * 100)).toEqual([100, 80, 60, 20]);
    const t = text(post(33));
    for (const s of ['5 ÷ 5 = 100%', '4 ÷ 5 = 80%', '3 ÷ 5 = 60%', '1 ÷ 5 = 20%']) expect(t).toContain(s);
  });

  it('34번 카나리: 중단 기준 0.8%, 5% 단계 0.5%는 계속, 25% 단계 1.5%는 중단', () => {
    const limit = Math.round(0.4 * 2 * 10) / 10;
    expect(limit).toBe(0.8);
    const r5 = (10 / 2000) * 100;
    const r25 = (120 / 8000) * 100;
    expect(r5).toBeCloseTo(0.5, 10);
    expect(r25).toBeCloseTo(1.5, 10);
    expect(r5 <= limit).toBe(true);
    expect(r25 > limit).toBe(true);
    const t = text(post(34));
    for (const s of ['0.4 × 2 = 0.8%', '10 ÷ 2,000 = 0.5%', '120 ÷ 8,000 = 1.5%']) expect(t).toContain(s);
  });

  it('35번 동시성: 재고 5개에 주문 8건이면 성공 5건, 부족 안내 3건', () => {
    expect(8 - 5).toBe(3);
    expect(text(post(35))).toContain('8 − 5 = 3건');
  });

  it('36번 결과 보고: 82+10+8=100, 통과율 82%, 실행한 비율 92%', () => {
    expect(82 + 10 + 8).toBe(100);
    expect((82 / 100) * 100).toBe(82);
    expect(((82 + 10) / 100) * 100).toBe(92);
    const t = text(post(36));
    for (const s of ['82 ÷ 100 = 82%', '82 + 10 + 8 = 100개', '(82 + 10) ÷ 100 = 92%']) expect(t).toContain(s);
  });

  it('37번 보안 기초: 5회 실패 시 15분 잠금, 10:00 + 15분 = 10:15', () => {
    const toMin = (hm: string) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3));
    const unlock = toMin('10:00') + 15;
    expect(unlock).toBe(toMin('10:15'));
    expect(toMin('10:14') < unlock).toBe(true);
    expect(5 - 4).toBe(1);
    const t = text(post(37));
    for (const s of ['10:00에 잠긴 뒤 10:14에 시도', '해제는 10:15', '10:15에 맞는 비밀번호']) expect(t).toContain(s);
  });

  it('38번 복구: 10:00 → 10:24는 24분, 09:57 → 10:00은 3분, 둘 다 목표 이내', () => {
    const toMin = (hm: string) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3));
    const took = toMin('10:24') - toMin('10:00');
    const lost = toMin('10:00') - toMin('09:57');
    expect([took, lost]).toEqual([24, 3]);
    expect(took <= 30 && lost <= 5).toBe(true);
    const t = text(post(38));
    for (const s of ['복구에 24분 걸림', '3분 · 목표 5분 이내 통과']) expect(t).toContain(s);
  });

  it('39번 결함 원인 분석: 12+9+6+3=30건이고 비율 40·30·20·10%', () => {
    const n = [12, 9, 6, 3];
    expect(n.reduce((a, b) => a + b, 0)).toBe(30);
    expect(n.map((x) => (x / 30) * 100)).toEqual([40, 30, 20, 10]);
    const t = text(post(39));
    for (const s of ['12 ÷ 30 = 40%', '9 ÷ 30 = 30%', '6 ÷ 30 = 20%', '3 ÷ 30 = 10%', '12 + 9 + 6 + 3 = 30건']) expect(t).toContain(s);
  });

  it('40번 테스트 환경: 20개 중 17개 같으면 다른 것 3개, 일치율 85%', () => {
    expect(20 - 17).toBe(3);
    expect((17 / 20) * 100).toBe(85);
    expect(text(post(40))).toContain('85%');
  });

  it('41번 현지화: 글자 수 4자와 11자(공백 포함), 2.75배', () => {
    expect([...'주문하기'].length).toBe(4);
    expect('Place order'.length).toBe(11);
    expect(11 / 4).toBe(2.75);
    const t = text(post(41));
    for (const s of ['4자', '11자 · 4자의 2.75배', '01/10/2027']) expect(t).toContain(s);
  });

  it('42번 데이터 기반: 쿠폰 5종 × 등급 3종 = 15행', () => {
    expect(5 * 3).toBe(15);
    expect(text(post(42))).toContain('15행');
  });

  it('43번 라이브러리 업데이트: 1.4.2 기준으로 1.4.3은 패치, 1.5.0은 마이너, 2.0.0은 메이저', () => {
    const kind = (from: string, to: string) => {
      const [a, b] = from.split('.').map(Number);
      const [c, d] = to.split('.').map(Number);
      return c !== a ? 'major' : d !== b ? 'minor' : 'patch';
    };
    expect(['1.4.3', '1.5.0', '2.0.0'].map((v) => kind('1.4.2', v))).toEqual(['patch', 'minor', 'major']);
    const t = text(post(43));
    for (const s of ['1.4.3', '1.5.0', '2.0.0']) expect(t).toContain(s);
  });
});
