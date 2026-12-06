import { isPublished, loadPosts, today } from './lib/posts';

// 검토를 마쳤지만(draft: false) 아직 공개일이 오지 않은 글의 수
const d = today();
console.log(loadPosts().filter((p) => !p.draft && !isPublished(p, d)).length);
