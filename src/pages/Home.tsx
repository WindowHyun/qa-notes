import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PostCard from '../components/PostCard';
import { categories, posts, site } from '../data';
import { filterPosts } from '../lib/search';
import { groupSeries } from '../lib/series';
import { useTitle } from '../lib/useTitle';

export default function Home() {
  useTitle();
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') ?? '';
  const category = sp.get('category') ?? '';
  const result = useMemo(() => filterPosts(posts, { q, category }), [q, category]);
  const series = useMemo(() => groupSeries(posts), []);

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(sp);
    if (value) next.set(key, value);
    else next.delete(key);
    setSp(next, { replace: true });
  };

  return (
    <>
      <h1 className="sr">{site.siteName}</h1>
      <p className="intro">{site.siteDescription}</p>

      <form role="search" className="search" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor="q" className="sr">제목, 본문, 태그 검색</label>
        <input id="q" type="search" placeholder="제목, 본문, #태그 검색" value={q} onChange={(e) => set('q', e.target.value)} />
      </form>

      {categories.length > 0 && (
        <div className="filter">
          <div className="filter-links" role="group" aria-label="분류 필터">
            {['', ...categories].map((c) => (
              <button key={c || 'all'} type="button" aria-pressed={category === c} onClick={() => set('category', c)}>
                {c || '전체'}
              </button>
            ))}
          </div>
          <label htmlFor="cat" className="sr">분류</label>
          <select id="cat" className="filter-select" value={category} onChange={(e) => set('category', e.target.value)}>
            {['', ...categories].map((c) => <option key={c || 'all'} value={c}>{c || '전체'}</option>)}
          </select>
        </div>
      )}

      {posts.length === 0 ? (
        <p className="empty">아직 공개된 글이 없습니다. 곧 첫 글이 올라옵니다.</p>
      ) : result.length === 0 ? (
        <div className="empty" role="status">
          <p><strong>검색 결과가 없습니다.</strong></p>
          <p>다른 단어로 찾거나 분류 필터를 바꿔 보세요.</p>
          <button type="button" onClick={() => setSp({}, { replace: true })}>모든 글 보기</button>
        </div>
      ) : (
        <>
          <p className="count" role="status">{result.length}개의 글</p>
          <ul className="grid">{result.map((p) => <PostCard key={p.no} p={p} />)}</ul>
        </>
      )}

      {series.length > 0 && (
        <section aria-labelledby="series-h">
          <h2 id="series-h">시리즈별 모아보기</h2>
          <ul className="series-list">
            {series.map((s) => (
              <li key={s.id}><Link to={`/series/${s.id}/`}>{s.name}</Link> <span className="meta">{s.posts.length}개</span></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
