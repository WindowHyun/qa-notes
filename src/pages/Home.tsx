import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PostCard from '../components/PostCard';
import { categories, postPath, posts, site } from '../data';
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

  const top = posts[0];
  const showTop = !q && !category && top;
  const list = showTop ? result.filter((p) => p.no !== top.no) : result;

  return (
    <div className="layout">
      <h1 className="sr">{site.siteName}</h1>
      <div className="primary">
        {showTop && (
          <section className="featured" aria-labelledby="top-h">
            <p className="eyebrow">최신 글 · {top.publishDate}</p>
            <h2 id="top-h"><Link to={postPath(top.no)}>{top.title}</Link></h2>
            <p className="lead">{top.definition}</p>
            <Link className="more" to={postPath(top.no)}>읽기 →</Link>
          </section>
        )}

        <div className="m-only rail-block">
          <form role="search" className="search" onSubmit={(e) => e.preventDefault()}>
            <label htmlFor="q-m" className="sr">제목, 본문, 태그 검색</label>
            <input id="q-m" type="search" placeholder="제목, 본문, #태그 검색" value={q} onChange={(e) => set('q', e.target.value)} />
          </form>
          {categories.length > 0 && (
            <>
              <label htmlFor="cat" className="sr">분류</label>
              <select id="cat" className="filter-select" value={category} onChange={(e) => set('category', e.target.value)}>
                {['', ...categories].map((c) => <option key={c || 'all'} value={c}>{c || '전체'}</option>)}
              </select>
            </>
          )}
        </div>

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
            <p className={`label ${showTop ? 'list-head' : ''}`} role="status">
              {showTop ? '지난 글' : `${result.length}개의 글`}
            </p>
            <ul className="grid">{list.map((p) => <PostCard key={p.no} p={p} />)}</ul>
          </>
        )}
      </div>

      <aside className="rail" aria-label="찾아보기">
        <div className="d-only rail-block">
          <form role="search" className="search" onSubmit={(e) => e.preventDefault()}>
            <label htmlFor="q" className="sr">제목, 본문, 태그 검색</label>
            <input id="q" type="search" placeholder="제목, 본문, #태그 검색" value={q} onChange={(e) => set('q', e.target.value)} />
          </form>
        </div>

        {categories.length > 0 && (
          <div className="d-only rail-block">
            <p className="label">분류</p>
            <ul className="cat-list" role="group" aria-label="분류 필터">
              {['', ...categories].map((c) => (
                <li key={c || 'all'}>
                  <button type="button" aria-pressed={category === c} onClick={() => set('category', c)}>
                    <span>{c || '전체'}</span>
                    <span className="n">{c ? posts.filter((p) => p.category === c).length : posts.length}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {series.length > 0 && (
          <div className="rail-block">
            <p className="label">시리즈</p>
            <ul className="series-links">
              {series.map((s) => (
                <li key={s.id}><Link to={`/series/${s.id}/`}><span>{s.name}</span><span className="meta">{s.posts.length}개</span></Link></li>
              ))}
            </ul>
          </div>
        )}

        <p className="note">{site.siteDescription}</p>
      </aside>
    </div>
  );
}
