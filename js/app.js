// 🏙️ 리얼 라이프 3D 마을 — 앱 라우터 (#/ , #/play, #/play?mode=2d, #/bag, #/admin)
import { mountHome } from './screens/home.js?v=20261221-muse1';
import { mountPlay } from './screens/play.js?v=20261221-muse1';
import { mountBag } from './screens/bag.js?v=20261221-muse1';
import { mountAdmin } from './screens/admin.js?v=20261221-muse1';
import { closeModal } from './core/ui.js?v=20261221-muse1';
import { initPwa } from './core/pwa.js?v=20261221-muse1';
import { getLang, setLang, LANGS, t, onLangChange } from './core/i18n.js?v=20261221-muse1';
import * as store from './core/store.js?v=20261221-muse1';
import { MISSIONS, auditMissionOrder, pickMission, TOTAL_MISSIONS } from './data/town.js?v=20261221-muse1';
import { parseCommand } from './data/commands.js?v=20261221-muse1';

const root = document.getElementById('app');
let cleanup = null;
let current = { name: 'home' };

function parseHash() {
  const raw = (location.hash || '#/').replace(/^#/, '');
  const [pathPart, queryStr] = raw.split('?');
  const path = pathPart || '/';
  const query = {};
  new URLSearchParams(queryStr || '').forEach((v, k) => { query[k] = v; });
  if (path === '/' || path === '') return { name: 'home', query };
  if (path.match(/^\/play\/?$/)) return { name: 'play', query };
  if (path.match(/^\/bag\/?$/)) return { name: 'bag', query };
  if (path.match(/^\/admin\/?$/)) return { name: 'admin', query };
  return { name: 'home', query };
}

function syncHeaderHeight() {
  const h = document.querySelector('.topbar');
  if (!h) return;
  document.documentElement.style.setProperty('--header-h', Math.round(h.getBoundingClientRect().height) + 'px');
}
window.addEventListener('resize', () => { clearTimeout(window.__hdrT); window.__hdrT = setTimeout(syncHeaderHeight, 100); });

function render() {
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  try { closeModal(); } catch (_) {}
  document.title = t('meta.title');
  document.body.classList.remove('play-mode');
  const route = parseHash();
  current = route;
  const rerender = () => render();
  try {
    if (route.name === 'play') {
      document.body.classList.add('play-mode');
      cleanup = mountPlay(root, { query: route.query, rerender });
    } else if (route.name === 'bag') cleanup = mountBag(root, { rerender });
    else if (route.name === 'admin') cleanup = mountAdmin(root, { rerender });
    else cleanup = mountHome(root, { rerender });
  } catch (e) {
    console.error(e);
    root.innerHTML = `<div class="fatal-err"><h2>화면을 여는 중 문제가 생겼어요</h2><p>${String((e && e.message) || e)}</p><a class="btn btn-hero" href="#/">🏠 홈으로 돌아가기</a></div>`;
  }
  document.documentElement.dataset.route = route.name;
  setTimeout(syncHeaderHeight, 30);
  if (route.name !== 'play') window.scrollTo(0, 0);
}

window.addEventListener('hashchange', render);
onLangChange(() => { document.title = t('meta.title'); });

window.__rl = {
  store, route: () => current.name, goto(hash) { location.hash = hash; }, getLang, setLang, langs: LANGS, render,
  MISSIONS, TOTAL_MISSIONS, pickMission, auditMissionOrder, parseCommand,
};

initPwa();
render();
const boot = document.getElementById('boot-loading');
if (boot) { boot.classList.add('done'); setTimeout(() => boot.remove(), 400); }
