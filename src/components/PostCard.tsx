import { Link } from 'react-router-dom';
import { media, postPath } from '../data';
import type { Post } from '../types';

export default function PostCard({ p }: { p: Post }) {
  return (
    <li className="card">
      <Link to={postPath(p.no)}>
        <img src={media(p.no, 'thumb.jpg')} width={540} height={675} alt="" loading="lazy" />
        <div className="card-body">
          <p className="meta">
            {p.category} · {p.publishDate}
            {p.draft && <span className="badge">초안</span>}
          </p>
          <h3>{p.title}</h3>
          <p className="desc">{p.definition}</p>
        </div>
      </Link>
    </li>
  );
}
