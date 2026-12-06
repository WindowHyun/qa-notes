import path from 'node:path';
import type { Approval, HistoryEntry, Post } from '../src/types';
import { similarity, validateAll } from './lib/check';
import { CONTENT, isPublished, readJson, readRawPosts } from './lib/posts';

const raws = readRawPosts();
const history = readJson<HistoryEntry[]>(path.join(CONTENT, 'history.json'), []);
const approved = readJson<Approval[]>(path.join(CONTENT, 'similarity-approved.json'), []);
const errs = validateAll({ raws, history, approved });

if (process.argv.includes('--scores')) {
  const ps = raws.map((r) => r.data as Post).filter(Boolean);
  for (let i = 0; i < ps.length; i++)
    for (let j = i + 1; j < ps.length; j++) {
      const s = similarity(ps[i], ps[j]);
      console.log(`${ps[i].no}-${ps[j].no}  본문 ${s.text.toFixed(2)}  예시 ${s.examples.toFixed(2)}`);
    }
}

if (errs.length) {
  console.error(`검사 실패 (${errs.length}건):\n` + errs.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
const posts = raws.map((r) => r.data as Post);
const pub = posts.filter((p) => isPublished(p)).length;
console.log(`검사 통과: 글 ${posts.length}개 (오늘 공개 ${pub}개, 그 외 ${posts.length - pub}개)`);
