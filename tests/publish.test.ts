import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { findLeaks } from '../scripts/lib/guard';
import { isPublished, kstDate } from '../scripts/lib/posts';
import { seriesNav } from '../src/lib/series';
import { mk } from './helpers';

describe('공개 날짜 필터', () => {
  it('한국 날짜는 UTC+9 기준이다', () => {
    expect(kstDate(new Date('2026-12-05T14:59:59Z'))).toBe('2026-12-05');
    expect(kstDate(new Date('2026-12-05T15:00:00Z'))).toBe('2026-12-06');
  });

  it('draft 이거나 공개일 전이면 공개되지 않는다 (공개일 당일은 공개)', () => {
    expect(isPublished({ draft: false, publishDate: '2026-12-05' }, '2026-12-05')).toBe(true);
    expect(isPublished({ draft: false, publishDate: '2026-12-06' }, '2026-12-05')).toBe(false);
    expect(isPublished({ draft: true, publishDate: '2026-01-01' }, '2026-12-05')).toBe(false);
  });
});

describe('이전·다음 글', () => {
  it('같은 시리즈 안에서 공개된 글만 오간다', () => {
    const pub = [mk(1), mk(3), mk(4, { series: { id: 'other', name: '다른' } })]; // 2번은 미공개라서 목록에 없다
    expect(seriesNav(pub, pub[0])).toEqual({ prev: undefined, next: pub[1] });
    expect(seriesNav(pub, pub[1])).toEqual({ prev: pub[0], next: undefined });
    expect(seriesNav(pub, pub[2])).toEqual({ prev: undefined, next: undefined });
  });
});

describe('배포물 검사', () => {
  const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'dist-'));
  const [pub, hidden] = [mk(1), mk(2, { topicId: 'secret-topic', definition: '숨겨야 하는 정의 문장입니다 열 글자 이상' })];

  it('공개되지 않은 글의 폴더나 내용이 있으면 잡는다', () => {
    const d = tmp();
    fs.mkdirSync(path.join(d, 'posts', '001'), { recursive: true });
    fs.mkdirSync(path.join(d, 'posts', '002'), { recursive: true });
    fs.writeFileSync(path.join(d, 'sitemap.xml'), `<loc>secret-topic</loc>`);
    fs.writeFileSync(path.join(d, 'index.html'), hidden.definition);
    const leaks = findLeaks(d, [pub], [hidden]).join('\n');
    expect(leaks).toContain('dist/posts/002');
    expect(leaks).toContain('sitemap.xml');
    expect(leaks).toContain('index.html');
  });

  it('깨끗하면 아무것도 돌려주지 않는다', () => {
    const d = tmp();
    fs.mkdirSync(path.join(d, 'posts', '001'), { recursive: true });
    fs.writeFileSync(path.join(d, 'index.html'), pub.definition);
    expect(findLeaks(d, [pub], [hidden])).toEqual([]);
  });
});
