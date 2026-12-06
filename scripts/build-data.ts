import fs from 'node:fs';
import path from 'node:path';
import { ROOT, isPublished, loadPosts } from './lib/posts';

// 화면에 넘기는 데이터에는 공개된 글만 담습니다. 초안은 로컬 개발(--drafts)에서만 넣고, CI에서는 거부합니다.
const drafts = process.argv.includes('--drafts');
if (drafts && process.env.CI) throw new Error('CI에서는 --drafts를 쓸 수 없습니다');

const list = loadPosts().filter((p) => drafts || isPublished(p));
const out = path.join(ROOT, 'src', 'generated', 'posts.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(list));
console.log(`posts.json: ${list.length}개${drafts ? ' (초안 포함, 로컬 전용)' : ''}`);
