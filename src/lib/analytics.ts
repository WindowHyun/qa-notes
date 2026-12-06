import { site } from '../data';

declare global {
  interface Window {
    goatcounter?: { no_onload?: boolean; count?: (v: { path: string }) => void };
  }
}

const LOCAL = ['localhost', '127.0.0.1', '[::1]', '::1'];
const enabled = () => !!site.goatcounterCode && !import.meta.env.DEV && !LOCAL.includes(location.hostname);

let started = false;
let ready = false;
const queue: string[] = [];
const send = (path: string) => window.goatcounter?.count?.({ path });

/** 화면 이동마다 호출합니다. count.js가 내려받아지기 전의 호출은 줄 세워 두었다가 로드 뒤에 보냅니다. */
export function track(path: string) {
  if (!enabled()) return;
  if (!started) {
    started = true;
    window.goatcounter = { no_onload: true };
    const s = document.createElement('script');
    s.async = true;
    s.dataset.goatcounter = `https://${site.goatcounterCode}.goatcounter.com/count`;
    s.dataset.goatcounterSettings = '{"no_onload":true}';
    s.src = 'https://gc.zgo.at/count.js';
    s.onload = () => {
      ready = true;
      queue.splice(0).forEach(send);
    };
    document.head.append(s);
  }
  if (ready) send(path);
  else queue.push(path);
}
