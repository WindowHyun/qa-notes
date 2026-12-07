import { Link } from 'react-router-dom';
import { postPath } from '../data';
import { pad, type Post } from '../types';

export default function PostCard({ p }: { p: Post }) {
  return (
    <li className="card">
      <Link to={postPath(p.no)}>
        <span className="no">{pad(p.no).slice(-2)}</span>
        <div className="card-body">
          <h3>
            {p.title}
            {p.draft && <span className="badge">초안</span>}
          </h3>
          <p className="desc">{p.definition}</p>
          <p className="info">{p.category} · {p.publishDate}</p>
        </div>
      </Link>
    </li>
  );
}
