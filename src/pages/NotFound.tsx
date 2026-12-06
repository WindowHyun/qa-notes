import { Link } from 'react-router-dom';
import { useTitle } from '../lib/useTitle';

export default function NotFound() {
  useTitle('페이지를 찾을 수 없습니다');
  return (
    <div className="empty">
      <h1>페이지를 찾을 수 없습니다</h1>
      <p>주소가 바뀌었거나 아직 공개되지 않은 글일 수 있습니다.</p>
      <p><Link to="/">첫 화면으로</Link></p>
    </div>
  );
}
