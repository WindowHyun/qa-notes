import fs from 'node:fs';
import path from 'node:path';
import { pad, type Post } from '../src/types';
import { dirSize, findLeaks } from './lib/guard';
import { DIST, GENERATED, ROOT, isPublished, loadPosts, today } from './lib/posts';
import { aboutBody, esc, headTags, homeBody, postBody, seriesBody, type Cfg, type Meta } from './lib/render';

const SITE = process.env.SITE_URL ?? 'http://localhost:4173';
if (process.env.CI && !process.env.SITE_URL) throw new Error('CI에서는 SITE_URL이 필요합니다');
const siteUrl = SITE.replace(/\/+$/, '');
const base = new URL(SITE).pathname.replace(/\/?$/, '/');
const cfg: Cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.config.json'), 'utf8'));

const all = loadPosts();
const d = today();
const published = all.filter((p) => isPublished(p, d)).sort((a, b) => b.no - a.no);
const unpublished = all.filter((p) => !isPublished(p, d));

const tpl = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const page = (m: Meta, body: string) =>
  tpl
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(m.title)}</title>`)
    .replace('</head>', () => `${headTags(m, cfg, siteUrl)}\n</head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
const write = (rel: string, content: string) => {
  const f = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, content);
};
const url = (route: string) => `${siteUrl}/${route}`;

// 화면별 정적 HTML (새로고침해도 404가 나지 않도록 폴더마다 index.html)
write('index.html', page({ title: cfg.siteName, description: cfg.siteDescription, url: url(''), type: 'website' }, homeBody(cfg, published, base)));
write('about/index.html', page({ title: `소개 | ${cfg.siteName}`, description: cfg.about.reason[0], url: url('about/'), type: 'website' }, aboutBody(cfg)));
write('404.html', page({ title: `페이지를 찾을 수 없습니다 | ${cfg.siteName}`, description: '요청한 페이지가 없습니다.', url: url(''), type: 'website', noindex: true }, `<main><h1>페이지를 찾을 수 없습니다</h1><p><a href="${base}">첫 화면으로</a></p></main>`));

const series = new Map<string, { name: string; posts: Post[] }>();
for (const p of published) {
  const s = series.get(p.series.id) ?? { name: p.series.name, posts: [] };
  s.posts.unshift(p); // published는 최신순이므로 번호순으로 뒤집어 담는다
  series.set(p.series.id, s);
}
for (const [id, s] of series)
  write(`series/${id}/index.html`, page({ title: `${s.name} | ${cfg.siteName}`, description: `${s.name} 시리즈 글 모음`, url: url(`series/${id}/`), type: 'website' }, seriesBody(s.name, s.posts, base)));

const FILES = ['card1.png', 'card2.png', 'thumb.jpg', 'og.jpg', 'video.mp4'];
for (const p of published) {
  const n = pad(p.no);
  for (const f of FILES) {
    const src = path.join(GENERATED, 'posts', n, f);
    if (!fs.existsSync(src)) throw new Error(`${n}번 글의 ${f}가 없습니다. npm run generate를 먼저 실행하세요`);
    fs.mkdirSync(path.join(DIST, 'posts', n), { recursive: true });
    fs.copyFileSync(src, path.join(DIST, 'posts', n, f));
  }
  write(
    `posts/${n}/index.html`,
    page(
      { title: `${p.title} | ${cfg.siteName}`, description: p.definition, url: url(`posts/${n}/`), image: url(`posts/${n}/og.jpg`), type: 'article', publishedTime: p.publishDate },
      postBody(p, base),
    ),
  );
}

// sitemap, RSS, robots (공개 글만)
const latest = published[0]?.publishDate;
const urls = [
  { loc: url(''), lastmod: latest },
  { loc: url('about/') },
  ...[...series].map(([id, s]) => ({ loc: url(`series/${id}/`), lastmod: s.posts.at(-1)!.publishDate })),
  ...published.map((p) => ({ loc: url(`posts/${pad(p.no)}/`), lastmod: p.publishDate })),
];
write(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `<url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`)
    .join('\n')}\n</urlset>\n`,
);
const rfc822 = (date: string) => new Date(`${date}T00:00:00+09:00`).toUTCString();
write(
  'rss.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>\n<title>${esc(cfg.siteName)}</title>\n<link>${esc(url(''))}</link>\n<description>${esc(cfg.siteDescription)}</description>\n<language>ko</language>\n<atom:link href="${esc(url('rss.xml'))}" rel="self" type="application/rss+xml"/>\n${latest ? `<lastBuildDate>${rfc822(latest)}</lastBuildDate>\n` : ''}${published
    .map((p) => `<item><title>${esc(p.title)}</title><link>${esc(url(`posts/${pad(p.no)}/`))}</link><guid isPermaLink="true">${esc(url(`posts/${pad(p.no)}/`))}</guid><pubDate>${rfc822(p.publishDate)}</pubDate><description>${esc(p.definition)}</description></item>`)
    .join('\n')}\n</channel></rss>\n`,
);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${url('sitemap.xml')}\n`);

// 마지막 안전장치: 공개 전 글의 흔적이 있으면 배포하지 않는다.
const leaks = findLeaks(DIST, published, unpublished);
if (leaks.length) {
  console.error('공개 전 글이 배포물에 섞였습니다:\n' + leaks.map((l) => `  - ${l}`).join('\n'));
  process.exit(1);
}

const mb = dirSize(DIST) / 1048576;
console.log(`배포물 ${mb.toFixed(1)}MB (Pages 한도 1GB), 공개 글 ${published.length}개, 제외 ${unpublished.length}개`);
if (mb > 950) throw new Error('배포물이 950MB를 넘었습니다. Pages 한도 1GB에 가깝습니다');
if (mb > 800) console.log(`::warning::배포물이 ${mb.toFixed(0)}MB입니다. Pages 한도(1GB)에 가까워지고 있습니다`);
