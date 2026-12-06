import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mk } from './helpers';

const has = (cmd: string) => !spawnSync(cmd, ['-version']).error;
let dir: string;
let checkVideo: (typeof import('../scripts/lib/check'))['checkVideo'];

beforeAll(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vid-'));
  fs.mkdirSync(path.join(dir, 'content', 'videos'), { recursive: true });
  process.env.CONTENT_DIR = path.join(dir, 'content');
  ({ checkVideo } = await import('../scripts/lib/check'));
});
afterAll(() => {
  delete process.env.CONTENT_DIR;
});

const check = (name: string) => checkVideo(mk(1, { video: `content/videos/${name}` })).join('\n');
const put = (name: string, data: string | Buffer) => fs.writeFileSync(path.join(dir, 'content', 'videos', name), data);

describe('직접 올린 영상 검사', () => {
  it('video 가 없으면 검사하지 않는다', () => {
    expect(checkVideo(mk(1))).toEqual([]);
  });

  it('파일이 없으면 오류', () => {
    expect(check('none.mp4')).toContain('파일이 없습니다');
  });

  it('20MB 를 넘으면 오류', () => {
    put('big.mp4', Buffer.alloc(21 * 1024 * 1024));
    expect(check('big.mp4')).toContain('용량');
  });

  it.skipIf(!has('ffprobe'))('MP4 가 아닌 파일은 오류', () => {
    put('fake.mp4', 'not a video');
    expect(check('fake.mp4')).toContain('읽을 수 없습니다');
  });

  const make = (name: string, pix: string) =>
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=size=160x90:rate=10:duration=1',
      '-c:v', 'libx264', '-pix_fmt', pix, path.join(dir, 'content', 'videos', name)]);

  it.skipIf(!has('ffmpeg') || !has('ffprobe'))('H.264 yuv420p 는 통과, yuv444p 는 오류', () => {
    make('ok.mp4', 'yuv420p');
    make('wide.mp4', 'yuv444p');
    expect(check('ok.mp4')).toBe('');
    expect(check('wide.mp4')).toContain('yuv420p');
  });
});
