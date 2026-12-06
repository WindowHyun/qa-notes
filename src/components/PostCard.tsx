import { Link } from 'react-router-dom';
import { postPath } from '../data';
import type { Post } from '../types';

export default function PostCard({ p }: { p: Post }) {
  return (
    <li className="card">
      <Link to={postPath(p.no)}>
        <span className="date">{p.publishDate}</span>
        <div className="card-body">
          <h3>
            {p.title}
            {p.draft && <span className="badge">초안</span>}
          </h3>
          <p className="desc">{p.category} · {p.definition}</p>
        </div>
      </Link>
    </li>
  );
}
