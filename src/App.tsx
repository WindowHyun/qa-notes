import { useEffect } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { site } from './data';
import { track } from './lib/analytics';
import About from './pages/About';
import Home from './pages/Home';
import NotFound from './pages/NotFound';
import PostPage from './pages/PostPage';
import SeriesPage from './pages/SeriesPage';

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    // 검색어(?q=)는 보내지 않고 경로만 집계합니다.
    track(import.meta.env.BASE_URL.replace(/\/$/, '') + pathname);
  }, [pathname]);

  return (
    <>
      <a className="skip" href="#main">본문으로 건너뛰기</a>
      <header className="site">
        <div className="wrap bar">
          <Link to="/" className="brand">{site.siteName}</Link>
          <nav className="menu" aria-label="주 메뉴">
            <NavLink to="/" end>글</NavLink>
            <NavLink to="/about/">소개</NavLink>
          </nav>
        </div>
      </header>
      <main id="main" className="wrap">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/posts/:no" element={<PostPage />} />
          <Route path="/series/:id" element={<SeriesPage />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <footer className="site">
        <div className="wrap">
          <p>{site.siteName} · 모든 예시는 가상의 상황입니다.</p>
          <p><a href={`${import.meta.env.BASE_URL}rss.xml`}>RSS</a></p>
        </div>
      </footer>
    </>
  );
}
