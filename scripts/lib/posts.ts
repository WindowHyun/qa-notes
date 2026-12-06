import fs from 'node:fs';
import path from 'node:path';
import type { Post } from '../../src/types';

export const ROOT = path.resolve(import.meta.dirname, '..', '..');
// 테스트나 로컬 점검에서 다른 콘텐츠 폴더(이름은 content)를 쓰려면 CONTENT_DIR로 지정합니다.
export const CONTENT = path.resolve(ROOT, process.env.CONTENT_DIR ?? 'content');
export const GENERATED = path.join(ROOT, 'generated');
export const DIST = path.join(ROOT, 'dist');

/** 한국 시간(UTC+9, 서머타임 없음) 기준 날짜 YYYY-MM-DD */
export const kstDate = (now = new Date()) => new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
export const today = () => process.env.BUILD_DATE ?? kstDate();

export const isPublished = (p: Pick<Post, 'draft' | 'publishDate'>, date = today()) =>
  !p.draft && p.publishDate <= date;

export type RawPost = { file: string; data?: unknown; error?: string };

// 윈도우 편집기가 붙이는 BOM(맨 앞 보이지 않는 글자)이 있어도 읽히게 합니다.
const parse = (file: string) => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));

export function readRawPosts(dir = path.join(CONTENT, 'posts')): RawPost[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((file) => {
      try {
        return { file, data: parse(path.join(dir, file)) };
      } catch (e) {
        return { file, error: (e as Error).message };
      }
    });
}

export function readJson<T>(file: string, fallback: T): T {
  return fs.existsSync(file) ? (parse(file) as T) : fallback;
}

/** 검증을 통과했다고 가정하고 글을 번호순으로 읽습니다. (항상 validate 뒤에 호출) */
export const loadPosts = (): Post[] =>
  readRawPosts()
    .map((r) => r.data as Post)
    .filter(Boolean)
    .sort((a, b) => a.no - b.no);
