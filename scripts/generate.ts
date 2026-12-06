import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pad } from '../src/types';
import { CONTENT, GENERATED, ROOT, isPublished, loadPosts } from './lib/posts';

// 카드 2장·썸네일·OG 이미지는 모든 글에 대해 만들어 글자 넘침을 미리 검사합니다.
// 영상은 기본적으로 공개 대상 글만 만들고, --videos=all 이면 초안도 만듭니다(로컬 검토용).
const all = process.argv.includes('--videos=all');
const outDir = path.join(GENERATED, 'posts');
fs.mkdirSync(outDir, { recursive: true });

const jobs = loadPosts().map((post) => {
  const wanted = all || isPublished(post);
  if (post.video && wanted) {
    const dir = path.join(outDir, pad(post.no));
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(path.join(CONTENT, 'videos', path.basename(post.video)), path.join(dir, 'video.mp4'));
  }
  return { post, withVideo: wanted && !post.video };
});

const jobsFile = path.join(GENERATED, 'jobs.json');
fs.writeFileSync(jobsFile, JSON.stringify(jobs));
const r = spawnSync(process.env.PYTHON ?? 'python', [path.join(ROOT, 'scripts', 'make_assets.py'), jobsFile, outDir], {
  stdio: 'inherit',
});
if (r.status !== 0) {
  console.error('카드·영상 생성에 실패했습니다.');
  process.exit(1);
}
