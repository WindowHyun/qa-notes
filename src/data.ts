import raw from './generated/posts.json';
import config from '../site.config.json';
import { pad, type Post } from './types';

export const site = config;
/** 최신 글이 앞에 옵니다. 공개된 글만 들어 있습니다. (로컬 개발에서는 초안 포함) */
export const posts: Post[] = (raw as Post[]).slice().sort((a, b) => b.no - a.no);
export const categories = [...new Set(posts.map((p) => p.category))];

export const media = (no: number, file: string) => `${import.meta.env.BASE_URL}posts/${pad(no)}/${file}`;
export const postPath = (no: number) => `/posts/${pad(no)}/`;
