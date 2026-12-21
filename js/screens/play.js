// 🏙️ 리얼 라이프 3D 마을 — 3D 마을 플레이 화면 (양방향 미션 · 모드 A 듣고 실행 / 모드 B 말로 시키기)
// · 황금 레퍼런스 UX: 모바일 기본 3D 80%+ 오픈 · 맨 위 1줄 📍 지금 할 일 내비 배지 · 좌하단 작은 패드 · 우하단 퀵 칩
// · 바닥 빛나는 화살표 · 목표 앞 [👆 클릭하세요] 큰 버튼 → 가게 대화/상품 선택 팝업 → 영수증!
import { createStage, THREE } from '../three/engine.js?v=20261221-muse1';
import { createAvatar } from '../three/avatar.js?v=20261221-muse1';
import { createTown } from '../three/town3d.js?v=20261221-muse1';
import { t, tFor, esc, getLang, setLang } from '../core/i18n.js?v=20261221-muse1';
import { toast, ICON_X, openModal, closeModal } from '../core/ui.js?v=20261221-muse1';
import * as sfx from '../core/sfx.js?v=20261221-muse1';
import { speak, stopSpeak } from '../core/tts.js?v=20261221-muse1';
import * as store from '../core/store.js?v=20261221-muse1';
import { speechSupported, createRecognizer, SPEECH_LANG } from '../core/voice.js?v=20261221-muse1';
import { reportWebGLError, showWebGLFallback, isWebGLError } from '../core/webgl-fallback.js?v=20261221-muse1';
import { langDropHtml, HUB_URL, uiPlace, uiItem } from './common.js?v=20261221-muse1';
import { mountInstallButtons, triggerInstall } from '../core/pwa.js?v=20261221-muse1';
import {
  PLACES, PLACE_MAP, ITEMS, SYMPTOMS, BUS_ROUTES, SHOE_SIZES, CINEMA_SEATS, MISSIONS, TOTAL_MISSIONS,
  pickMission, missionSay, missionTitle, stepRequirement, stepItemsList, placePos, frontPos, SPAWN, TOWN_RADIUS,
} from '../data/town.js?v=20261221-muse1';
import { parseCommand, quickCommands, suggestCommandForStep, opMatchesStep } from '../data/commands.js?v=20261221-muse1';

const PHASE = { GO: 'go', WALK: 'walk', DOOR: 'door', POPUP: 'popup', RECEIPT: 'receipt', DONE: 'done' };
const MOVE_KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
const FOUNTAIN_R = 4.5;
// UI 언어에 맞는 날짜 표기 (EN UI에서 한국어 오전/오후가 새지 않게)
function dateLoc() { const l = getLang(); return l === 'ko' ? 'ko-KR' : l === 'ja' ? 'ja-JP' : l === 'zh' ? 'zh-CN' : l === 'vi' ? 'vi-VN' : l === 'id' ? 'id-ID' : l === 'es' ? 'es-ES' : 'en-US'; }
const MOVIES = [
  { emoji: '🚀', ko: '우주 대모험', en: 'Space Adventure' },
  { emoji: '🐶', ko: '강아지 학교', en: 'Puppy School' },
  { emoji: '🕵️', ko: '탐정 토리', en: 'Detective Tori' },
];

function won(n) { return '₩' + Number(n || 0).toLocaleString('ko-KR'); }
function joinKo(parts) { return parts.length <= 1 ? (parts[0] || '') : parts.slice(0, -1).join(', ') + '하고 ' + parts[parts.length - 1]; }
function joinEn(parts) { return parts.length <= 1 ? (parts[0] || '') : parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1]; }

function stepSay(step, lang = 'ko') {
  const place = PLACE_MAP[step.place];
  const its = stepItemsList(step);
  const itemsKo = its.map((it) => `${it.ko} ${it.qty}${it.unitKo}`).join(', ');
  const itemsEn = its.map((it) => (it.qty > 1 ? it.enMany.replace('{n}', it.qty) : it.enOne)).join(' and ');
  if (lang === 'en') {
    if (step.kind === 'ticket') return `Book ${its[0].qty > 1 ? its[0].qty + ' movie tickets' : 'a movie ticket'} at the cinema! Your seat is ${step.seat}.`;
    if (step.kind === 'hospital') return `At the hospital, say "${SYMPTOMS[step.symptom].en}" and get a prescription!`;
    if (step.kind === 'bus') return `Take bus ${step.route} at the bus stop!`;
    if (step.place === 'shoes') return `Buy ${its[0].en} in size ${step.size} at the shoe store!`;
    if (place.en.verb === 'order') return `Order ${itemsEn} at the ${place.en.name}!`;
    return `Buy ${itemsEn} at the ${place.en.name}!`;
  }
  if (step.kind === 'ticket') return `영화관에서 영화표 ${its[0].qty}장 예매해! 좌석은 ${step.seat}이야.`;
  if (step.kind === 'hospital') return `병원에서 ${SYMPTOMS[step.symptom].ko}라고 말하고 처방전 받아!`;
  if (step.kind === 'bus') return `버스정류장에서 ${step.route}번 버스 타!`;
  if (step.place === 'shoes') return `신발가게에서 ${step.size} 사이즈 ${its[0].ko} 사!`;
  if (place.ko.verb === '주문하기') return `${place.ko.name}에서 ${itemsKo} 주문해!`;
  return `${place.ko.name}에서 ${itemsKo} 사!`;
}

// 분수(광장 가운데)를 피해 걷는 부드러운 경로
function segHitsCircle(a, b, R) {
  const dx = b.x - a.x; const dz = b.z - a.z;
  const len2 = dx * dx + dz * dz;
  let t = len2 > 0 ? -(a.x * dx + a.z * dz) / len2 : 0;
  t = Math.max(0, Math.min(1, t));
  const cx = a.x + dx * t; const cz = a.z + dz * t;
  return Math.hypot(cx, cz) < R;
}
function pathAroundFountain(from, to, R = FOUNTAIN_R) {
  if (!segHitsCircle(from, to, R) || (Math.hypot(from.x, from.z) < R && Math.hypot(to.x, to.z) < R)) return [{ x: to.x, z: to.z }];
  const df = Math.max(R + 0.05, Math.hypot(from.x, from.z));
  const dt = Math.max(R + 0.05, Math.hypot(to.x, to.z));
  const af = Math.atan2(from.z, from.x); const at = Math.atan2(to.z, to.x);
  const offF = Math.acos(Math.min(1, R / df)); const offT = Math.acos(Math.min(1, R / dt));
  const mod2pi = (x) => ((x % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const ccwStart = af + offF; const ccwEnd = at - offT; const ccwSweep = mod2pi(ccwEnd - ccwStart);
  const cwStart = af - offF; const cwEnd = at + offT; const cwSweep = mod2pi(cwStart - cwEnd);
  const useCcw = ccwSweep <= cwSweep;
  const start = useCcw ? ccwStart : cwStart;
  const sweep = (useCcw ? 1 : -1) * (useCcw ? ccwSweep : cwSweep);
  const steps = Math.max(2, Math.ceil(Math.abs(sweep) / (Math.PI / 7)));
  const pts = [{ x: Math.cos(start) * R, z: Math.sin(start) * R }];
  for (let i = 1; i < steps; i++) {
    const a = start + (sweep * i) / steps;
    pts.push({ x: Math.cos(a) * R, z: Math.sin(a) * R });
  }
  pts.push({ x: to.x, z: to.z });
  return pts;
}

export function mountPlay(root, { query = {}, rerender } = {}) {
  let cleaned = false;
  const cleanups = [];

  const S = {
    lang: store.getLearningLang(),
    slow: store.getSlowMode(),
    playMode: 'listen',           // 'listen' (모드 A 듣고 실행) | 'command' (모드 B 말로 시키기)
    use2d: query.mode === '2d',
    mission: null, stepIndex: 0, round: 0, lastMissionId: null,
    phase: PHASE.GO,
    failCount: 0, attempts: 0, cmdFailCount: 0,
    listening: false, listeningCmd: false,
    popup: null,
    playMsAcc: 0,
    panelExpanded: (typeof window !== 'undefined' ? window.innerWidth : 1200) > 980,
  };
  let town = null; let avatar = null; let stage = null; let board = null;
  let recog = null;

  // ---------- 화면 뼈대 ----------
  root.innerHTML = `
  <div class="play-page notranslate pmode-listen" translate="no" id="pg-page">
    <div class="play-top">
      <a class="pt-btn pt-home" href="#/" id="pg-home" title="${esc(t('nav.hubHome'))}">🏠</a>
      <span class="pt-title">🏙️ <span class="hide-sm">${esc(t('brand.name').replace('🏙️ ', ''))}</span></span>
      <span class="pt-pill hide-sm">🎯 <b id="pg-done">0</b>/24</span>
      <a class="pt-pill pt-bagp" href="#/bag" id="pg-bag-link" title="${esc(t('nav.bag'))}">🎒 <b id="pg-bag">0</b></a>
      <span class="spacer"></span>
      <button type="button" class="pt-btn" id="pg-sound" aria-label="sound">${sfx.isMuted() ? '🔇' : '🔊'}</button>
      <span class="pt-install hide-sm" data-install-slot></span>
      <span class="pt-lang" id="pg-langbar">${langDropHtml()}</span>
    </div>

    <div class="play-stage" id="pg-stage">
      <div class="play-canvas-wrap" id="pg-canvas">
        ${S.use2d ? '' : `<canvas id="town-canvas" aria-label="${esc(t('play.canvasAria'))}"></canvas>`}
      </div>
      <div class="board2d hidden" id="board2d"></div>

      <div class="nav-task" id="pg-nav" role="status" aria-live="polite">
        <span class="nt-ico" aria-hidden="true">📍</span>
        <span class="nt-main" id="pg-nav-text"></span>
        <span class="nt-meta" id="pg-nav-meta"></span>
      </div>

      <div class="hud-row" id="pg-hudrow">
        <div class="learn-lang" role="group" aria-label="Learning language">
          <button type="button" class="ll-btn" data-learn="ko">🇰🇷 ${esc(t('play.langKo').replace('🇰🇷 ', ''))} <small>${esc(t('play.brandKo'))}</small></button>
          <button type="button" class="ll-btn" data-learn="en">🇺🇸 English <small>${esc(t('play.brandEn'))}</small></button>
        </div>
        <button type="button" class="hud-pill slow-btn" id="pg-slow" aria-label="slow"></button>
      </div>

      <div class="mission-card" id="pg-missioncard">
        <div class="mc-top"><span class="mc-kicker" id="pg-mc-kicker"></span><span class="mc-round" id="pg-mc-round"></span></div>
        <div class="mc-phrase" id="pg-mc-phrase"></div>
        <div class="mc-hint" id="pg-mc-hint"></div>
        <div class="mc-step"><span class="mc-step-ico" aria-hidden="true">👉</span><span id="pg-mc-step"></span></div>
        <div class="mc-dots" id="pg-mc-dots"></div>
      </div>

      <button type="button" class="near-cta" id="pg-nearcta" hidden>
        <span class="nc-main">${esc(t('play.clickHere'))}</span>
        <span class="nc-sub" id="pg-nearcta-sub"></span>
      </button>

      <div class="kbd-pad" id="pg-kbdpad" role="group" aria-label="move pad">
        <button type="button" class="kp-btn kp-up" data-kdir="up" aria-label="up">▲</button>
        <button type="button" class="kp-btn kp-left" data-kdir="left" aria-label="left">◀</button>
        <span class="kp-mid" aria-hidden="true">${esc(t('play.movePad'))}</span>
        <button type="button" class="kp-btn kp-right" data-kdir="right" aria-label="right">▶</button>
        <button type="button" class="kp-btn kp-down" data-kdir="down" aria-label="down">▼</button>
      </div>

      <div class="quick-chips" id="pg-quick" aria-label="quick move"></div>
      <div class="cam-ctl" id="pg-camctl" role="group" aria-label="${esc(t('cam.group'))}">
        <button type="button" class="cam-btn" data-cam="left" aria-label="${esc(t('cam.left'))}" title="${esc(t('cam.left'))}">◀</button>
        <button type="button" class="cam-btn cam-reset" data-cam="reset" aria-label="${esc(t('cam.reset'))}" title="${esc(t('cam.reset'))}">🔄</button>
        <button type="button" class="cam-btn" data-cam="right" aria-label="${esc(t('cam.right'))}" title="${esc(t('cam.right'))}">▶</button>
      </div>

      <div class="dock-area" id="pg-dockarea">
        <div class="assistant-bubble hide" id="pg-bubble" role="status" aria-live="polite"></div>
        <div class="rescue-box hidden" id="pg-rescue">
          <div class="rescue-head"><b id="pg-rescue-title"></b><span id="pg-rescue-sub"></span></div>
          <div class="rescue-chips" id="pg-rescue-chips"></div>
        </div>
        <div class="mode-dock" id="pg-dock">
          <div class="dock-listen" id="pg-dock-listen">
            <button type="button" class="btn-listen" id="pg-listen"><b>${esc(t('play.listen'))}</b><small id="pg-listen-sub">${esc(t('play.listenSub'))}</small></button>
            <button type="button" class="btn-mic" id="pg-repeat"><span class="mic-ico" aria-hidden="true">🎤</span><span class="mic-txt"><b>${esc(t('play.speak'))}</b><small>${esc(t('play.speakSub'))}</small></span></button>
          </div>
          <div class="dock-cmd" id="pg-dock-cmd">
            <div class="vcmd-row">
              <input type="text" class="vcmd-input" id="pg-cmd-input" maxlength="140" autocomplete="off" spellcheck="false" enterkeyhint="send" placeholder="">
              <button type="button" class="vcmd-send" id="pg-cmd-send" aria-label="${esc(t('play.cmdSend'))}">▶</button>
              <button type="button" class="vcmd-mic" id="pg-cmd-mic" aria-label="mic">🎤</button>
            </div>
            <div class="vcmd-chips" id="pg-cmd-chips"></div>
          </div>
        </div>
      </div>

      <div class="receipt-card hidden" id="pg-receipt"></div>
      <div class="complete-card hidden" id="pg-completecard"></div>
      <div class="shop-overlay hidden" id="pg-shop"></div>
    </div>

    <div class="panel-slim" id="pg-panelslim">
      <div class="ps-modes" role="tablist" aria-label="Mission mode">
        <button type="button" class="ps-mode" data-pmode="listen">${esc(t('play.modeListen'))}</button>
        <button type="button" class="ps-mode" data-pmode="command">${esc(t('play.modeCommand'))}</button>
      </div>
      <button type="button" class="ps-toggle" id="pg-panel-toggle" aria-expanded="false">
        <span class="ps-text" id="pg-panelslim-text"></span>
        <span class="ps-act" id="pg-panelslim-act">${esc(t('play.panelShow'))}</span>
      </button>
    </div>
    <div class="play-panel" id="pg-panel"></div>
  </div>`;

  const $ = (s) => root.querySelector(s);
  const el = {
    page: $('#pg-page'), stage: $('#pg-stage'), canvas: $('#town-canvas'), board2d: $('#board2d'),
    nav: $('#pg-nav'), navText: $('#pg-nav-text'), navMeta: $('#pg-nav-meta'),
    done: $('#pg-done'), bag: $('#pg-bag'), sound: $('#pg-sound'),
    slow: $('#pg-slow'),
    missionCard: $('#pg-missioncard'), mcKicker: $('#pg-mc-kicker'), mcRound: $('#pg-mc-round'),
    mcPhrase: $('#pg-mc-phrase'), mcHint: $('#pg-mc-hint'), mcStep: $('#pg-mc-step'), mcDots: $('#pg-mc-dots'),
    nearCta: $('#pg-nearcta'), nearCtaSub: $('#pg-nearcta-sub'),
    kbdPad: $('#pg-kbdpad'), quick: $('#pg-quick'),
    bubble: $('#pg-bubble'), rescue: $('#pg-rescue'), rescueTitle: $('#pg-rescue-title'), rescueSub: $('#pg-rescue-sub'), rescueChips: $('#pg-rescue-chips'),
    dock: $('#pg-dock'), dockListen: $('#pg-dock-listen'), dockCmd: $('#pg-dock-cmd'),
    listen: $('#pg-listen'), listenSub: $('#pg-listen-sub'), repeat: $('#pg-repeat'),
    cmdInput: $('#pg-cmd-input'), cmdSend: $('#pg-cmd-send'), cmdMic: $('#pg-cmd-mic'), cmdChips: $('#pg-cmd-chips'),
    receipt: $('#pg-receipt'), completeCard: $('#pg-completecard'), shop: $('#pg-shop'),
    panelSlim: $('#pg-panelslim'), panelToggle: $('#pg-panel-toggle'), panel: $('#pg-panel'),
    psText: $('#pg-panelslim-text'), psAct: $('#pg-panelslim-act'),
  };

  if (S.use2d) el.page.classList.add('is-2d');

  // ================= 2D 마을 지도 (WebGL 없이 안전 우회) =================
  const W2P = { left: (x) => 50 + (x / 26) * 42, top: (z) => 51 + (z / 26) * 31 };
  let av2d = { x: SPAWN.x, z: SPAWN.z };
  function mount2DBoard() {
    el.board2d.classList.remove('hidden');
    el.board2d.innerHTML = `
      <div class="b2d-plaza"></div>
      <div class="b2d-fountain" aria-hidden="true">⛲</div>
      <div class="b2d-road"></div>
      <div class="b2d-hint">🎨 ${esc(t('play.2dBadge'))} · ${esc(t('play.2dHint'))}</div>
      <div class="b2d-avatar" id="b2d-avatar" style="left:${W2P.left(av2d.x)}%;top:${W2P.top(av2d.z)}%">🧒</div>`;
    const tiles = {};
    PLACES.forEach((p) => {
      const pos = placePos(p);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'tile2d';
      b.dataset.place = p.id;
      b.style.left = W2P.left(pos.x) + '%'; b.style.top = W2P.top(pos.z) + '%';
      b.style.setProperty('--c', p.accent);
      b.innerHTML = `<span class="t2e">${p.emoji}</span><span class="t2n">${esc(uiPlace(p))}</span>`;
      b.addEventListener('click', () => { sfx.sfxTap(); if (S.phase === PHASE.GO || S.phase === PHASE.DOOR || S.phase === PHASE.WALK) walkToPlace2D(p.id); });
      el.board2d.appendChild(b);
      tiles[p.id] = b;
    });
    const avEl = el.board2d.querySelector('#b2d-avatar');
    const place2D = (x, z) => { av2d = { x, z }; avEl.style.left = W2P.left(x) + '%'; avEl.style.top = W2P.top(z) + '%'; avEl.dataset.x = x.toFixed(2); avEl.dataset.z = z.toFixed(2); };
    place2D(av2d.x, av2d.z);
    // 지도 빈 곳을 누르면 그쪽으로 이동
    el.board2d.addEventListener('click', (e) => {
      if (e.target.closest('.tile2d') || !(S.phase === PHASE.GO || S.phase === PHASE.DOOR)) return;
      const r = el.board2d.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * 100; const py = ((e.clientY - r.top) / r.height) * 100;
      const x = ((px - 50) / 42) * 26; const z = ((py - 51) / 31) * 26;
      const rr = Math.hypot(x, z);
      if (rr > 24) return;
      if (rr < 4.8) { blockedHint(); return; }
      walkTo2D(x, z);
    });
    board = {
      setTarget(id) { Object.values(tiles).forEach((b) => b.classList.toggle('target', b.dataset.place === id)); },
      avatarPos() { return { ...av2d }; },
      setAvatarPos(x, z) { place2D(x, z); },
      walkToPoint(x, z, { onArrive } = {}) {
        avEl.classList.add('walking');
        place2D(x, z);
        setTimeout(() => { avEl.classList.remove('walking'); if (!cleaned && onArrive) onArrive(); }, 900);
      },
      celebrate(id) {
        const b = tiles[id]; if (!b) return;
        const c = document.createElement('span'); c.className = 't2-confetti'; c.textContent = '✨🎉✨'; b.appendChild(c);
        setTimeout(() => c.remove(), 1800);
      },
      tiles: () => [...el.board2d.querySelectorAll('.tile2d')].map((b) => ({ place: b.dataset.place, target: b.classList.contains('target'), left: b.style.left, top: b.style.top })),
    };
  }
  let walk2dTimer = 0;
  function walkTo2D(x, z, { onArrive } = {}) {
    if (!board) return;
    const fp = { x, z };
    const from = board.avatarPos();
    const path = pathAroundFountain(from, fp, 5.2);
    const end = path[path.length - 1];
    clearTimeout(walk2dTimer);
    board.walkToPoint(end.x, end.z, { onArrive: () => { if (onArrive) onArrive(); } });
    S.phase = PHASE.WALK; el.nearCta.hidden = true; updateNav();
    walk2dTimer = setTimeout(() => { if (cleaned) return; S.phase = PHASE.GO; checkProximity2D(); }, 980);
  }
  function walkToPlace2D(placeId, { onArrive } = {}) {
    const p = PLACE_MAP[placeId]; const fp = frontPos(p);
    if (board) {
      if (Math.hypot(av2d.x - fp.x, av2d.z - fp.z) < 2.2) { onArrive && onArrive(); return; }
      walkTo2D(fp.x, fp.z, { onArrive });
    }
  }
  function checkProximity2D() {
    if (!S.mission || (S.phase !== PHASE.GO && S.phase !== PHASE.DOOR)) return;
    const step = S.mission.steps[S.stepIndex];
    const fp = frontPos(PLACE_MAP[step.place]);
    const av = board ? board.avatarPos() : av2d;
    const d = Math.hypot(av.x - fp.x, av.z - fp.z);
    if (S.phase === PHASE.GO && d < 2.7) enterDoor();
    else if (S.phase === PHASE.DOOR && d > 4.0) leaveDoor();
  }

  // ================= 3D 스테이지 =================
  let inputDir = { x: 0, y: 0, active: false };
  const pressed = new Set();
  let manualActive = false;
  let lastMoveTs = 0;

  function setup3D() {
    try {
      stage = createStage(el.canvas, { shadowSize: 1536, pixelRatioCap: 1.5 });
    } catch (err) {
      if (!isWebGLError(err)) throw err;
      reportWebGLError(err);
      showWebGLFallback(root, {
        error: err,
        onRetry: () => location.reload(),
        on2d: () => { location.hash = '#/play?mode=2d'; if (location.hash === '#/play?mode=2d') rerender && rerender(); },
      });
      return false;
    }
    stage.resize();
    if (query.low === '1') { try { stage.setLowQuality(true); } catch (_) {} }
    town = createTown(stage);
    avatar = createAvatar({});
    avatar.root.position.set(SPAWN.x, 0, SPAWN.z);
    avatar.turn(Math.PI); // 광장(북쪽)을 바라봄
    stage.scene.add(avatar.root);
    town.setAvatar(avatar);
    stage.addUpdate((dt, t, realDt) => {
      if (rotHold) { const nowRot = performance.now(); const rdt = Math.min(0.12, Math.max(0, (nowRot - (rotHold.last || nowRot)) / 1000)); rotHold.last = nowRot; const d = rotHold.dir * ROT_SPEED * rdt; camYawAdd(d); rotHold.applied += Math.abs(d); }
      stepManual(dt, realDt);
      avatar.update(dt, t, realDt);
      checkProximity();
    });
    stage.start();

    // 카메라 드래그 회전 + 바닥 탭 이동
    let drag = null;
    const raycaster = new THREE.Raycaster();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    const canvas = el.canvas;
    canvas.addEventListener('pointerdown', (e) => {
      if (drag) return; // 20261221-ctrl1: 이미 시점을 돌리는 손가락이 있으면 다른 손가락은 무시 (멀티터치 안전)
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: town.cam.yaw, moved: 0 };
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(e.clientY - drag.y));
      if (drag.moved > 5) town.cam.yaw = drag.yaw - dx * 0.006;
    });
    const endDrag = (e) => {
      if (!drag || (e && e.pointerId != null && e.pointerId !== drag.id)) return;
      if (drag.moved < 6 && e && e.type === 'pointerup') tapToMove(e, raycaster, groundPlane, hit);
      drag = null;
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', (e) => { if (!drag || e.pointerId === drag.id) drag = null; });
    canvas.addEventListener('wheel', (e) => { town.cam.dist = Math.max(7.5, Math.min(16, town.cam.dist + Math.sign(e.deltaY) * 0.8)); }, { passive: true });
    cleanups.push(() => { try { stage.dispose(); } catch (_) {} });

    // PC 키보드: WASD / 방향키를 꾹 누르면 부드럽게 연속 이동 (e.code → 한글 IME 안전!)
    const onKeyDown = (e) => {
      if (cleaned) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
      if (!MOVE_KEYS[e.code]) return;
      if (S.phase !== PHASE.GO && S.phase !== PHASE.DOOR && S.phase !== PHASE.WALK) return;
      if (isOverlayOpen()) return;
      pressed.add(e.code);
      if (e.code.startsWith('Arrow')) e.preventDefault();
    };
    const onKeyUp = (e) => { pressed.delete(e.code); };
    const onBlur = () => { pressed.clear(); releasePad(); };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    cleanups.push(() => { window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); window.removeEventListener('blur', onBlur); });
    return true;
  }

  function isOverlayOpen() {
    return !el.shop.classList.contains('hidden') || !el.receipt.classList.contains('hidden')
      || !el.completeCard.classList.contains('hidden') || S.phase === PHASE.DONE;
  }

  // ---------- 키보드·패드 연속 이동 ----------
  function keyDir() {
    let mx = 0; let mz = 0;
    pressed.forEach((code) => {
      const k = MOVE_KEYS[code];
      if (k === 'up') mz += 1; else if (k === 'down') mz -= 1; else if (k === 'right') mx += 1; else if (k === 'left') mx -= 1;
    });
    if (inputDir.active) { mx += inputDir.x; mz += inputDir.y; }
    if (!mx && !mz) return null;
    const yaw = (town && town.cam) ? town.cam.yaw : 0;
    const fx = -Math.sin(yaw); const fz = -Math.cos(yaw);
    const rx = Math.cos(yaw); const rz = -Math.sin(yaw);
    let dx = fx * mz + rx * mx; let dz = fz * mz + rz * mx;
    const len = Math.hypot(dx, dz) || 1;
    return { x: dx / len, z: dz / len };
  }

  function stepManual(dt, realDt) {
    if (!avatar || !town) return;
    if (S.phase === PHASE.POPUP || S.phase === PHASE.RECEIPT || S.phase === PHASE.DONE) return;
    const nowTs = performance.now();
    const rdt = lastMoveTs ? Math.min(0.3, (nowTs - lastMoveTs) / 1000) : realDt;
    lastMoveTs = nowTs;
    const dir = keyDir();
    if (dir) {
      if (avatar.isMoving) avatar.cancelWalk();
      if (S.phase === PHASE.WALK) { S.phase = PHASE.GO; updateNav(); }
      const speed = S.slow ? 3.8 : 4.6;
      const dist = speed * rdt;
      const p = avatar.position;
      const wantX = p.x + dir.x * dist; const wantZ = p.z + dir.z * dist;
      const next = town.collide(p.x, p.z, wantX, wantZ);
      const moved = Math.hypot(next.x - p.x, next.z - p.z);
      if (moved < dist * 0.35) { blockedAcc += rdt; if (blockedAcc > 0.22) blockedHint(); } else blockedAcc = 0;
      avatar.position.set(next.x, 0, next.z);
      avatar.faceDir(dir.x, dir.z, dt * 2.2);
      avatar.setWalking(true);
      manualActive = true;
    } else if (manualActive) {
      manualActive = false;
      if (!avatar.isMoving) avatar.setWalking(false);
    }
  }
  let blockedAcc = 0; let lastBlockedHintAt = -1e9;
  function blockedHint() {
    const now = performance.now();
    if (now - lastBlockedHintAt < 3200) return;
    lastBlockedHintAt = now; blockedAcc = 0;
    setBubble(t('play.fountainBlocked'), 'hint', 2600);
  }
  // 2D 키보드 이동 (한 번 누르면 1.6칸)
  function onKeyDown2D(e) {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
    const k = MOVE_KEYS[e.code]; if (!k) return;
    if (S.phase !== PHASE.GO && S.phase !== PHASE.DOOR) return;
    if (isOverlayOpen()) return;
    const yaw = 0; const fx = -Math.sin(yaw); const fz = -Math.cos(yaw); const rx = Math.cos(yaw); const rz = -Math.sin(yaw);
    let mx = 0; let mz = 0;
    if (k === 'up') mz += 1; else if (k === 'down') mz -= 1; else if (k === 'right') mx += 1; else if (k === 'left') mx -= 1;
    const dx = fx * mz + rx * mx; const dz = fz * mz + rz * mx;
    const step = 1.1;
    let nx = Math.max(-24, Math.min(24, av2d.x + dx * step)); let nz = Math.max(-24, Math.min(24, av2d.z + dz * step));
    if (Math.hypot(nx, nz) < 4.4) { blockedHint(); return; }
    board.setAvatarPos(nx, nz); checkProximity2D();
    e.preventDefault();
  }

  // ---------- 바닥 탭 이동 (3D) ----------
  function tapToMove(e, raycaster, plane, out) {
    if (!stage || !avatar || !town) return;
    if (S.phase !== PHASE.GO && S.phase !== PHASE.DOOR) return;
    const r = el.canvas.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera({ x: nx, y: ny }, stage.camera);
    if (!raycaster.ray.intersectPlane(plane, out)) return;
    let tx = out.x; let tz = out.z;
    const rr = Math.hypot(tx, tz);
    if (rr > TOWN_RADIUS) { tx = (tx / rr) * TOWN_RADIUS; tz = (tz / rr) * TOWN_RADIUS; }
    const from = { x: avatar.position.x, z: avatar.position.z };
    if (Math.hypot(tx - from.x, tz - from.z) < 0.6) return;
    const pts = pathAroundFountain(from, { x: tx, z: tz }).map((p) => ({ x: p.x, y: 0, z: p.z }));
    if (S.phase === PHASE.DOOR) leaveDoorSilent();
    S.phase = PHASE.WALK;
    avatar.walkPath(pts, {
      speed: S.slow ? 4.2 : 5.0,
      onArrive: () => { if (cleaned) return; S.phase = PHASE.GO; updateNav(); checkProximity(); },
    });
    updateNav();
    sfx.sfxTap();
  }

  // ---------- 3D 가까이 가면 [👆 클릭하세요] ----------
  function checkProximity() {
    if (!avatar || !town || !S.mission) return;
    if (S.phase !== PHASE.GO && S.phase !== PHASE.DOOR) return;
    const step = S.mission.steps[S.stepIndex];
    const fp = town.frontOf(step.place);
    const d = Math.hypot(avatar.position.x - fp.x, avatar.position.z - fp.z);
    if (S.phase === PHASE.GO && d < 2.7) enterDoor();
    else if (S.phase === PHASE.DOOR && d > 4.0) leaveDoor();
  }
  function enterDoor() {
    if (S.phase === PHASE.DOOR || S.phase === PHASE.POPUP || S.phase === PHASE.RECEIPT || S.phase === PHASE.DONE) return;
    S.phase = PHASE.DOOR;
    const step = S.mission.steps[S.stepIndex]; const place = PLACE_MAP[step.place];
    el.nearCtaSub.textContent = t('play.clickHereSub', { place: uiPlace(place) });
    el.nearCta.hidden = false;
    el.nearCta.classList.remove('pop'); void el.nearCta.offsetWidth; el.nearCta.classList.add('pop');
    if (avatar && !avatar.isMoving) avatar.play('point');
    sfx.sfxPop();
    updateNav();
  }
  function leaveDoorSilent() { if (S.phase === PHASE.DOOR) { S.phase = PHASE.GO; el.nearCta.hidden = true; } }
  function leaveDoor() {
    if (S.phase !== PHASE.DOOR) return;
    S.phase = PHASE.GO; el.nearCta.hidden = true; updateNav();
  }

  // ================= 언어 · 모드 · UI 갱신 =================
  function updateLangUi() {
    root.querySelectorAll('.ll-btn').forEach((b) => {
      const on = b.dataset.learn === S.lang;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function updateSlowUi() {
    el.slow.textContent = S.slow ? t('play.slowOn') : t('play.slowOff');
    el.slow.classList.toggle('on', S.slow);
    el.listenSub.textContent = S.slow ? t('play.listenSub') : '1.0×';
    document.body.classList.toggle('slow-mode', !!S.slow);
  }
  function updateModeUi() {
    el.page.classList.toggle('pmode-listen', S.playMode === 'listen');
    el.page.classList.toggle('pmode-command', S.playMode === 'command');
    root.querySelectorAll('.ps-mode').forEach((b) => { const on = b.dataset.pmode === S.playMode; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    if (S.playMode === 'command' && el.cmdInput) el.cmdInput.placeholder = t('play.cmdPlaceholder');
  }
  function updateHudCounts() {
    const st = store.loadState();
    el.done.textContent = String(store.getDoneCount(st));
    el.bag.textContent = String(store.getBagCount(st));
  }
  function updateNav() {
    el.nav.classList.toggle('is-done', S.phase === PHASE.DONE);
    if (S.phase === PHASE.DONE) { el.navText.textContent = t('play.navComplete'); el.navMeta.textContent = ''; return; }
    if (!S.mission) { el.navText.textContent = ''; el.navMeta.textContent = ''; return; }
    const step = S.mission.steps[S.stepIndex]; const place = PLACE_MAP[step.place];
    const pName = uiPlace(place);
    if (S.phase === PHASE.RECEIPT) el.navText.textContent = t('play.navReceipt');
    else if (S.phase === PHASE.WALK) el.navText.textContent = t('play.navWalk', { place: pName });
    else if (S.phase === PHASE.DOOR) el.navText.textContent = t('play.navAtDoor', { place: pName });
    else if (S.playMode === 'command' && S.phase === PHASE.GO) el.navText.textContent = t('play.navCmd', { title: missionTitle(S.mission, S.lang) });
    else el.navText.textContent = t('play.navGo', { place: pName });
    const total = S.mission.steps.length;
    el.navMeta.textContent = total > 1 ? t('play.stepN', { i: S.stepIndex + 1, n: total }) : `${t('play.mission')} ${S.round || 1}`;
  }
  function updateMissionCard() {
    if (!S.mission) { el.missionCard.classList.add('hidden'); return; }
    const step = S.mission.steps[S.stepIndex];
    const total = S.mission.steps.length;
    el.missionCard.classList.remove('hidden');
    el.mcKicker.textContent = `🎯 ${t('play.mission')} ${S.round}`;
    el.mcRound.textContent = total > 1 ? `${S.stepIndex + 1}/${total}` : '';
    el.mcPhrase.textContent = missionSay(S.mission, S.lang);
    el.mcHint.textContent = S.mission[S.lang].hint;
    el.mcStep.textContent = stepRequirement(step, S.lang);
    el.mcDots.innerHTML = `<span class="md-label">${esc(t('play.hint'))}</span>` + [0, 1].map((i) => `<span class="md-dot ${i < S.failCount ? 'used' : ''}">🐾</span>`).join('');
    el.psText.textContent = `📍 ${missionTitle(S.mission, S.lang)}`;
  }
  function renderQuickChips() {
    if (!S.mission) { el.quick.innerHTML = ''; return; }
    const targetId = S.mission.steps[S.stepIndex].place;
    const idx = PLACES.findIndex((p) => p.id === targetId);
    const ordered = [PLACES[idx], ...[-1, 1, -2, 2].map((d) => PLACES[(idx + d + PLACES.length) % PLACES.length])].filter(Boolean);
    el.quick.innerHTML = ordered.map((p) => `<button type="button" class="quick-chip ${p.id === targetId ? 'now' : ''}" data-qplace="${p.id}"><span class="qc-ic">${p.emoji}</span>${esc(uiPlace(p, true))}</button>`).join('');
    el.quick.querySelectorAll('.quick-chip').forEach((b) => b.addEventListener('click', () => {
      try { b.blur(); } catch (_) {}
      const pid = b.dataset.qplace; if (!pid || cleaned) return;
      if (!(S.phase === PHASE.GO || S.phase === PHASE.DOOR || S.phase === PHASE.WALK)) return;
      sfx.sfxTap(); stopSpeak(); hideRescue(); setBubble('');
      goToPlace(pid);
    }));
  }
  function goToPlace(placeId) {
    const p = PLACE_MAP[placeId]; if (!p) return;
    if (S.use2d || !town) { walkToPlace2D(placeId); return; }
    const fp = town.frontOf(placeId);
    const from = { x: avatar.position.x, z: avatar.position.z };
    if (Math.hypot(fp.x - from.x, fp.z - from.z) < 2.0) { if (placeId === S.mission.steps[S.stepIndex].place) enterDoor(); return; }
    const pts = pathAroundFountain(from, fp).map((pt) => ({ x: pt.x, y: 0, z: pt.z }));
    S.phase = PHASE.WALK; S.autoWalk = { placeId };
    el.nearCta.hidden = true;
    setBubble(t('play.walking'), 'info');
    updateNav();
    avatar.walkPath(pts, {
      speed: S.slow ? 4.4 : 5.2,
      onArrive: () => {
        if (cleaned) return;
        const pos = town.posOf(placeId);
        avatar.faceTo(pos.x, pos.z);
        S.autoWalk = null;
        if (S.phase === PHASE.WALK) { S.phase = PHASE.GO; setBubble(''); }
        updateNav();
        if (S.mission && placeId === S.mission.steps[S.stepIndex].place) checkProximity();
      },
    });
  }

  // ================= 플레이 패널 (펼침) =================
  function renderPanel() {
    if (!S.mission) {
      el.panel.innerHTML = `<div class="pp-empty">${esc(t('bag.emptyHint'))}</div>`;
      return;
    }
    const step = S.mission.steps[S.stepIndex];
    const total = S.mission.steps.length;
    const doneIds = store.getDoneIds();
    const stepRows = S.mission.steps.map((st, i) => {
      const p = PLACE_MAP[st.place];
      const cls = i < S.stepIndex ? 'done' : i === S.stepIndex ? 'cur' : 'todo';
      return `<div class="pp-step ${cls}"><span class="pp-st-n">${i < S.stepIndex ? '✅' : i + 1}</span><span class="pp-st-emoji">${p.emoji}</span><span class="pp-st-txt"><b>${esc(uiPlace(p))}</b> <small>${esc(stepRequirement(st, S.lang))}</small></span></div>`;
    }).join('');
    const sug = suggestCommandForStep(step, S.lang);
    el.panel.innerHTML = `
      <div class="pp-head">
        <span class="pp-kicker">🎯 ${esc(t('play.mission'))} ${S.round} / ${TOTAL_MISSIONS} · ✅ ${doneIds.length}</span>
        <h2>${esc(missionTitle(S.mission, S.lang))}</h2>
      </div>
      <div class="pp-say">“${esc(missionSay(S.mission, S.lang))}”</div>
      <div class="pp-btn-row">
        <button type="button" class="btn btn-blue btn-sm" data-pp="listen">${esc(t('play.listenShort'))}${S.slow ? ' (0.75×)' : ''}</button>
        <span class="pp-step-i">${total > 1 ? esc(tFor(S.lang, 'play.stepN', { i: S.stepIndex + 1, n: total })) : ''}</span>
      </div>
      <div class="pp-steps">${stepRows}</div>
      <div class="pp-hint">💡 ${esc(S.mission[S.lang].hint)}</div>
      ${S.playMode === 'command' ? `<div class="pp-cmd-sug"><div class="pp-cmd-label">🎤 ${esc(t('play.modeCommand'))} — ${esc(t('play.cmdSend'))}</div><button type="button" class="pp-cmd-chip" data-pp="fill" data-cmd="${esc(sug)}">“${esc(sug)}”</button></div>` : ''}
      <div class="pp-links">
        <a href="#/bag">${esc(t('nav.bag'))}</a>
        <a href="${HUB_URL}">${esc(t('nav.hub'))}</a>
      </div>`;
    el.panel.querySelectorAll('[data-pp]').forEach((b) => b.addEventListener('click', () => {
      sfx.sfxTap();
      if (b.dataset.pp === 'listen') onListen();
      else if (b.dataset.pp === 'fill') { setPlayMode('command'); el.cmdInput.value = b.dataset.cmd; try { el.cmdInput.focus(); } catch (_) {} }
    }));
    syncPanelSlim();
  }
  function syncPanelSlim() {
    el.psText.textContent = S.mission ? `📍 ${missionTitle(S.mission, S.lang)}` : '📍';
  }
  function applyPanelUi() {
    const narrow = window.innerWidth <= 980;
    el.panel.classList.toggle('desktop', !narrow);
    el.panel.classList.toggle('m-collapsed', !S.panelExpanded);
    el.panel.classList.toggle('open', narrow && S.panelExpanded);
    el.panelSlim.classList.toggle('is-open', narrow && S.panelExpanded);
    el.panelToggle.setAttribute('aria-expanded', S.panelExpanded ? 'true' : 'false');
    el.psAct.textContent = S.panelExpanded ? t('play.panelHide') : t('play.panelShow');
    // 미션 카드: 넓은 화면에서는 패널이 미션을 보여 주므로 카드 숨김
    el.missionCard.classList.toggle('desk-hidden', !narrow);
  }
  el.panelToggle.addEventListener('click', () => { sfx.sfxTap(); S.panelExpanded = !S.panelExpanded; applyPanelUi(); try { el.panelToggle.blur(); } catch (_) {} });
  window.addEventListener('resize', () => { applyPanelUi(); });
  cleanups.push(() => window.removeEventListener('resize', () => {}));

  // ================= 말풍선 · 구조 상자 =================
  let bubbleTimer = 0;
  function setBubble(text, kind = 'info', ms = 4200) {
    el.bubble.textContent = text || '';
    el.bubble.className = 'assistant-bubble' + (text ? '' : ' hide') + (text ? ' b-' + kind : '');
    clearTimeout(bubbleTimer);
    if (text) bubbleTimer = setTimeout(() => { el.bubble.classList.add('hide'); }, ms);
  }
  function hideRescue() { el.rescue.classList.add('hidden'); el.rescueChips.innerHTML = ''; }

  // ================= 라운드 · 단계 관리 =================
  let ttsSeq = 0;
  function speakSafe(text, lang = S.lang, { rate, tag } = {}) {
    const r = rate ?? (S.slow ? 0.75 : 1.0);
    const seq = ++ttsSeq;
    try { window.__rlLastTts = { text: String(text || '').slice(0, 120), lang, rate: r, tag: tag || '', seq }; } catch (_) {}
    return speak(text, lang, { rate: r, tag });
  }

  function clearOverlays() {
    el.receipt.classList.add('hidden'); el.receipt.innerHTML = '';
    el.completeCard.classList.add('hidden'); el.completeCard.innerHTML = '';
    el.shop.classList.add('hidden'); el.shop.innerHTML = '';
    el.page.classList.remove('is-done');
    el.nearCta.hidden = true;
  }

  function startStep() {
    const step = S.mission.steps[S.stepIndex];
    const place = PLACE_MAP[step.place];
    S.phase = PHASE.GO; S.failCount = 0; S.attempts = 0; S.cmdFailCount = 0;
    hideRescue(); setBubble(''); el.nearCta.hidden = true;
    if (town) town.setTarget(place.id);
    if (board) board.setTarget(place.id);
    updateAll();
  }

  function startRound() {
    stopSpeak(); clearOverlays();
    if (!S.freeRoam && store.isAllDone(MISSIONS, store.loadState())) { showComplete(); return; }
    const st = store.loadState();
    const pick = pickMission(MISSIONS, st.missionsDone || {}, S.lastMissionId);
    if (!pick) { showComplete(); return; }
    S.mission = pick; S.stepIndex = 0; S.lastMissionId = pick.id; S.round = (S.round || 0) + 1;
    startStep();
    if (S.round > 1) { setTimeout(() => { if (!cleaned && S.mission === pick) onListen(true); }, 420); }
  }

  function nextStep() {
    if (!S.mission) return;
    el.receipt.classList.add('hidden'); el.receipt.innerHTML = '';
    S.stepIndex += 1;
    startStep();
    setTimeout(() => { if (!cleaned && S.phase === PHASE.GO) onListen(true); }, 380);
  }

  // ================= 모드 A: 🔊 AI 안내 듣기 · 🎤 따라 말하기 · 구조 칩 =================
  function missionListenText() {
    if (!S.mission) return '';
    const step = S.mission.steps[S.stepIndex];
    return S.stepIndex === 0 ? missionSay(S.mission, S.lang) : stepSay(step, S.lang);
  }
  function onListen(auto = false) {
    if (S.phase === PHASE.RECEIPT || S.phase === PHASE.DONE) return;
    if (!S.mission) return;
    if (!auto) sfx.sfxTap();
    if (!auto) { el.listen.classList.remove('pulse'); void el.listen.offsetWidth; el.listen.classList.add('pulse'); }
    if (avatar && !avatar.isMoving && S.phase !== PHASE.DOOR) avatar.play('listen');
    speakSafe(missionListenText(), S.lang, { tag: 'mission' });
  }

  function matchListenSpeech(text) {
    const step = S.mission.steps[S.stepIndex]; const place = PLACE_MAP[step.place];
    const norm = String(text || '').toLowerCase().replace(/[\s.,!?~'"“”‘’()\[\]{}·:;\/\\_-]/g, '');
    if (!norm) return false;
    const kws = [...(place.keywords || []), place.ko.name, place.en.name];
    if (kws.some((k) => { const kk = String(k).toLowerCase().replace(/\s/g, ''); return kk && norm.includes(kk); })) return true;
    return stepItemsList(step).some((it) => norm.includes(it.ko) || norm.includes(it.en.toLowerCase()));
  }

  function onRepeatMic() {
    if (S.phase !== PHASE.GO && S.phase !== PHASE.DOOR) return;
    if (!speechSupported()) {
      setBubble(t('play.micUnsupported'), 'hint'); toast(t('play.micUnsupported'), 3200);
      // 마이크가 안 되는 브라우저에서도 그림 칩으로 계속할 수 있게
      S.failCount = Math.max(S.failCount, 1);
      return;
    }
    if (S.listening) { try { recog && recog.stop(); } catch (_) {} return; }
    stopSpeak(); sfx.sfxTap();
    recog = createRecognizer({
      lang: SPEECH_LANG[S.lang] || 'ko-KR',
      onStart: () => { S.listening = true; el.repeat.classList.add('listening'); setBubble(t('play.listening'), 'info', 9000); if (avatar && !avatar.isMoving) avatar.play('listen'); },
      onResult: (text, alts) => handleListenSpeech(alts && alts.length ? alts : [text]),
      onError: (code) => {
        if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'network') setBubble(t('play.micDenied'), 'hint', 6000);
        else setBubble(t('play.tryAgain'), 'info');
      },
      onEnd: () => { S.listening = false; el.repeat.classList.remove('listening'); if (avatar && !avatar.isMoving && S.phase !== PHASE.DOOR) avatar.play('idle'); },
    });
    if (!recog) { setBubble(t('play.micUnsupported'), 'hint'); return; }
    try {
      recog.start();
      S.listening = true; el.repeat.classList.add('listening'); setBubble(t('play.listening'), 'info', 9000);
      if (avatar && !avatar.isMoving) avatar.play('listen');
    } catch (_) {}
  }

  function handleListenSpeech(alts) {
    if (!S.mission || cleaned) return;
    if (S.phase !== PHASE.GO && S.phase !== PHASE.DOOR) return;
    const list = (Array.isArray(alts) ? alts : [alts]).map(String).filter(Boolean);
    const step = S.mission.steps[S.stepIndex];
    stopSpeak();
    S.attempts += 1;
    const ok = list.some((x) => matchListenSpeech(x));
    if (ok) {
      S.failCount = 0; hideRescue(); sfx.sfxCorrect();
      elapsedListenWalk(step.place);
      return;
    }
    store.recordFail(S.mission.id);
    S.failCount += 1;
    sfx.sfxSoft();
    setBubble(t('play.sayAgain', { phrase: stepSay(step, S.lang) }), 'hint', 6000);
    speakSafe(stepSay(step, S.lang), S.lang, { tag: 'retry' });
    updateMissionCard();
    if (S.failCount >= 2) showRescue();
  }

  function elapsedListenWalk(placeId) {
    hideRescue(); el.nearCta.hidden = true;
    setBubble(t('play.walking'), 'info');
    if (S.use2d || !town) {
      S.phase = PHASE.WALK; updateNav();
      walkToPlace2D(placeId, { onArrive: () => { if (!cleaned) { S.phase = PHASE.GO; checkProximity2D(); if (S.phase === PHASE.GO) enterDoor(); } } });
      return;
    }
    const fp = town.frontOf(placeId);
    const from = { x: avatar.position.x, z: avatar.position.z };
    if (Math.hypot(fp.x - from.x, fp.z - from.z) < 2.2) { S.phase = PHASE.GO; enterDoor(); return; }
    const pts = pathAroundFountain(from, fp).map((p) => ({ x: p.x, y: 0, z: p.z }));
    S.phase = PHASE.WALK; updateNav();
    avatar.walkPath(pts, {
      speed: S.slow ? 4.6 : 5.4,
      onArrive: () => {
        if (cleaned) return;
        const pos = town.posOf(placeId); avatar.faceTo(pos.x, pos.z);
        S.phase = PHASE.GO; setBubble('');
        enterDoor();
      },
    });
    if (S.use2d) { /* handled above */ }
  }

  function showRescue() {
    if (!S.mission) return;
    el.rescueTitle.textContent = t('play.rescueTitle');
    el.rescueSub.textContent = t('play.rescueSub');
    if (S.playMode === 'command') {
      // 모드 B: 올바른 명령 1개 + 다른 예시 2개
      const step = S.mission.steps[S.stepIndex];
      const right = suggestCommandForStep(step, S.lang);
      const pool = quickCommands(S.lang).map((c) => c.text).filter((x) => x !== right).slice(0, 2);
      const opts = [right, ...pool];
      el.rescueChips.innerHTML = opts.map((txt) => `<button type="button" class="chip cmd-chip" data-cmd="${esc(txt)}"><span class="chip-emoji">🎤</span><span class="chip-name">${esc(txt)}</span></button>`).join('');
      el.rescueChips.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => {
        hideRescue(); el.cmdInput.value = b.dataset.cmd; submitCommand(b.dataset.cmd, 'key');
      }));
    } else {
      const step = S.mission.steps[S.stepIndex];
      const rightId = step.place;
      const others = PLACES.filter((p) => p.id !== rightId).sort(() => Math.random() - 0.5).slice(0, 2);
      const opts = [PLACE_MAP[rightId], ...others].sort(() => Math.random() - 0.5);
      el.rescueChips.innerHTML = opts.map((p) => `<button type="button" class="chip" data-place="${p.id}" style="--c:${p.accent};--a:${p.wall}">
        <span class="chip-emoji">${p.emoji}</span><span class="chip-name">${esc(p[S.lang].name)}</span></button>`).join('');
      el.rescueChips.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => onRescuePick(b.dataset.place)));
    }
    el.rescue.classList.remove('hidden');
    speakSafe(t('play.rescueTitle'), S.lang, { tag: 'rescue' });
  }
  function onRescuePick(placeId) {
    if (!S.mission) return;
    const step = S.mission.steps[S.stepIndex];
    if (placeId === step.place) {
      store.recordRescue(S.mission.id); sfx.sfxPop(); hideRescue(); S.failCount = 0;
      elapsedListenWalk(step.place);
    } else {
      const other = PLACE_MAP[placeId];
      sfx.sfxSoft();
      setBubble(t('play.whichOne', { other: other[S.lang].name }), 'hint');
    }
  }

  // ================= 모드 B: 🎤 말로 시키기 (명령 입력 · 실행) =================
  let cmdQueueRunning = false;
  let cmdPendingResolve = null;

  function submitCommand(rawText, source = 'key') {
    const text = String(rawText ?? el.cmdInput.value ?? '').trim();
    if (!text) { try { el.cmdInput.focus(); } catch (_) {} return; }
    el.cmdInput.value = '';
    try { el.cmdInput.blur(); } catch (_) {}
    handleCommand([text], source);
  }

  function handleCommand(alts, source = 'key') {
    if (cleaned) return;
    if (S.phase === PHASE.POPUP || S.phase === PHASE.RECEIPT || S.phase === PHASE.DONE) return;
    const list = (Array.isArray(alts) ? alts : [alts]).map(String).filter(Boolean);
    if (!list.length) return;
    stopSpeak();
    let res = null; let usedText = list[0];
    for (const txt of list) { const r = parseCommand(txt); if (r.ok) { res = r; usedText = txt; break; } if (!res) res = r; }
    if (res && res.notes && res.notes.some((n) => n.type === 'noSuchItem')) {
      const n = res.notes.find((x) => x.type === 'noSuchItem');
      const place = PLACE_MAP[n.placeId];
      const itemNm = getLang() === 'ko' ? n.itemKo : (n.itemEn || n.itemKo);
      const msg = n.sug
        ? t('play.noSuchItem', { place: uiPlace(place), item: itemNm, emoji: PLACE_MAP[n.sug.placeId].emoji, sug: uiPlace(PLACE_MAP[n.sug.placeId]) })
        : t('play.noSuchItemPlain', { place: uiPlace(place), item: itemNm });
      setBubble(msg, 'hint', 6000);
      speakSafe(msg, S.lang, { tag: 'nosuch' });
      store.recordFail(S.mission ? S.mission.id : null);
      S.cmdFailCount = (S.cmdFailCount || 0) + 1; S.failCount = (S.failCount || 0) + 1;
      updateMissionCard();
      if (S.cmdFailCount >= 2) showRescue();
      return;
    }
    if (!res || !res.ok) {
      store.recordFail(S.mission ? S.mission.id : null);
      S.cmdFailCount = (S.cmdFailCount || 0) + 1; S.failCount = (S.failCount || 0) + 1;
      sfx.sfxSoft();
      setBubble(`${t('play.cmdUnknown')} (${usedText})`, 'hint', 6000);
      updateMissionCard();
      if (S.cmdFailCount >= 2) showRescue();
      return;
    }
    S.cmdFailCount = 0; S.failCount = 0; hideRescue();
    store.logCommand({ text: usedText, lang: S.lang, mode: source === 'voice' ? 'voice' : 'key', ok: true, placeId: res.actions[0] && res.actions[0].placeId ? res.actions[0].placeId : null });
    runCmdActions(res.actions, usedText, source);
  }

  async function waitForArrive() { return new Promise((resolve) => { cmdPendingResolve = resolve; }); }
  function settleArrive() { if (cmdPendingResolve) { const f = cmdPendingResolve; cmdPendingResolve = null; f(); } }

  async function runCmdActions(actions, text, source) {
    if (cmdQueueRunning) return;
    cmdQueueRunning = true;
    try {
      for (const act of actions) {
        if (cleaned) break;
        if (act.type === 'stop') { stopAutoWalk(); setBubble(t('play.cmdStop'), 'info', 1800); sfx.sfxTap(); continue; }
        if (act.type === 'dir') { await runDirAction(act.dir); continue; }
        if (act.type === 'place') {
          const place = PLACE_MAP[act.placeId];
          stopSpeak(); setBubble(t('play.cmdGoing', { place: place[S.lang].name }), 'info', 9000);
          updateNavToPlace(place);
          // 1) 걸어가기
          const arrived = await walkAvatarTo(act.placeId);
          if (cleaned) break;
          if (!arrived) continue;
          if (avatar) { const pos = town ? town.posOf(act.placeId) : null; if (pos) avatar.faceTo(pos.x, pos.z); }
          setBubble('');
          // 2) 행동 실행
          if (!act.auto) { openShopPopup(act.placeId, { fromCommand: true, source }); return; }
          executeAutoCommand(act.placeId, act.auto, text, source);
          return; // 영수증/팝업으로 이어짐 — 남은 동작은 다음 명령에서
        }
      }
    } finally { cmdQueueRunning = false; }
  }

  function updateNavToPlace(place) {
    el.nav.classList.remove('is-done');
    el.navText.textContent = t('play.navWalk', { place: uiPlace(place) });
  }

  function stopAutoWalk() {
    if (avatar && avatar.isMoving) avatar.cancelWalk();
    clearTimeout(walk2dTimer);
    S.phase = PHASE.GO; setBubble(''); updateNav();
  }

  function walkAvatarTo(placeId) {
    return new Promise((resolve) => {
      const p = PLACE_MAP[placeId];
      if (S.use2d || !town) {
        S.phase = PHASE.WALK; updateNav();
        const fp = frontPos(p);
        if (Math.hypot(av2d.x - fp.x, av2d.z - fp.z) < 2.0) { S.phase = PHASE.GO; resolve(true); return; }
        board.walkToPoint(fp.x, fp.z, { onArrive: () => { if (cleaned) { resolve(false); return; } S.phase = PHASE.GO; resolve(true); } });
        return;
      }
      const fp = town.frontOf(placeId);
      const from = { x: avatar.position.x, z: avatar.position.z };
      if (Math.hypot(fp.x - from.x, fp.z - from.z) < 2.0) { S.phase = PHASE.GO; resolve(true); return; }
      const pts = pathAroundFountain(from, fp).map((pt) => ({ x: pt.x, y: 0, z: pt.z }));
      S.phase = PHASE.WALK; el.nearCta.hidden = true; updateNav();
      avatar.walkPath(pts, { speed: S.slow ? 5.0 : 6.0, onArrive: () => { if (cleaned) { resolve(false); return; } S.phase = PHASE.GO; resolve(true); } });
    });
  }

  async function runDirAction(dir) {
    const labels = { left: t('play.dir.left'), right: t('play.dir.right'), forward: t('play.dir.forward'), back: t('play.dir.back') };
    setBubble(t('play.cmdDir', { dir: labels[dir] || dir }), 'info', 1800);
    sfx.sfxTap();
    const yaw = (town && town.cam) ? town.cam.yaw : 0;
    const fx = -Math.sin(yaw); const fz = -Math.cos(yaw); const rx = Math.cos(yaw); const rz = -Math.sin(yaw);
    let dx = 0; let dz = 0;
    if (dir === 'forward') { dx = fx; dz = fz; } else if (dir === 'back') { dx = -fx; dz = -fz; } else if (dir === 'left') { dx = -rx; dz = -rz; } else if (dir === 'right') { dx = rx; dz = rz; }
    const dist = 3.6;
    if (S.use2d || !town) {
      const nx = Math.max(-24, Math.min(24, av2d.x + dx * dist)); const nz = Math.max(-24, Math.min(24, av2d.z + dz * dist));
      if (Math.hypot(nx, nz) < 4.6) return;
      await new Promise((res) => board.walkToPoint(nx, nz, { onArrive: res }));
      return;
    }
    const from = { x: avatar.position.x, z: avatar.position.z };
    const c = town.collide(from.x, from.z, from.x + dx * dist, from.z + dz * dist);
    await new Promise((res) => avatar.walkPath([{ x: c.x, y: 0, z: c.z }], { speed: S.slow ? 4.4 : 5.2, onArrive: res }));
  }

  function executeAutoCommand(placeId, auto, text, source) {
    const step = S.mission ? S.mission.steps[S.stepIndex] : null;
    const match = !!(step && step.place === placeId && opMatchesStep(auto, step));
    const mode = source === 'voice' ? 'voice' : 'key';
    if (match) {
      sfx.sfxCorrect();
      finishStep(step, { mode, text, missionMatch: true });
      return;
    }
    // 자유 명령 → 그 상품/서비스로 영수증 발급
    const st = {
      place: placeId, kind: auto.kind || 'buy',
      items: (auto.items || []).map(([id, q]) => [id, q]),
      size: auto.size || (placeId === 'shoes' ? '260' : undefined),
      seat: auto.seat || ((auto.kind || 'buy') === 'ticket' ? 'C3' : undefined),
      symptom: auto.symptom || (auto.kind === 'hospital' ? 'headache' : undefined),
      route: auto.route || (auto.kind === 'bus' ? '100' : undefined),
    };
    sfx.sfxCorrect();
    finishStep(st, { mode, text, missionMatch: false });
  }

  // ================= 상품 선택 · 대화 팝업 =================
  function currentStepAtPlace(placeId) {
    if (!S.mission) return null;
    const step = S.mission.steps[S.stepIndex];
    return step && step.place === placeId ? step : null;
  }

  function openShopPopup(placeId, { fromCommand = false, source = 'click' } = {}) {
    const place = PLACE_MAP[placeId];
    S.phase = PHASE.POPUP;
    S.autoWalk = null;
    el.nearCta.hidden = true;
    S.popup = {
      placeId, fromCommand, source,
      step: currentStepAtPlace(placeId),
      sel: { qty: new Map(), size: null, seat: null, symptom: null, route: null, ticketQty: 1, movie: 0 },
    };
    renderShopPopup();
    el.shop.classList.remove('hidden');
    sfx.sfxPop();
    setTimeout(() => { if (!cleaned) speakSafe(place[S.lang].shopLine, S.lang, { rate: S.slow ? 0.85 : 1.0, tag: 'shop' }); }, 120);
  }

  function closeShopPopup() {
    el.shop.classList.add('hidden'); el.shop.innerHTML = '';
    S.popup = null;
    if (S.phase === PHASE.POPUP) {
      S.phase = PHASE.GO;
      updateNav();
      // 가게 앞에 그대로 서 있으면 다시 [👆 클릭하세요]
      if (S.use2d) checkProximity2D(); else checkProximity();
    }
  }

  function selSummary(sel, place) {
    const its = [...sel.qty.entries()].filter(([, q]) => q > 0);
    return { count: its.reduce((n, [, q]) => n + q, 0), total: its.reduce((n, [id, q]) => n + (ITEMS[id]?.price || 0) * q, 0) };
  }

  function renderShopPopup() {
    const P = S.popup; if (!P) return;
    const place = PLACE_MAP[P.placeId];
    const sel = P.sel;
    const kind = place.kind;
    const step = P.step;
    const sum = selSummary(sel, place);
    const title = kind === 'ticket' ? t('pop.ticketBtn') : kind === 'hospital' ? t('pop.hospitalBtn') : kind === 'bus' ? t('pop.busBtn') : (place.ko.verb === '주문하기' ? t('pop.orderBtn') : t('pop.buyBtn'));
    let body = '';

    if (kind === 'buy') {
      const grid = place.items.map((id) => {
        const it = ITEMS[id]; const q = sel.qty.get(id) || 0;
        return `<div class="sp-item ${q > 0 ? 'on' : ''}" data-item="${id}">
          <button type="button" class="sp-main" data-item-add="${id}">
            <span class="sp-emoji">${it.emoji}</span>
            <span class="sp-name">${esc(it[S.lang].name || it[S.lang])}</span>
            <span class="sp-price">${won(it.price)}</span>
          </button>
          ${q > 0 ? `<div class="sp-qty"><button type="button" class="sp-qbtn" data-qminus="${id}" aria-label="minus">−</button><b>${q}</b><button type="button" class="sp-qbtn" data-qplus="${id}" aria-label="plus">+</button></div>` : ''}
        </div>`;
      }).join('');
      body = `<div class="shop-sub">${esc(t('pop.selectHint'))}</div><div class="shop-grid">${grid}</div>`;
      if (P.placeId === 'shoes') {
        body += `<div class="shop-sub">${esc(t('pop.selectSize'))}</div><div class="size-row">${SHOE_SIZES.map((sz) => `<button type="button" class="size-btn ${sel.size === sz ? 'on' : ''}" data-size="${sz}">${sz}</button>`).join('')}</div>`;
      }
      body += `<div class="shop-total"><span>${esc(t('pop.total'))}</span><b id="shop-total">${won(sum.total)}</b></div>`;
    } else if (kind === 'cinema') {
      const q = sel.ticketQty;
      body += `<div class="shop-sub">🎬 ${S.lang === 'en' ? 'Movie' : '영화'}</div><div class="movie-row">${MOVIES.map((m, i) => `<button type="button" class="movie-btn ${sel.movie === i ? 'on' : ''}" data-movie="${i}"><span>${m.emoji}</span><b>${esc(m[S.lang])}</b></button>`).join('')}</div>`;
      body += `<div class="shop-sub">${esc(t('pop.ticketsN'))}</div><div class="tq-row"><button type="button" class="sp-qbtn" data-tqminus>−</button><b>${q}</b><button type="button" class="sp-qbtn" data-tqplus>+</button></div>`;
      body += `<div class="shop-sub">${esc(t('pop.selectSeat'))}</div><div class="seat-grid">${CINEMA_SEATS.map((st) => `<button type="button" class="seat-btn ${sel.seat === st ? 'on' : ''}" data-seat="${st}">${st}</button>`).join('')}</div>`;
      body += `<div class="shop-total"><span>${esc(t('pop.total'))}</span><b id="shop-total">${won(ITEMS.ticket.price * q)}</b></div>`;
      body += `<div class="shop-sub">🍿 ${S.lang === 'en' ? 'Also grab popcorn?' : '팝콘도 살까요?'}</div><div class="shop-grid shop-grid-extra">${['popcorn', 'soda'].map((id) => { const it = ITEMS[id]; const qq = sel.qty.get(id) || 0; return `<div class="sp-item ${qq > 0 ? 'on' : ''}"><button type="button" class="sp-main" data-item-add="${id}"><span class="sp-emoji">${it.emoji}</span><span class="sp-name">${esc(it[S.lang] || it.ko)}</span><span class="sp-price">${won(it.price)}</span></button>${qq > 0 ? `<div class="sp-qty"><button type="button" class="sp-qbtn" data-qminus="${id}">−</button><b>${qq}</b><button type="button" class="sp-qbtn" data-qplus="${id}">+</button></div>` : ''}</div>`; }).join('')}</div>`;
      body += `<div class="shop-total"><span>${esc(t('pop.total'))}</span><b id="shop-total">${won(ITEMS.ticket.price * q + sum.total)}</b></div>`;
    } else if (kind === 'hospital') {
      body = `<div class="shop-sub">${esc(t('pop.selectSymptom'))}</div><div class="sym-grid">${Object.values(SYMPTOMS).map((sy) => `<button type="button" class="sym-btn ${sel.symptom === sy.id ? 'on' : ''}" data-symptom="${sy.id}"><span class="sym-emoji">${sy.emoji}</span><b>${esc(sy[S.lang])}</b></button>`).join('')}</div>`;
    } else if (kind === 'bus') {
      body = `<div class="shop-sub">${esc(t('pop.selectRoute'))}</div><div class="route-grid">${Object.values(BUS_ROUTES).map((r) => `<button type="button" class="route-btn ${sel.route === r.id ? 'on' : ''}" data-route="${r.id}"><span class="route-no">${r.emoji} ${r.no}</span><b>${esc(S.lang === 'en' ? 'to ' + r.toEn : r.toKo + ' 방면')}</b></button>`).join('')}</div>`;
    }

    const reqHtml = step
      ? `<div class="shop-order"><span class="so-label">📝 ${esc(S.lang === 'en' ? 'Order' : '주문서')}</span><b>${esc(stepRequirement(step, S.lang))}</b><button type="button" class="so-say" data-shop-listen aria-label="listen">🔊</button></div>`
      : '';
    const ctaIcon = kind === 'ticket' ? '🎫' : kind === 'hospital' ? '🩺' : kind === 'bus' ? '💳' : (place.ko.verb === '주문하기' ? '🙋' : '🧾');
    const ctaText = kind === 'ticket' ? t('pop.ticketBtn').replace('🎫 ', '') : kind === 'hospital' ? t('pop.hospitalBtn').replace('🩺 ', '') : kind === 'bus' ? t('pop.busBtn').replace('💳 ', '') : (place.ko.verb === '주문하기' ? t('pop.orderBtn').replace('🙋 ', '') : t('pop.buyBtn').replace('🧾 ', ''));
    const shopLine = place[S.lang].shopLine;

    el.shop.innerHTML = `
      <div class="shop-card" role="dialog" aria-modal="true" aria-label="${esc(place[S.lang].name)}">
        <div class="shop-head" style="--c:${place.accent}">
          <span class="shop-emoji">${place.emoji}</span>
          <div class="shop-title"><b>${esc(place[S.lang].name)}</b><small>${esc(place[S.lang === 'ko' ? 'en' : 'ko'].name)}</small></div>
          <button type="button" class="shop-close" data-shop-close aria-label="${esc(t('common.close'))}">${ICON_X}</button>
        </div>
        <div class="shop-line"><button type="button" class="shop-say" data-shop-line aria-label="listen">🔊</button><span>${esc(shopLine)}</span></div>
        ${reqHtml}
        <div class="shop-body">${body}</div>
        <div class="shop-hint" id="shop-hint" role="alert"></div>
        <div class="shop-foot">
          <button type="button" class="btn btn-hero btn-xl shop-cta" id="shop-cta" data-shop-cta><b>${ctaIcon} ${esc(ctaText)}</b></button>
        </div>
      </div>`;
    bindShopEvents();
  }

  function bindShopEvents() {
    const card = el.shop.querySelector('.shop-card'); if (!card) return;
    card.addEventListener('click', (e) => {
      const P = S.popup; if (!P) return;
      const place = PLACE_MAP[P.placeId]; const sel = P.sel;
      const tEl = e.target;
      const closeB = tEl.closest('[data-shop-close]');
      if (closeB) { sfx.sfxTap(); closeShopPopup(); return; }
      if (tEl.closest('[data-shop-line]')) { sfx.sfxTap(); speakSafe(place[S.lang].shopLine, S.lang, { rate: S.slow ? 0.85 : 1 }); return; }
      if (tEl.closest('[data-shop-listen]')) { sfx.sfxTap(); if (P.step) speakSafe(stepSay(P.step, S.lang), S.lang, { rate: S.slow ? 0.8 : 1 }); return; }
      if (tEl.closest('[data-shop-cta]')) { onShopCta(); return; }
      const add = tEl.closest('[data-item-add]');
      if (add) {
        const id = add.dataset.itemAdd;
        sel.qty.set(id, Math.min(9, (sel.qty.get(id) || 0) + 1));
        sfx.sfxTap(); keepScroll(() => renderShopPopup()); return;
      }
      const qp = tEl.closest('[data-qplus]'); if (qp) { const id = qp.dataset.qplus; sel.qty.set(id, Math.min(9, (sel.qty.get(id) || 0) + 1)); sfx.sfxTap(); keepScroll(() => renderShopPopup()); return; }
      const qm = tEl.closest('[data-qminus]'); if (qm) { const id = qm.dataset.qminus; sel.qty.set(id, Math.max(0, (sel.qty.get(id) || 0) - 1)); sfx.sfxTap(); keepScroll(() => renderShopPopup()); return; }
      const sz = tEl.closest('[data-size]'); if (sz) { sel.size = sel.size === sz.dataset.size ? null : sz.dataset.size; sfx.sfxTap(); keepScroll(() => renderShopPopup()); return; }
      const st = tEl.closest('[data-seat]'); if (st) { sel.seat = sel.seat === st.dataset.seat ? null : st.dataset.seat; sfx.sfxTap(); keepScroll(() => renderShopPopup()); return; }
      const mv = tEl.closest('[data-movie]'); if (mv) { sel.movie = Number(mv.dataset.movie) || 0; sfx.sfxTap(); keepScroll(() => renderShopPopup()); return; }
      if (tEl.closest('[data-tqplus]')) { sel.ticketQty = Math.min(6, sel.ticketQty + 1); sfx.sfxTap(); keepScroll(() => renderShopPopup()); return; }
      if (tEl.closest('[data-tqminus]')) { sel.ticketQty = Math.max(1, sel.ticketQty - 1); sfx.sfxTap(); keepScroll(() => renderShopPopup()); return; }
      const sy = tEl.closest('[data-symptom]'); if (sy) { sel.symptom = sel.symptom === sy.dataset.symptom ? null : sy.dataset.symptom; sfx.sfxTap(); keepScroll(() => renderShopPopup()); return; }
      const rt = tEl.closest('[data-route]'); if (rt) { sel.route = sel.route === rt.dataset.route ? null : rt.dataset.route; sfx.sfxTap(); keepScroll(() => renderShopPopup()); return; }
    });
  }
  function keepScroll(fn) {
    const body = el.shop.querySelector('.shop-body'); const sc = body ? body.scrollTop : 0;
    fn();
    const nb = el.shop.querySelector('.shop-body'); if (nb) nb.scrollTop = sc;
  }
  function shopHint(msg) {
    const h = el.shop.querySelector('#shop-hint'); if (!h) return;
    h.textContent = msg; h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop');
    sfx.sfxSoft();
  }

  function validatePopup() {
    const P = S.popup; const place = PLACE_MAP[P.placeId]; const sel = P.sel; const step = P.step;
    const kind = place.kind;
    if (kind === 'buy') {
      if (!step) {
        if (selSummary(sel, place).count === 0) return { ok: false, hint: t('pop.needItems') };
        if (P.placeId === 'shoes' && !sel.size) return { ok: false, hint: t('pop.needSize') };
        return { ok: true };
      }
      if (selSummary(sel, place).count === 0) return { ok: false, hint: t('pop.needItems') };
      const req = step.items || [];
      for (const [id, qty] of req) {
        const got = sel.qty.get(id) || 0;
        const it = ITEMS[id];
        if (got === 0) return { ok: false, hint: t('pop.wrongMissing', { item: `${it.emoji} ${it[S.lang] || it.ko}` }) };
        if (got !== qty) return { ok: false, hint: t('pop.wrongQty', { item: `${it.emoji} ${it[S.lang] || it.ko}`, n: qty }) };
      }
      for (const [id, got] of sel.qty) {
        if (got > 0 && !req.some(([rid]) => rid === id)) {
          const it = ITEMS[id];
          return { ok: false, hint: t('pop.wrongExtra', { item: `${it.emoji} ${it[S.lang] || it.ko}` }) };
        }
      }
      if (P.placeId === 'shoes') {
        if (!sel.size) return { ok: false, hint: t('pop.needSize') };
        if (step.size && sel.size !== step.size) return { ok: false, hint: t('pop.wrongSize', { size: step.size }) };
      }
      return { ok: true };
    }
    if (kind === 'cinema') {
      const qty = sel.ticketQty;
      if (step && step.kind === 'buy') {
        // 영화관에서 팝콘·콜라만 사는 단계 (영화표 없이)
        if (selSummary(sel, place).count === 0) return { ok: false, hint: t('pop.needItems') };
        for (const [id, need] of step.items || []) {
          const got = sel.qty.get(id) || 0; const it = ITEMS[id];
          if (got === 0) return { ok: false, hint: t('pop.wrongMissing', { item: `${it.emoji} ${it[S.lang] || it.ko}` }) };
          if (got !== need) return { ok: false, hint: t('pop.wrongQty', { item: `${it.emoji} ${it[S.lang] || it.ko}`, n: need }) };
        }
        for (const [id, got] of sel.qty) {
          if (got > 0 && !(step.items || []).some(([rid]) => rid === id)) {
            const it = ITEMS[id];
            return { ok: false, hint: t('pop.wrongExtra', { item: `${it.emoji} ${it[S.lang] || it.ko}` }) };
          }
        }
        return { ok: true };
      }
      if (!sel.seat) return { ok: false, hint: t('pop.needSeat') };
      if (step && step.kind === 'ticket') {
        if (qty !== step.items[0][1]) return { ok: false, hint: t('pop.wrongQty', { item: '🎫 ' + (ITEMS.ticket[S.lang] || ITEMS.ticket.ko), n: step.items[0][1] }) };
        if (sel.seat !== step.seat) return { ok: false, hint: t('pop.wrongSeat', { seat: step.seat }) };
      }
      return { ok: true };
    }
    if (kind === 'hospital') {
      if (!sel.symptom) return { ok: false, hint: t('pop.needSymptom') };
      if (step && sel.symptom !== step.symptom) { const sy = SYMPTOMS[step.symptom]; return { ok: false, hint: t('pop.wrongSymptom', { symptom: sy[S.lang] || sy.ko }) }; }
      return { ok: true };
    }
    if (kind === 'bus') {
      if (!sel.route) return { ok: false, hint: t('pop.needRoute') };
      if (step && sel.route !== step.route) return { ok: false, hint: t('pop.wrongRoute', { route: step.route }) };
      return { ok: true };
    }
    return { ok: true };
  }

  function stepFromPopupSel() {
    const P = S.popup; const place = PLACE_MAP[P.placeId]; const sel = P.sel;
    const kind = place.kind;
    const qtyList = [...sel.qty.entries()].filter(([, q]) => q > 0);
    if (kind === 'cinema') {
      const st = { place: 'cinema', kind: 'ticket', items: [['ticket', sel.ticketQty]], seat: sel.seat, movie: sel.movie };
      if (qtyList.length) st.extraItems = qtyList;
      return st;
    }
    if (kind === 'hospital') return { place: 'hospital', kind: 'hospital', items: [['prescription', 1]], symptom: sel.symptom };
    if (kind === 'bus') return { place: 'bus', kind: 'bus', items: [['busTicket', 1]], route: sel.route };
    return { place: P.placeId, kind: 'buy', items: qtyList, size: P.placeId === 'shoes' ? (sel.size || '260') : undefined };
  }

  function onShopCta() {
    const P = S.popup; if (!P) return;
    const v = validatePopup();
    if (!v.ok) { shopHint(v.hint); speakSafe(v.hint, S.lang, { rate: S.slow ? 0.85 : 1.0, tag: 'hint' }); return; }
    const step = P.step || stepFromPopupSel();
    // 영화관에서 팝콘/콜라를 함께 골랐으면 영수증에 반영
    if (P.step && PLACE_MAP[P.placeId].kind === 'cinema') {
      const extra = [...P.sel.qty.entries()].filter(([, q]) => q > 0);
      const merged = [...P.step.items.map(([id, q]) => [id, q])];
      extra.forEach(([id, q]) => { if (!merged.some(([mid]) => mid === id)) merged.push([id, q]); });
      step.items = merged;
    }
    const mode = P.fromCommand ? (P.source === 'voice' ? 'voice' : 'key') : 'click';
    const text = stepRequirement(step, S.lang);
    el.shop.classList.add('hidden'); el.shop.innerHTML = ''; S.popup = null;
    sfx.sfxCorrect();
    finishStep(step, { mode, text, missionMatch: !!P.step });
  }

  // ================= 단계 완료 → 영수증 카드 =================
  function finishStep(step, { mode = 'click', text = '', missionMatch = false } = {}) {
    if (!S.mission) return;
    const mission = S.mission;
    const isLast = S.stepIndex === mission.steps.length - 1;
    const receipt = store.completeStep({ missionId: missionMatch ? mission.id : null, stepIndex: S.stepIndex, step, lang: S.lang, mode, text });
    let missionJustDone = false; let allDone = false;
    if (missionMatch && isLast) {
      store.completeMission(mission.id, { lang: S.lang, mode });
      missionJustDone = true;
      allDone = store.isAllDone(MISSIONS, store.loadState());
    }
    S.phase = PHASE.RECEIPT;
    el.nearCta.hidden = true; hideRescue(); setBubble('');
    if (town) town.celebrate(step.place);
    if (board) board.celebrate(step.place);
    if (avatar && !avatar.isMoving) avatar.play('celebrate');
    try { sfx.sfxFanfare(); } catch (_) {}
    setTimeout(() => { if (!cleaned) { try { sfx.sfxCoins(); } catch (_) {} } }, 260);
    updateHudCounts();
    updateNav();
    renderPanel();
    renderReceiptCard(receipt, { missionMatch, isLast, missionJustDone, allDone, mode });
  }

  function receiptKicker(r) {
    if (r.kind === 'ticket') return t('rc.kickerTicket');
    if (r.kind === 'bus') return t('rc.kickerBus');
    if (r.kind === 'hospital') return t('rc.kickerHosp');
    return t('rc.kicker');
  }

  function renderReceiptCard(r, { missionMatch, isLast, missionJustDone, allDone, mode }) {
    const place = PLACE_MAP[r.placeId];
    const other = S.lang === 'ko' ? 'en' : 'ko';
    const lines = (r.lines || []).map((l) => `<div class="rc-line"><span class="rcl-emoji">${l.emoji || '•'}</span><span class="rcl-name">${esc(l.ko)} <small>${esc(l.en)}</small></span><span class="rcl-qty">×${l.qty}</span><span class="rcl-price">${won((l.price || 0) * l.qty)}</span></div>`).join('');
    const meta = [
      r.seat ? `💺 ${S.lang === 'en' ? 'Seat' : '좌석'} ${esc(r.seat)}` : '',
      r.size ? `📏 ${esc(r.size)}` : '',
      r.route ? `🚌 ${esc(r.route)}${S.lang === 'en' ? '' : '번'}` : '',
      r.symptom && SYMPTOMS[r.symptom] ? `${SYMPTOMS[r.symptom].emoji} ${esc(SYMPTOMS[r.symptom][S.lang] || SYMPTOMS[r.symptom].ko)}` : '',
    ].filter(Boolean).map((x) => `<span>${x}</span>`).join('');
    let primary = '';
    if (allDone) primary = `<button type="button" class="btn btn-hero btn-xl" data-rc="complete">${esc(t('rc.allDoneTitle'))}</button>`;
    else if (missionMatch && !isLast) primary = `<button type="button" class="btn btn-hero btn-xl" data-rc="nextstep">${esc(t('rc.next'))}</button>`;
    else if (missionJustDone) primary = `<button type="button" class="btn btn-hero btn-xl" data-rc="nextmission">${esc(t('rc.nextMission'))}</button>`;
    else primary = `<button type="button" class="btn btn-hero btn-xl" data-rc="resume">${esc(t('common.ok'))}</button>`;

    const badge = missionMatch
      ? (missionJustDone ? t('rc.missionDone') : t('rc.stepDone', { i: S.stepIndex + 1, n: S.mission.steps.length }))
      : t('play.modeCommand');
    el.receipt.innerHTML = `
      <div class="rc-inner" style="--c:${place.accent}">
        <button type="button" class="fc-x" data-rc="close" aria-label="${esc(t('common.close'))}">${ICON_X}</button>
        <div class="rc-kicker">${esc(receiptKicker(r))} <span class="rc-badge">${esc(badge)}</span></div>
        <div class="rc-shop"><span class="rc-shop-emoji">${place.emoji}</span><b>${esc(r.titleKo)}</b><small>${esc(r.titleEn)}</small></div>
        <div class="rc-paper">
          <div class="rc-paper-top"><span>#${esc(r.no)}</span><span>${esc(new Date(r.ts).toLocaleString(dateLoc()))}</span></div>
          <div class="rc-lines">${lines}</div>
          ${meta ? `<div class="rc-extra">${meta}</div>` : ''}
          ${r.total ? `<div class="rc-total"><span>${esc(t('rc.total'))}</span><b>${won(r.total)}</b></div>` : ''}
          <div class="rc-bar" aria-hidden="true"></div>
        </div>
        <div class="rc-echo">
          <div class="rc-sentence main"><span class="rc-flag">${S.lang === 'en' ? '🇺🇸' : '🇰🇷'}</span><b>${esc(S.lang === 'en' ? r.en : r.ko)}</b><button type="button" class="rc-say" data-rc-say="main">🔊</button></div>
          <div class="rc-sentence"><span class="rc-flag">${other === 'en' ? '🇺🇸' : '🇰🇷'}</span><b>${esc(other === 'en' ? r.en : r.ko)}</b><button type="button" class="rc-say" data-rc-say="other">🔊</button></div>
        </div>
        <div class="rc-actions">
          ${primary}
          <a class="btn btn-white" href="#/bag">${esc(t('rc.openBag'))}</a>
        </div>
        <div class="rc-note">${esc(t('rc.saved'))}</div>
      </div>`;
    el.receipt.classList.remove('hidden');
    const play = (which) => {
      sfx.sfxTap();
      if (which === 'main') speakSafe(S.lang === 'en' ? r.en : r.ko, S.lang, { rate: S.slow ? 0.8 : 1.0, tag: 'receipt' });
      else speakSafe(other === 'en' ? r.en : r.ko, other, { rate: S.slow ? 0.8 : 1.0, tag: 'receipt-other' });
    };
    el.receipt.querySelectorAll('[data-rc-say]').forEach((b) => b.addEventListener('click', () => play(b.dataset.rcSay)));
    el.receipt.querySelectorAll('[data-rc]').forEach((b) => b.addEventListener('click', () => {
      const act = b.dataset.rc;
      sfx.sfxTap();
      if (act === 'nextstep') { nextStep(); return; }
      if (act === 'nextmission') { startRound(); return; }
      if (act === 'complete') { el.receipt.classList.add('hidden'); el.receipt.innerHTML = ''; showComplete(); return; }
      // resume / close
      el.receipt.classList.add('hidden'); el.receipt.innerHTML = '';
      S.phase = PHASE.GO; S.failCount = 0; S.cmdFailCount = 0;
      if (S.mission) { const place = PLACE_MAP[S.mission.steps[S.stepIndex].place]; if (town) town.setTarget(place.id); if (board) board.setTarget(place.id); }
      updateAll();
      if (allDone) showComplete();
      else if (S.use2d) setTimeout(checkProximity2D, 60); else setTimeout(checkProximity, 60);
    }));
    // 자동으로 문장 읽어 주기 (학습 언어)
    setTimeout(() => { if (!cleaned) speakSafe(S.lang === 'en' ? r.en : r.ko, S.lang, { rate: S.slow ? 0.8 : 1.0, tag: 'receipt-auto' }); }, 500);
  }

  // ================= 완주 축하 팝업 =================
  let completeModalOpen = false;
  function completeInnerHtml() {
    return `
      <div class="cp-emoji" aria-hidden="true">🏆🎉</div>
      <div class="fc-kicker">${esc(t('rc.allDoneKicker'))}</div>
      <h2 class="fc-name">${esc(t('rc.allDoneTitle'))}</h2>
      <p class="fc-desc">${esc(t('rc.allDoneSub'))}</p>
      <div class="cp-actions">
        <button type="button" class="btn btn-hero btn-xl" data-cp="retry">${esc(t('rc.retry'))}</button>
        <a class="btn btn-white btn-xl" href="#/bag">${esc(t('rc.openBag'))}</a>
      </div>
      <div class="fc-note">${esc(t('rc.retryNote'))}</div>`;
  }
  function bindCompleteButtons(scope) {
    if (!scope) return;
    scope.querySelectorAll('[data-cp="retry"]').forEach((b) => b.addEventListener('click', () => {
      closeCompletePopup(); sfx.sfxTap(); startRetry();
    }));
  }
  function renderCompleteCard() {
    el.completeCard.innerHTML = `<div class="fc-inner cp-inner">${completeInnerHtml()}<div class="fc-actions"><a class="btn btn-white" href="#/bag">${esc(t('nav.bag'))}</a></div></div>`;
    el.completeCard.classList.remove('hidden');
    bindCompleteButtons(el.completeCard);
  }
  function openCompletePopup() {
    openModal(`<div class="cp-modal">${completeInnerHtml()}</div>`, { cls: 'complete-modal' });
    const mr = document.getElementById('modal-root');
    if (mr) { mr.onclick = null; bindCompleteButtons(mr); }
    completeModalOpen = true;
  }
  function closeCompletePopup() {
    if (!completeModalOpen) return;
    completeModalOpen = false;
    try { closeModal(); } catch (_) {}
    renderCompleteCard();
  }
  const onCompleteKey = (e) => { if ((e.key === 'Escape' || e.key === 'Esc') && completeModalOpen) closeCompletePopup(); };
  window.addEventListener('keydown', onCompleteKey);
  cleanups.push(() => window.removeEventListener('keydown', onCompleteKey));

  function showComplete() {
    S.phase = PHASE.DONE;
    el.page.classList.add('is-done');
    el.nearCta.hidden = true; hideRescue(); setBubble('');
    el.receipt.classList.add('hidden'); el.receipt.innerHTML = '';
    el.shop.classList.add('hidden'); el.shop.innerHTML = '';
    if (town) town.setTarget(null);
    if (board) board.setTarget(null);
    updateHudCounts();
    updateNav();
    openCompletePopup();
    try { sfx.sfxFanfare(); } catch (_) {}
    speakSafe(tFor(S.lang, 'rc.allDoneSub'), S.lang, { tag: 'complete' });
  }

  function startRetry() {
    store.resetChallenge();
    S.round = 0; S.lastMissionId = null; S.stepIndex = 0; S.mission = null; S.freeRoam = false;
    el.completeCard.classList.add('hidden'); el.completeCard.innerHTML = '';
    el.page.classList.remove('is-done');
    toast(t('rc.retryToast'), 2200);
    if (town) town.burst(0, 4.4, 0, 70);
    startRound();
  }

  // ================= 언어 · 천천히 · 모드 전환 =================
  function setLearningLang(lang) {
    const v = store.setLearningLang(lang);
    if (v === S.lang) return;
    S.lang = v;
    stopSpeak();
    updateLangUi(); updateModeUi(); updateMissionCard(); updateNav(); renderQuickChips(); renderPanel();
    if (S.popup) renderShopPopup();
    if (S.phase === PHASE.RECEIPT && S.mission) { /* 카드 문장은 다시 그리지 않아도 됨 */ }
    if (S.phase === PHASE.GO || S.phase === PHASE.DOOR) { speakSafe(missionListenText(), S.lang, { tag: 'mission-lang' }); if (avatar && !avatar.isMoving) avatar.play('listening' in {} ? 'idle' : 'listen'); }
    toast(S.lang === 'en' ? t('toast.learnEn') : t('toast.learnKo'), 1800);
  }
  function toggleSlow() {
    S.slow = store.setSlowMode(!S.slow);
    updateSlowUi(); sfx.sfxTap();
    toast(S.slow ? t('play.slowOn') : t('play.slowOff'), 1500);
    renderPanel();
  }
  function setPlayMode(mode) {
    const v = mode === 'command' ? 'command' : 'listen';
    if (v === S.playMode) return;
    S.playMode = v;
    hideRescue(); setBubble('');
    if (v === 'command') { stopSpeak(); if (S.phase === PHASE.DOOR) { /* 말로 시키기에서도 그대로 */ } }
    updateModeUi(); updateNav(); updateMissionCard(); renderPanel();
    if (v === 'command') setTimeout(() => { try { el.cmdInput.focus(); } catch (_) {} }, 60);
    toast(v === 'command' ? t('play.modeCommand') : t('play.modeListen'), 1400);
  }
  function renderCmdChips() {
    const chips = quickCommands(S.lang);
    el.cmdChips.innerHTML = chips.map((c) => `<button type="button" class="vcmd-chip" data-cmd="${esc(c.text)}"><span aria-hidden="true">${c.emoji}</span> ${esc(c.label)}</button>`).join('');
    el.cmdChips.querySelectorAll('.vcmd-chip').forEach((b) => b.addEventListener('click', () => {
      try { b.blur(); } catch (_) {}
      el.cmdInput.value = b.dataset.cmd; submitCommand(b.dataset.cmd, 'key');
    }));
  }
  function toggleCmdMic() {
    if (!speechSupported()) { setBubble(t('play.micUnsupported'), 'hint', 4500); toast(t('play.micUnsupported'), 3000); return; }
    if (S.listeningCmd) { try { recog && recog.stop(); } catch (_) {} return; }
    stopSpeak(); sfx.sfxTap();
    recog = createRecognizer({
      lang: SPEECH_LANG[S.lang] || 'ko-KR',
      onStart: () => { S.listeningCmd = true; el.cmdMic.classList.add('listening'); setBubble(t('play.listening'), 'info', 9000); },
      onResult: (text, alts) => { const list = alts && alts.length ? alts : [text]; handleCommand(list, 'voice'); },
      onError: (code) => { if (code === 'not-allowed' || code === 'service-not-allowed' || code === 'network') setBubble(t('play.micDenied'), 'hint', 6000); else setBubble(t('play.tryAgain'), 'info'); },
      onEnd: () => { S.listeningCmd = false; el.cmdMic.classList.remove('listening'); },
    });
    if (!recog) { setBubble(t('play.micUnsupported'), 'hint'); return; }
    try { recog.start(); S.listeningCmd = true; el.cmdMic.classList.add('listening'); setBubble(t('play.listening'), 'info', 9000); } catch (_) {}
  }

  function updateAll() {
    updateNav(); updateMissionCard(); updateLangUi(); updateModeUi(); updateSlowUi(); updateHudCounts(); renderQuickChips(); renderPanel();
  }

  // ================= 이벤트 연결 =================
  el.nearCta.addEventListener('click', () => {
    if (S.phase !== PHASE.DOOR) return;
    sfx.sfxTap();
    openShopPopup(S.mission.steps[S.stepIndex].place, { fromCommand: false, source: 'click' });
  });
  el.listen.addEventListener('click', () => onListen());
  el.repeat.addEventListener('click', onRepeatMic);
  el.cmdSend.addEventListener('click', () => { try { el.cmdSend.blur(); } catch (_) {} submitCommand(el.cmdInput.value, 'key'); });
  el.cmdInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submitCommand(el.cmdInput.value, 'key'); } });
  el.cmdMic.addEventListener('click', toggleCmdMic);
  el.sound.addEventListener('click', () => { sfx.setMuted(!sfx.isMuted()); el.sound.textContent = sfx.isMuted() ? '🔇' : '🔊'; });
  root.querySelectorAll('.ll-btn').forEach((b) => b.addEventListener('click', () => setLearningLang(b.dataset.learn)));
  root.querySelectorAll('.ps-mode').forEach((b) => b.addEventListener('click', () => { try { b.blur(); } catch (_) {} setPlayMode(b.dataset.pmode); }));
  el.slow.addEventListener('click', toggleSlow);
  el.nav.addEventListener('click', () => { S.panelExpanded = !S.panelExpanded; applyPanelUi(); });
  // 플레이 화면에서도 🌐 UI 언어를 바꾸면 바로 적용 (화면을 다시 그림)
  root.querySelector('#lang-select')?.addEventListener('change', (e) => {
    const code = e.target.value;
    if (code === getLang()) return;
    setLang(code);
    if (rerender) rerender();
  });

  // ---------- 오른쪽 시선 회전 필(◀ 🔄 ▶) — 톡(≈30°) · 꾹(연속) · 🔄 정면 복귀 (20261221-ctrl1) ----------
  const ROT_SPEED = 2.1, ROT_TAP_STEP = 0.52;
  let rotHold = null;
  const camCtl = root.querySelector('#pg-camctl');
  function camObj() { return town ? town.cam : null; }
  function camYawAdd(d) { const c = camObj(); if (c) c.yaw += d; }
  function endRotHold(e) {
    if (!rotHold) return;
    if (e && e.pointerId != null && rotHold.id != null && e.pointerId !== rotHold.id) return;
    const { btn, applied, dir } = rotHold;
    rotHold = null; btn.classList.remove('active');
    if (applied < ROT_TAP_STEP) camYawAdd(dir * (ROT_TAP_STEP - applied));
  }
  camCtl?.querySelectorAll('.cam-btn').forEach((btn) => {
    const kind = btn.dataset.cam;
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    if (kind === 'reset') {
      btn.addEventListener('click', (e) => {
        e.preventDefault(); try { btn.blur(); } catch (_) {}
        camYawAdd(-(camObj() ? camObj().yaw || 0 : 0));
      });
      return;
    }
    const dir = kind === 'left' ? 1 : -1; // ◀ = 시점 왼쪽 · ▶ = 시점 오른쪽
    btn.addEventListener('pointerdown', (e) => {
      if (e.button != null && e.button > 0) return;
      e.preventDefault();
      try { btn.setPointerCapture && btn.setPointerCapture(e.pointerId); } catch (_) {}
      if (rotHold && rotHold.btn) rotHold.btn.classList.remove('active');
      rotHold = { dir, id: e.pointerId, btn, applied: 0 };
      btn.classList.add('active');
    });
    btn.addEventListener('pointerup', endRotHold);
    btn.addEventListener('pointercancel', endRotHold);
    btn.addEventListener('lostpointercapture', endRotHold);
  });

  // 방향 패드 (누르고 있으면 계속 이동 · 톡 누르면 한 걸음)
  const KDIR = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] };
  let padHold = null;
  function releasePad() { inputDir.active = false; inputDir.x = 0; inputDir.y = 0; padHold = null; root.querySelectorAll('.kp-btn.active').forEach((b) => b.classList.remove('active')); }
  root.querySelectorAll('.kp-btn').forEach((btn) => {
    const dir = btn.dataset.kdir;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (S.phase !== PHASE.GO && S.phase !== PHASE.DOOR && S.phase !== PHASE.WALK) return;
      if (isOverlayOpen()) return;
      const v = KDIR[dir]; if (!v) return;
      if (avatar && avatar.isMoving) avatar.cancelWalk();
      if (S.phase === PHASE.WALK) { S.phase = PHASE.GO; updateNav(); }
      inputDir.x = v[0]; inputDir.y = v[1]; inputDir.active = true;
      padHold = { dir, t: performance.now() };
      btn.classList.add('active');
      try { btn.setPointerCapture(e.pointerId); } catch (_) {}
      if (S.use2d) {
        const yaw = 0; const fx = -Math.sin(yaw); const fz = -Math.cos(yaw); const rx = Math.cos(yaw); const rz = -Math.sin(yaw);
        const nx = Math.max(-24, Math.min(24, av2d.x + (fx * v[1] + rx * v[0]) * 1.3)); const nz = Math.max(-24, Math.min(24, av2d.z + (fz * v[1] + rz * v[0]) * 1.3));
        if (Math.hypot(nx, nz) >= 4.5) { board.setAvatarPos(nx, nz); checkProximity2D(); } else blockedHint();
      }
    });
    const end = () => { btn.classList.remove('active'); if (padHold && padHold.dir === dir) releasePad(); };
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('pointerleave', () => { if (padHold && padHold.dir === dir) releasePad(); });
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  // 설치 버튼
  try { mountInstallButtons(root); } catch (_) {}  const installSlot = root.querySelector('.pt-install');
  if (installSlot && !installSlot.querySelector('[data-pwa-install]')) {
    installSlot.innerHTML = `<button type="button" class="pwa-install-btn pt-install-btn" id="pg-install" title="${esc(t('nav.install'))}">📲</button>`;
    installSlot.querySelector('#pg-install')?.addEventListener('click', () => triggerInstall());
  }

  // 플레이 시간 누적
  const playTimer = setInterval(() => {
    if (cleaned || document.visibilityState === 'hidden') return;
    S.playMsAcc += 5000;
    if (S.playMsAcc >= 5000) { try { store.addPlayMs(S.playMsAcc); } catch (_) {} S.playMsAcc = 0; }
  }, 5000);
  cleanups.push(() => { clearInterval(playTimer); if (S.playMsAcc > 0) { try { store.addPlayMs(S.playMsAcc); } catch (_) {} S.playMsAcc = 0; } });

  // ================= 시작 =================
  updateSlowUi(); updateLangUi(); updateModeUi(); updateHudCounts();
  if (S.use2d) {
    mount2DBoard();
    window.addEventListener('keydown', onKeyDown2D);
    cleanups.push(() => window.removeEventListener('keydown', onKeyDown2D));
  } else {
    const ok = setup3D();
    if (!ok) return () => { cleaned = true; };
  }
  applyPanelUi();
  renderCmdChips();
  startRound();

  // QA · 디버그 훅
  window.__rlPlay = {
    state: () => ({
      missionId: S.mission ? S.mission.id : null, stepIndex: S.stepIndex, steps: S.mission ? S.mission.steps.length : 0,
      phase: S.phase, playMode: S.playMode, lang: S.lang, slow: S.slow, use2d: S.use2d, round: S.round,
      failCount: S.failCount, listening: S.listening, listeningCmd: S.listeningCmd,
      doneCount: store.getDoneCount(), bagCount: store.getBagCount(),
      nearCta: !el.nearCta.hidden, popupOpen: !el.shop.classList.contains('hidden'),
      receiptOpen: !el.receipt.classList.contains('hidden'), completeOpen: completeModalOpen,
      completeCard: !el.completeCard.classList.contains('hidden'),
      rescueOpen: !el.rescue.classList.contains('hidden'),
      missionCardVisible: !el.missionCard.classList.contains('hidden'),
      panelExpanded: S.panelExpanded, panelCollapsed: el.panel.classList.contains('m-collapsed'),
      targetPlace: S.mission ? S.mission.steps[S.stepIndex].place : null,
    }),
    avatar: () => (avatar ? { x: +avatar.position.x.toFixed(2), y: +avatar.position.y.toFixed(2), z: +avatar.position.z.toFixed(2), anim: avatar.animName, moving: avatar.isMoving } : { x: av2d.x, z: av2d.z, use2d: true }),
    avatar2d: () => ({ ...av2d }),
    town: () => town, stage: () => stage, THREE, board: () => board,
    frontOf: (pid) => (town ? town.frontOf(pid) : frontPos(PLACE_MAP[pid])),
    navText: () => el.navText.textContent,
    mission: () => (S.mission ? { id: S.mission.id, title: missionTitle(S.mission, S.lang), say: missionSay(S.mission, S.lang), stepIndex: S.stepIndex, steps: S.mission.steps } : null),
    send: (text) => handleCommand([text], 'key'),
    suggest: () => (S.mission ? suggestCommandForStep(S.mission.steps[S.stepIndex], S.lang) : ''),
    stepSay: () => (S.mission ? stepSay(S.mission.steps[S.stepIndex], S.lang) : ''),
    closePopup: () => closeShopPopup(),
    panelToggle: () => { S.panelExpanded = !S.panelExpanded; applyPanelUi(); },
    micCmd: (text) => handleCommand(Array.isArray(text) ? text : [text], 'voice'),
    speak: (text) => handleListenSpeech(Array.isArray(text) ? text : [text]),
    listen: () => onListen(),
    clickNear: () => { if (!el.nearCta.hidden) el.nearCta.click(); },
    nextStep: () => nextStep(),
    startRound: () => startRound(),
    retry: () => startRetry(),
    setMode: (m) => setPlayMode(m),
    setLang: (l) => setLearningLang(l),
    toggleSlow: () => toggleSlow(),
    teleport: (x, z) => { if (avatar) { avatar.cancelWalk(); avatar.position.set(x, 0, z); if (!S.use2d) checkProximity(); } else if (board) { board.setAvatarPos(x, z); checkProximity2D(); } },
    completeStepNow: (mode = 'click') => {
      if (!S.mission || S.phase === PHASE.DONE) return null;
      const step = S.mission.steps[S.stepIndex];
      finishStep(step, { mode, text: 'QA', missionMatch: true });
      return store.loadState().bag[0];
    },
    store,
  };

  return () => {
    cleaned = true;
    pressed.clear(); releasePad();
    try { stopSpeak(); } catch (_) {}
    try { if (recog) recog.abort && recog.abort(); } catch (_) {}
    clearTimeout(walk2dTimer); clearTimeout(bubbleTimer);
    try { closeModal(); } catch (_) {}
    if (window.__rlPlay) { try { delete window.__rlPlay; } catch (_) { window.__rlPlay = null; } }
    cleanups.forEach((fn) => { try { fn(); } catch (_) {} });
  };
}
