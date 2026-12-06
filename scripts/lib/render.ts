import { pad, type Post } from '../../src/types';

export type Cfg = {
  siteName: string;
  siteDescription: string;
  author: { name: string; intro: string };
  portfolioUrl: string;
  googleSiteVerification: string;
  naverSiteVerification: string;
  about: { reason: string[]; topics: string[] };
};

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

export type Meta = {
  title: string;
  description: string;
  url: string;
  image?: string;
  type: 'website' | 'article';
  noindex?: boolean;
  publishedTime?: string;
};

export function headTags(m: Meta, cfg: Cfg, siteUrl: string): string {
  const t = (s: string) => esc(s);
  const lines = [
    `<meta name="description" content="${t(m.description)}">`,
    `<link rel="canonical" href="${t(m.url)}">`,
    `<meta property="og:site_name" content="${t(cfg.siteName)}">`,
    `<meta property="og:locale" content="ko_KR">`,
    `<meta property="og:type" content="${m.type}">`,
    `<meta property="og:title" content="${t(m.title)}">`,
    `<meta property="og:description" content="${t(m.description)}">`,
    `<meta property="og:url" content="${t(m.url)}">`,
    `<meta name="twitter:card" content="${m.image ? 'summary_large_image' : 'summary'}">`,
    `<meta name="twitter:title" content="${t(m.title)}">`,
    `<meta name="twitter:description" content="${t(m.description)}">`,
    `<link rel="alternate" type="application/rss+xml" title="${t(cfg.siteName)}" href="${t(siteUrl)}/rss.xml">`,
  ];
  if (m.image)
    lines.push(
      `<meta property="og:image" content="${t(m.image)}">`,
      `<meta property="og:image:width" content="1200">`,
      `<meta property="og:image:height" content="630">`,
      `<meta name="twitter:image" content="${t(m.image)}">`,
    );
  if (m.publishedTime) lines.push(`<meta property="article:published_time" content="${t(m.publishedTime)}">`);
  if (m.noindex) lines.push(`<meta name="robots" content="noindex">`);
  if (cfg.googleSiteVerification)
    lines.push(`<meta name="google-site-verification" content="${t(cfg.googleSiteVerification)}">`);
  if (cfg.naverSiteVerification)
    lines.push(`<meta name="naver-site-verification" content="${t(cfg.naverSiteVerification)}">`);
  return lines.join('\n');
}

const list = (items: string[]) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;

/** 크롤러와 자바스크립트가 꺼진 환경을 위한 글 본문. 화면이 뜨면 React가 이 내용을 대체합니다. */
export function postBody(p: Post, base: string): string {
  const m = (f: string) => `${base}posts/${pad(p.no)}/${f}`;
  return `<main><article>
<p>${esc(p.category)} · ${p.publishDate} · <a href="${base}series/${p.series.id}/">${esc(p.series.name)}</a></p>
<h1>${esc(p.title)}</h1>
<p>${esc(p.definition)}</p>
<h2>활용처</h2><p>${esc(p.usage)}</p>
<h2>가상 예시</h2>
<table><thead><tr><th>${esc(p.exampleHeaders[0])}</th><th>${esc(p.exampleHeaders[1])}</th></tr></thead><tbody>${p.examples
    .map((e) => `<tr><td>${esc(e.condition)}</td><td>${esc(e.result)}</td></tr>`)
    .join('')}</tbody></table>
<h2>함께 확인할 점</h2>${list(p.checkPoints)}
<h2>기획자 시점의 QA 역할</h2>${list(p.plannerRoles)}
<h2>개발자 시점의 QA 역할</h2>${list(p.developerRoles)}
<h2>설명</h2><p>${esc(p.explanation.join(' '))}</p>
<p>${p.hashtags.map((h) => `#${esc(h)}`).join(' ')}</p>
<img src="${m('card1.png')}" alt="${esc(p.title)} 카드 1: 개념 설명과 예시" width="1080" height="1350">
<img src="${m('card2.png')}" alt="${esc(p.title)} 카드 2: 기획자와 개발자 시점" width="1080" height="1350">
<video controls muted playsinline preload="metadata" poster="${m('card1.png')}"><source src="${m('video.mp4')}" type="video/mp4"></video>
</article></main>`;
}

export const homeBody = (cfg: Cfg, posts: Post[], base: string) =>
  `<main><h1>${esc(cfg.siteName)}</h1><p>${esc(cfg.siteDescription)}</p><ul>${posts
    .map((p) => `<li><a href="${base}posts/${pad(p.no)}/">${esc(p.title)}</a></li>`)
    .join('')}</ul></main>`;

export const seriesBody = (name: string, posts: Post[], base: string) =>
  `<main><h1>${esc(name)}</h1><ul>${posts
    .map((p) => `<li><a href="${base}posts/${pad(p.no)}/">${esc(p.title)}</a></li>`)
    .join('')}</ul></main>`;

export const aboutBody = (cfg: Cfg) =>
  `<main><h1>소개</h1>${cfg.about.reason.map((r) => `<p>${esc(r)}</p>`).join('')}<h2>다루는 주제</h2>${list(cfg.about.topics)}</main>`;
