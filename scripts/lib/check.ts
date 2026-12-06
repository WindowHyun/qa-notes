import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import Ajv from 'ajv';
import { pad, type Approval, type HistoryEntry, type Post } from '../../src/types';
import { CONTENT, ROOT, type RawPost } from './posts';

export const MAX_VIDEO_BYTES = 20 * 1024 * 1024;
// 실제 글 7개의 쌍별 최고 점수(본문 0.11, 예시 0.03)의 2~10배, 제목만 바꾼 복사본(1.0)보다는 훨씬 낮게 잡았습니다.
// 글이 늘어 오탐이 잦으면 `npm run validate -- --scores`로 점수 분포를 보고 조정하세요.
export const THRESHOLD = { text: 0.25, examples: 0.3 };
const APPROVAL_MARGIN = 0.05;

const schema = JSON.parse(fs.readFileSync(path.join(ROOT, 'schema', 'post.schema.json'), 'utf8'));
const validateSchema = new Ajv({ allErrors: true }).compile(schema);

/** 공백·기호·대소문자를 무시한 비교용 문자열 */
export const normTitle = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

const grams = (s: string) => {
  const t = normTitle(s);
  const set = new Set<string>();
  for (let i = 0; i < t.length - 1; i++) set.add(t.slice(i, i + 2));
  return set;
};
const jaccard = (a: Set<string>, b: Set<string>) => {
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  const union = a.size + b.size - inter;
  return union ? inter / union : 0;
};
const exampleText = (p: Post) => p.examples.flatMap((e) => [e.condition, e.result]).join(' ');
const bodyText = (p: Post) => [p.definition, exampleText(p), ...p.checkPoints, ...p.explanation].join(' ');

/** 본문과 예시를 각각 글자 2개 단위로 쪼개 겹치는 정도(0~1)를 잽니다. */
export const similarity = (a: Post, b: Post) => ({
  text: jaccard(grams(bodyText(a)), grams(bodyText(b))),
  examples: jaccard(grams(exampleText(a)), grams(exampleText(b))),
});

const isRealDate = (s: string) => {
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

export function checkVideo(p: Post): string[] {
  if (!p.video) return [];
  const label = `content/posts/${pad(p.no)}.json의 video`;
  const file = path.join(CONTENT, 'videos', path.basename(p.video));
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return [`${label}: 파일이 없습니다 (${p.video})`];
  const errs: string[] = [];
  const size = fs.statSync(file).size;
  if (size > MAX_VIDEO_BYTES) errs.push(`${label}: 용량이 ${(size / 1048576).toFixed(1)}MB입니다 (최대 20MB)`);
  const r = spawnSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,pix_fmt:format=format_name', '-of', 'json', file],
    { encoding: 'utf8' },
  );
  if ((r.error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT')
    return [...errs, `${label}: ffprobe가 없어 영상 형식을 검사할 수 없습니다`];
  if (r.status !== 0) return [...errs, `${label}: 영상 파일을 읽을 수 없습니다 (${p.video})`];
  const info = JSON.parse(r.stdout) as {
    streams?: { codec_type: string; codec_name: string; pix_fmt?: string }[];
    format?: { format_name?: string };
  };
  const v = info.streams?.find((s) => s.codec_type === 'video');
  if (!info.format?.format_name?.includes('mp4')) errs.push(`${label}: MP4 형식이 아닙니다`);
  if (!v) errs.push(`${label}: 영상 스트림이 없습니다`);
  else {
    if (v.codec_name !== 'h264') errs.push(`${label}: H.264가 아닙니다 (${v.codec_name})`);
    if (v.pix_fmt !== 'yuv420p') errs.push(`${label}: yuv420p가 아니라 일부 휴대폰에서 재생되지 않습니다 (${v.pix_fmt})`);
  }
  return errs;
}

export type CheckInput = {
  raws: RawPost[];
  history: HistoryEntry[];
  approved: Approval[];
  videoCheck?: (p: Post) => string[];
};

export function validateAll({ raws, history, approved, videoCheck = checkVideo }: CheckInput): string[] {
  const errs: string[] = [];
  const posts: { name: string; p: Post }[] = [];

  for (const r of raws) {
    const name = `content/posts/${r.file}`;
    if (r.error) {
      errs.push(`${name}: JSON 형식 오류 (${r.error})`);
      continue;
    }
    if (!validateSchema(r.data)) {
      for (const e of validateSchema.errors ?? []) errs.push(`${name}${e.instancePath}: ${e.message}`);
      continue;
    }
    const p = r.data as unknown as Post;
    if (r.file !== `${pad(p.no)}.json`) errs.push(`${name}: 파일 이름은 ${pad(p.no)}.json 이어야 합니다 (no: ${p.no})`);
    if (!isRealDate(p.publishDate)) errs.push(`${name}: 존재하지 않는 날짜입니다 (${p.publishDate})`);
    if (p.no !== 1 && normTitle(p.title).includes('경계값분석'))
      errs.push(`${name}: 경계값 분석은 1번 글로만 쓸 수 있습니다`);
    posts.push({ name, p });
  }

  const unique = (label: string, key: (p: Post) => string | number) => {
    const seen = new Map<string | number, string>();
    for (const { name, p } of posts) {
      const k = key(p);
      const prev = seen.get(k);
      if (prev) errs.push(`${label} 중복: ${prev} ↔ ${name} (${k})`);
      else seen.set(k, name);
    }
  };
  unique('번호', (p) => p.no);
  unique('topicId', (p) => p.topicId);
  unique('제목', (p) => normTitle(p.title));
  unique('공개일', (p) => p.publishDate);

  const seriesNames = new Map<string, string>();
  for (const { name, p } of posts) {
    const prev = seriesNames.get(p.series.id);
    if (prev && prev !== p.series.name) errs.push(`${name}: 시리즈 ${p.series.id}의 이름이 다른 글과 다릅니다`);
    seriesNames.set(p.series.id, p.series.name);
  }

  // history: 삭제·비공개 글의 topicId도 남겨서 재사용을 막는다.
  const hNo = new Set<number>();
  const hTopic = new Map<string, number>();
  for (const h of history) {
    if (hNo.has(h.no)) errs.push(`content/history.json: 번호 ${h.no}가 중복됩니다`);
    if (hTopic.has(h.topicId)) errs.push(`content/history.json: topicId ${h.topicId}가 중복됩니다`);
    hNo.add(h.no);
    hTopic.set(h.topicId, h.no);
  }
  const postNos = new Set(posts.map(({ p }) => p.no));
  for (const { name, p } of posts) {
    if (!hNo.has(p.no)) errs.push(`${name}: content/history.json에 ${p.no}번이 없습니다. 항목을 추가하세요`);
    const owner = hTopic.get(p.topicId);
    if (owner === undefined) errs.push(`${name}: content/history.json에 topicId ${p.topicId}가 없습니다`);
    else if (owner !== p.no) errs.push(`${name}: topicId ${p.topicId}는 history의 ${owner}번 글이 이미 썼습니다`);
    if (p.topicId === 'boundary-value-analysis' && p.no !== 1) errs.push(`${name}: 경계값 분석 topicId는 1번 글 전용입니다`);
    for (const h of history)
      if (!postNos.has(h.no) && normTitle(h.title) === normTitle(p.title))
        errs.push(`${name}: 제목이 history의 ${h.no}번(${h.status}) 글과 같습니다`);
  }

  // 유사도: 두 파일 이름을 함께 보여 준다. 승인된 쌍은 점수가 크게 오르지 않는 한 통과.
  const approvedMap = new Map(approved.map((a) => [a.pair, a]));
  for (let i = 0; i < posts.length; i++)
    for (let j = i + 1; j < posts.length; j++) {
      const [a, b] = [posts[i], posts[j]];
      const s = similarity(a.p, b.p);
      if (s.text < THRESHOLD.text && s.examples < THRESHOLD.examples) continue;
      const key = `${pad(a.p.no)}-${pad(b.p.no)}`;
      const ok = approvedMap.get(key);
      if (ok && s.text <= ok.text + APPROVAL_MARGIN && s.examples <= ok.examples + APPROVAL_MARGIN) continue;
      errs.push(
        `유사 의심: ${a.name} ↔ ${b.name} (본문 ${s.text.toFixed(2)}/기준 ${THRESHOLD.text}, 예시 ${s.examples.toFixed(2)}/기준 ${THRESHOLD.examples}). ` +
          `다른 글이 맞다면 content/similarity-approved.json에 {"pair":"${key}","text":${s.text.toFixed(2)},"examples":${s.examples.toFixed(2)}} 를 추가하세요`,
      );
    }

  for (const { p } of posts) errs.push(...videoCheck(p));
  return errs;
}
