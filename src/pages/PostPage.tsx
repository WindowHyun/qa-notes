import { Link, useParams } from 'react-router-dom';
import { media, posts, postPath } from '../data';
import { seriesNav } from '../lib/series';
import { useTitle } from '../lib/useTitle';
import { pad } from '../types';
import NotFound from './NotFound';

export default function PostPage() {
  const { no } = useParams();
  const p = posts.find((x) => pad(x.no) === no);
  useTitle(p?.title ?? '페이지를 찾을 수 없습니다');
  if (!p) return <NotFound />;
  const { prev, next } = seriesNav(posts, p);

  return (
    <article className="post">
      <p className="meta">
        {p.category} · {p.publishDate} · <Link to={`/series/${p.series.id}/`}>{p.series.name}</Link>
        {p.draft && <span className="badge">초안</span>}
      </p>
      <h1>{p.title}</h1>
      <p className="lead">{p.definition}</p>

      <h2>활용처</h2>
      <p>{p.usage}</p>

      <h2>가상 예시</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">{p.exampleHeaders[0]}</th><th scope="col">{p.exampleHeaders[1]}</th></tr></thead>
          <tbody>{p.examples.map((e, i) => <tr key={i}><td>{e.condition}</td><td>{e.result}</td></tr>)}</tbody>
        </table>
      </div>

      <h2>함께 확인할 점</h2>
      <ul>{p.checkPoints.map((c) => <li key={c}>{c}</li>)}</ul>

      <div className="roles">
        <section>
          <h2>기획자 시점의 QA 역할</h2>
          <ul>{p.plannerRoles.map((r) => <li key={r}>{r}</li>)}</ul>
        </section>
        <section>
          <h2>개발자 시점의 QA 역할</h2>
          <ul>{p.developerRoles.map((r) => <li key={r}>{r}</li>)}</ul>
        </section>
      </div>

      <h2>설명</h2>
      <p>{p.explanation.join(' ')}</p>
      <p className="tags">
        {p.hashtags.map((h) => <Link key={h} to={`/?q=${encodeURIComponent('#' + h)}`}>#{h}</Link>)}
      </p>

      <h2>카드로 보기</h2>
      <div className="cards">
        <img src={media(p.no, 'card1.png')} width={1080} height={1350} alt={`${p.title} 카드 1: 개념 설명과 예시`} loading="lazy" />
        <img src={media(p.no, 'card2.png')} width={1080} height={1350} alt={`${p.title} 카드 2: 기획자와 개발자 시점`} loading="lazy" />
      </div>

      <h2>영상으로 보기</h2>
      <video className="video" controls muted playsInline preload="metadata" poster={media(p.no, 'card1.png')} aria-label={`${p.title} 요약 영상`}>
        <source src={media(p.no, 'video.mp4')} type="video/mp4" />
      </video>

      <nav className="pager" aria-label="같은 시리즈의 이전·다음 글">
        {prev ? <Link to={postPath(prev.no)} rel="prev">← {prev.title}</Link> : <span />}
        {next ? <Link to={postPath(next.no)} rel="next">{next.title} →</Link> : <span />}
      </nav>
    </article>
  );
}
