import { useParams } from 'react-router-dom';
import PostCard from '../components/PostCard';
import { posts } from '../data';
import { groupSeries } from '../lib/series';
import { useTitle } from '../lib/useTitle';
import NotFound from './NotFound';

export default function SeriesPage() {
  const { id } = useParams();
  const s = groupSeries(posts).find((x) => x.id === id);
  useTitle(s?.name ?? '페이지를 찾을 수 없습니다');
  if (!s) return <NotFound />;
  return (
    <div className="narrow">
      <h1>{s.name}</h1>
      <p className="count" style={{ marginTop: 8 }}>{s.posts.length}개의 글 · 번호순</p>
      <ul className="grid">{s.posts.map((p) => <PostCard key={p.no} p={p} />)}</ul>
    </div>
  );
}
