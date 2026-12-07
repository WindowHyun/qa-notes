import type { MouseEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { media, posts, postPath } from '../data';
import { seriesNav } from '../lib/series';
import { useTitle } from '../lib/useTitle';
import { pad } from '../types';
import NotFound from './NotFound';

/** 설명 문장들을 읽기 좋게 2~3문단으로 묶습니다. (문장은 그대로, 순서도 그대로) */
function paragraphs(sentences: string[]): string[] {
  const size = Math.ceil(sentences.length / (sentences.length > 5 ? 3 : 2));
  const out: string[] = [];
  for (let i = 0; i < sentences.length; i += size) out.push(sentences.slice(i, i + size).join(' '));
  return out;
}

const toc = [
  ['s-explain', '설명'],
  ['s-example', '가상 예시'],
  ['s-roles', '기획자·개발자 시점'],
  ['s-check', '함께 확인할 점'],
] as const;

function jump(e: MouseEvent, id: string) {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function PostPage() {
  const { no } = useParams();
  const p = posts.find((x) => pad(x.no) === no);
  useTitle(p?.title ?? '페이지를 찾을 수 없습니다');
  if (!p) return <NotFound />;
  const { prev, next } = seriesNav(posts, p);

  const video = (
    <video className="video" controls muted playsInline preload="none" poster={media(p.no, 'card1.png')} aria-label={`${p.title} 요약 영상`}>
      <source src={media(p.no, 'video.mp4')} type="video/mp4" />
    </video>
  );

  return (
    <div className="post-layout">
    <article className="post">
      <p className="meta">
        <Link to={`/series/${p.series.id}/`}>{p.series.name}</Link> · {p.publishDate}
        {p.draft && <span className="badge">초안</span>}
      </p>
      <h1>{p.title}</h1>
      <p className="lead">{p.definition}</p>
      <p className="usage">활용처: {p.usage}</p>

      <details className="mobile-video">
        <summary>영상 보기</summary>
        {video}
      </details>

      <h2 id="s-explain">설명</h2>
      {paragraphs(p.explanation).map((t) => <p key={t}>{t}</p>)}

      <h2 id="s-example">가상 예시</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">{p.exampleHeaders[0]}</th><th scope="col">{p.exampleHeaders[1]}</th></tr></thead>
          <tbody>{p.examples.map((e, i) => <tr key={i}><td>{e.condition}</td><td>{e.result}</td></tr>)}</tbody>
        </table>
      </div>

      <h2 id="s-roles">기획자 시점의 QA 역할</h2>
      <ul>{p.plannerRoles.map((r) => <li key={r}>{r}</li>)}</ul>

      <h2>개발자 시점의 QA 역할</h2>
      <ul>{p.developerRoles.map((r) => <li key={r}>{r}</li>)}</ul>

      <h2 id="s-check">함께 확인할 점</h2>
      <ul>{p.checkPoints.map((c) => <li key={c}>{c}</li>)}</ul>

      <p className="tags">
        {p.hashtags.map((h) => <Link key={h} to={`/?q=${encodeURIComponent('#' + h)}`}>#{h}</Link>)}
      </p>

      <h2>카드</h2>
      <div className="cards">
        <img src={media(p.no, 'card1.png')} width={1080} height={1350} alt={`${p.title} 카드 1: 개념 설명과 예시`} loading="lazy" />
        <img src={media(p.no, 'card2.png')} width={1080} height={1350} alt={`${p.title} 카드 2: 기획자와 개발자 시점`} loading="lazy" />
      </div>

      <nav className="pager" aria-label="같은 시리즈의 이전·다음 글">
        {prev ? <Link to={postPath(prev.no)} rel="prev">← {prev.title}</Link> : <span />}
        {next ? <Link to={postPath(next.no)} rel="next">{next.title} →</Link> : <span />}
      </nav>
    </article>
    <aside className="side" aria-label="영상과 목차">
      <p className="label">영상</p>
      {video}
      <nav className="toc" aria-label="이 글의 목차">
        <p className="label">이 글의 목차</p>
        {toc.map(([id, t]) => <a key={id} href={`#${id}`} onClick={(e) => jump(e, id)}>{t}</a>)}
      </nav>
    </aside>
    </div>
  );
}
