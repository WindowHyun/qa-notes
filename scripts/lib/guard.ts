import fs from 'node:fs';
import path from 'node:path';
import { pad, type Post } from '../../src/types';

const TEXT = /\.(html|js|css|json|xml|txt|svg|map)$/;

function* walk(dir: string): Generator<string> {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) yield* walk(f);
    else yield f;
  }
}

/** 배포 폴더에 공개되지 않은 글의 흔적(폴더, topicId, 정의 문장)이 있으면 목록으로 돌려줍니다. */
export function findLeaks(dist: string, published: Post[], unpublished: Post[]): string[] {
  const leaks = new Set<string>();
  const ok = new Set(published.map((p) => pad(p.no)));
  const postsDir = path.join(dist, 'posts');
  if (fs.existsSync(postsDir))
    for (const d of fs.readdirSync(postsDir)) if (!ok.has(d)) leaks.add(`dist/posts/${d} 는 공개되지 않은 글의 폴더입니다`);
  for (const f of walk(dist)) {
    if (!TEXT.test(f)) continue;
    const text = fs.readFileSync(f, 'utf8');
    for (const p of unpublished)
      for (const needle of [p.topicId, p.definition])
        if (text.includes(needle)) leaks.add(`${path.relative(dist, f)}: ${pad(p.no)}번 글(미공개)의 내용이 들어 있습니다`);
  }
  return [...leaks];
}

export function dirSize(dir: string): number {
  let n = 0;
  for (const f of walk(dir)) n += fs.statSync(f).size;
  return n;
}
