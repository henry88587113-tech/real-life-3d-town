// 🏙️ 리얼 라이프 3D 마을 — 🎒 내 영수증 도감 (모은 영수증·영화표·버스표·진료확인서 + 한/영 문장 🔊 다시 듣기)
import { t, esc } from '../core/i18n.js?v=20261221-muse1';
import { header, bindHeader, footer, uiPlace } from './common.js?v=20261221-muse1';
import * as sfx from '../core/sfx.js?v=20261221-muse1';
import { speak, stopSpeak } from '../core/tts.js?v=20261221-muse1';
import * as store from '../core/store.js?v=20261221-muse1';
import { PLACES, PLACE_MAP, MISSION_MAP } from '../data/town.js?v=20261221-muse1';
import { fmtDate as fmtTs } from '../core/ui.js?v=20261221-muse1';

function won(n) { return '₩' + Number(n || 0).toLocaleString('ko-KR'); }

function receiptCard(r) {
  const p = PLACE_MAP[r.placeId] || { emoji: '🧾', ko: { name: '' }, accent: '#16a566' };
  const lines = (r.lines || []).map((l) => `
      <div class="rc-line">
        <span class="rcl-emoji">${l.emoji || '•'}</span>
        <span class="rcl-name">${esc(l.ko)} <small>${esc(l.en)}</small></span>
        <span class="rcl-qty">×${l.qty}</span>
        <span class="rcl-price">${won((l.price || 0) * l.qty)}</span>
      </div>`).join('');
  const m = r.missionId && MISSION_MAP[r.missionId] ? MISSION_MAP[r.missionId] : null;
  const learn = store.getLearningLang();
  return `
    <article class="receipt-card" data-rid="${esc(r.id)}" style="--c:${p.accent}">
      <div class="rc-head">
        <span class="rc-emoji">${p.emoji}</span>
        <div class="rc-title"><b>${esc(r.titleKo || t('nav.bag'))}</b><small>${esc(r.titleEn || '')}</small></div>
        <span class="rc-no">#${esc(r.no || '')}</span>
      </div>
      <div class="rc-meta">${esc(fmtTs(r.ts))} · ${m ? '🎯 ' + esc(m[learn] ? m[learn].title : m.ko.title) : esc(t('bag.freeCmd'))}</div>
      <div class="rc-lines">${lines}</div>
      ${(r.seat || r.size || r.symptom || r.route) ? `<div class="rc-extra">${[
        r.seat ? '💺 좌석 ' + esc(r.seat) : '', r.size ? '📏 ' + esc(r.size) + ' 사이즈' : '',
        r.route ? '🚌 ' + esc(r.route) + '번' : '', r.symptom ? '🩺 ' + esc(r.symptom) : '',
      ].filter(Boolean).map((x) => `<span>${x}</span>`).join('')}</div>` : ''}
      ${r.total ? `<div class="rc-total"><span>${esc(t('rc.total'))}</span><b>${won(r.total)}</b></div>` : ''}
      <div class="rc-bar"></div>
      <div class="rc-sentence ko"><span class="rc-flag">🇰🇷</span><b>${esc(r.ko || '')}</b><button type="button" class="rc-say" data-say="ko" data-id="${esc(r.id)}" aria-label="${esc(t('bag.replay'))}">🔊</button></div>
      <div class="rc-sentence en"><span class="rc-flag">🇺🇸</span><b>${esc(r.en || '')}</b><button type="button" class="rc-say" data-say="en" data-id="${esc(r.id)}" aria-label="${esc(t('bag.replay'))}">🔊</button></div>
    </article>`;
}

export function mountBag(root, { rerender } = {}) {
  const st = store.loadState();
  const sm = store.summary(st);
  const bag = st.bag || [];
  const pct = Math.round((sm.placesCollected / PLACES.length) * 100);

  const placeCards = PLACES.map((p) => {
    const list = bag.filter((r) => r.placeId === p.id);
    if (!list.length) {
      return `<div class="bag-place locked" data-place="${p.id}" style="--c:${p.accent}">
        <div class="bp-emoji">${p.emoji}</div>
        <div class="bp-body"><b>???</b><small>${esc(t('bag.lockedTitle'))}</small><span>${esc(uiPlace(p))}</span></div>
      </div>`;
    }
    const last = list[0];
    return `<div class="bag-place got" data-place="${p.id}" style="--c:${p.accent}">
      <div class="bp-emoji">${p.emoji}</div>
      <div class="bp-body">
        <b>${esc(uiPlace(p))}</b>
        <span class="bp-count">🧾 ${esc(t('bag.countN', { n: list.length }))}</span>
        <div class="bp-sentence">
          <button type="button" class="bp-say" data-say="ko" data-id="${esc(last.id)}">🇰🇷 🔊</button>
          <button type="button" class="bp-say" data-say="en" data-id="${esc(last.id)}">🇺🇸 🔊</button>
        </div>
      </div>
    </div>`;
  }).join('');

  root.innerHTML = `
  <div class="page notranslate" translate="no">
    ${header('bag')}
    <main class="page-main">
      <section class="page-head">
        <div>
          <h1>${esc(t('bag.title'))}</h1>
          <p>${esc(t('bag.sub'))}</p>
        </div>
        <div class="dex-progress">
          <div class="dp-top"><b>${esc(t('bag.progress', { p: sm.placesCollected, n: sm.bagCount }))}</b><span>${pct}%</span></div>
          <div class="hp-bar"><i style="width:${pct}%"></i></div>
        </div>
      </section>

      ${bag.length === 0 ? `<div class="empty-cta">
        <span>${esc(t('bag.emptyHint'))}</span>
        <a class="btn btn-hero" href="#/play">${esc(t('bag.goPlay'))}</a>
      </div>` : ''}

      <div class="dex-legend">💡 ${esc(t('bag.legend'))}</div>
      <div class="bag-places" id="bag-places">${placeCards}</div>

      <section class="panel">
        <h2>${esc(t('bag.receiptsTitle', { n: bag.length }))}</h2>
        <div class="receipt-grid" id="receipt-grid">
          ${bag.length ? bag.map(receiptCard).join('') : `<p class="admin-empty">${esc(t('admin.noData'))}</p>`}
        </div>
      </section>
      <div class="row" style="margin-top:14px">
        <a class="btn btn-hero" href="#/play">${esc(t('bag.goPlay'))}</a>
        <a class="btn btn-white" href="#/">${esc(t('nav.hubHome'))}</a>
      </div>
    </main>
    ${footer()}
  </div>`;

  bindHeader(root, { rerender });

  const say = (rid, lang) => {
    sfx.sfxTap();
    const r = bag.find((x) => x.id === rid); if (!r) return;
    const text = lang === 'en' ? r.en : r.ko;
    stopSpeak();
    speak(text, lang === 'en' ? 'en' : 'ko', { rate: 0.85, tag: 'bag' });
  };
  root.querySelectorAll('.rc-say, .bp-say').forEach((b) => b.addEventListener('click', () => say(b.dataset.id, b.dataset.say)));
  window.__rlBag = { count: bag.length, places: sm.placesCollected, say };
  return () => { try { stopSpeak(); } catch (_) {} try { delete window.__rlBag; } catch (_) { window.__rlBag = null; } };
}
