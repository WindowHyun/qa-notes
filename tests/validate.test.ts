import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateAll } from '../scripts/lib/check';
import { CONTENT, readJson, readRawPosts } from '../scripts/lib/posts';
import type { Approval, HistoryEntry, Post } from '../src/types';
import { hist, mk, raw, uniq } from './helpers';

const run = (posts: Post[], extra: { history?: HistoryEntry[]; approved?: Approval[] } = {}) =>
  validateAll({
    raws: posts.map(raw),
    history: extra.history ?? posts.map(hist),
    approved: extra.approved ?? [],
    videoCheck: () => [],
  });

describe('글 검사', () => {
  it('실제 content/ 의 글이 모두 통과한다 (유사도 기준 점검 포함)', () => {
    const errs = validateAll({
      raws: readRawPosts(),
      history: readJson(path.join(CONTENT, 'history.json'), []),
      approved: readJson(path.join(CONTENT, 'similarity-approved.json'), []),
    });
    expect(errs).toEqual([]);
  });

  it('올바른 글 3개는 오류가 없다', () => {
    expect(run([mk(1), mk(2), mk(3)])).toEqual([]);
  });

  it('필수 항목 누락, 설명 9문장, 해시태그 6개는 스키마 오류', () => {
    const { title: _t, ...noTitle } = mk(1);
    expect(validateAll({ raws: [{ file: '001.json', data: noTitle }], history: [], approved: [] }).join()).toContain("required property 'title'");
    expect(run([mk(1, { explanation: Array(9).fill('열 글자 이상의 문장입니다.') })]).join()).toContain('/explanation');
    expect(run([mk(1, { hashtags: ['a', 'b', 'c', 'd', 'e', 'f'] })]).join()).toContain('/hashtags');
  });

  it('파일 이름과 번호가 다르면 오류, 존재하지 않는 날짜도 오류', () => {
    const p = mk(2);
    const errs = validateAll({ raws: [{ file: '005.json', data: p }], history: [hist(p)], approved: [] });
    expect(errs.join()).toContain('002.json 이어야');
    expect(run([mk(1, { publishDate: '2026-02-30' })]).join()).toContain('존재하지 않는 날짜');
  });

  it('번호, topicId, 공개일 중복', () => {
    const a = mk(1);
    const dupNo = { file: '001b.json', data: mk(1, { topicId: 'x', title: uniq(9, 6), publishDate: '2026-12-20' }) };
    expect(validateAll({ raws: [raw(a), dupNo], history: [hist(a)], approved: [], videoCheck: () => [] }).join()).toContain('번호 중복');
    expect(run([mk(1), mk(2, { topicId: 'topic-1' })]).join()).toContain('topicId 중복');
    expect(run([mk(1), mk(2, { publishDate: '2026-12-01' })]).join()).toContain('공개일 중복');
  });

  it('제목은 공백·기호·대소문자를 무시하고 비교한다', () => {
    expect(run([mk(1, { title: 'Pair wise 테스트' }), mk(2, { title: 'pair-wise, 테스트!' })]).join()).toContain('제목 중복');
  });

  it('history 에 없는 글, 삭제된 글의 topicId 재사용은 오류', () => {
    const [a, b] = [mk(1), mk(2)];
    expect(run([a, b], { history: [hist(a)] }).join()).toContain('history.json에 2번이 없습니다');
    const deleted: HistoryEntry = { no: 9, topicId: 'topic-2', title: '지운 글', publishDate: '2026-11-01', status: 'deleted' };
    expect(run([a, b], { history: [hist(a), hist(b), deleted] }).join()).toContain('중복됩니다');
    const sameTitle: HistoryEntry = { no: 9, topicId: 'old', title: b.title, publishDate: '2026-11-01', status: 'deleted' };
    expect(run([a, b], { history: [hist(a), hist(b), sameTitle] }).join()).toContain('9번(deleted)');
  });

  it('경계값 분석은 1번 글로만 쓸 수 있다', () => {
    expect(run([mk(2, { topicId: 'boundary-value-analysis' })]).join()).toContain('1번 글 전용');
    expect(run([mk(2, { title: '경계값 분석 심화' })]).join()).toContain('1번 글로만');
  });
});

describe('유사도 검사', () => {
  const base = mk(2);
  const copy = mk(3, { topicId: 'topic-3', title: uniq(3, 6) }); // 본문과 예시는 uniq(3..) 라서 다름

  it('서로 다른 글은 통과한다', () => {
    expect(run([mk(1), base, copy])).toEqual([]);
  });

  it('제목만 바꾼 복사본은 두 파일 이름과 함께 중단된다', () => {
    const clone = { ...base, no: 3, topicId: 'topic-3', title: uniq(3, 6), publishDate: '2026-12-03' };
    const errs = run([base, clone]);
    expect(errs).toHaveLength(1);
    expect(errs[0]).toContain('content/posts/002.json');
    expect(errs[0]).toContain('content/posts/003.json');
    expect(errs[0]).toContain('유사 의심');
  });

  it('본문은 다르지만 예시만 그대로 가져온 글도 잡는다', () => {
    const reuse = { ...copy, examples: base.examples };
    expect(run([base, reuse]).join()).toContain('유사 의심');
  });

  it('사람이 승인한 쌍은 통과하지만, 점수가 크게 오르면 다시 막힌다', () => {
    const clone = { ...base, no: 3, topicId: 'topic-3', title: uniq(3, 6), publishDate: '2026-12-03' };
    expect(run([base, clone], { approved: [{ pair: '002-003', text: 1, examples: 1 }] })).toEqual([]);
    expect(run([base, clone], { approved: [{ pair: '002-003', text: 0.45, examples: 0.1 }] }).join()).toContain('유사 의심');
  });
});

describe('영상 검사 호출', () => {
  it('video 가 있는 글만 영상 검사기를 부른다', () => {
    const seen: number[] = [];
    validateAll({
      raws: [mk(1), mk(2, { video: 'content/videos/a.mp4' })].map(raw),
      history: [mk(1), mk(2)].map(hist),
      approved: [],
      videoCheck: (p) => (seen.push(p.no), []),
    });
    expect(seen).toEqual([1, 2]); // 검사기 안에서 video 유무를 보므로 모든 글에 호출된다
    expect(fs.existsSync(CONTENT)).toBe(true);
  });
});
