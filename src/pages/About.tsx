import { site } from '../data';
import { useTitle } from '../lib/useTitle';

// 작성자 이름·소개·포트폴리오 링크는 site.config.json에서 채웁니다. 비어 있으면 그 구역은 보이지 않습니다.
export default function About() {
  useTitle('소개');
  const { author, portfolioUrl, about } = site;
  return (
    <article className="post" style={{ margin: 0 }}>
      <h1>소개</h1>
      <h2>블로그를 만든 이유</h2>
      {about.reason.map((r) => <p key={r}>{r}</p>)}
      {(author.name || author.intro) && (
        <>
          <h2>작성자</h2>
          {author.name && <p>{author.name}</p>}
          {author.intro && <p>{author.intro}</p>}
        </>
      )}
      <h2>다루는 주제</h2>
      <ul>{about.topics.map((t) => <li key={t}>{t}</li>)}</ul>
      {portfolioUrl && (
        <>
          <h2>포트폴리오</h2>
          <p><a href={portfolioUrl} rel="noopener">{portfolioUrl}</a></p>
        </>
      )}
    </article>
  );
}
