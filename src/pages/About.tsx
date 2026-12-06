import { site } from '../data';
import { useTitle } from '../lib/useTitle';

// 작성자 이름·소개·포트폴리오 링크는 site.config.json에서 채웁니다. 비어 있으면 자리만 보여 줍니다.
export default function About() {
  useTitle('소개');
  const { author, portfolioUrl, about } = site;
  return (
    <article className="post">
      <h1>소개</h1>
      <h2>블로그를 만든 이유</h2>
      {about.reason.map((r) => <p key={r}>{r}</p>)}
      <h2>작성자</h2>
      <p>{author.name || '작성자 정보는 준비 중입니다.'}</p>
      {author.intro && <p>{author.intro}</p>}
      <h2>다루는 주제</h2>
      <ul>{about.topics.map((t) => <li key={t}>{t}</li>)}</ul>
      <h2>포트폴리오</h2>
      <p>{portfolioUrl ? <a href={portfolioUrl} rel="noopener">{portfolioUrl}</a> : '포트폴리오 링크는 준비 중입니다.'}</p>
    </article>
  );
}
