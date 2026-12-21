// 🏙️ 리얼 라이프 3D 마을 — 모드 B "말로 시키기" 명령 해석기 (오프라인 0원 규칙 기반 · 한국어/English · 무공백 OK!)
// 예) "편의점가서물하고과자두개사" → [편의점에서 생수 1개 + 과자 2개 사기]
//     "go to cafe order coffee" → [카페에서 아메리카노 1잔 주문]
//     "편의점 가서 물 사고 신발가게 가서 운동화 사" → 2개 장소를 순서대로 실행
//     "왼쪽으로 가" / "go left" / "멈춰" → 방향 이동·정지
import { PLACES, PLACE_MAP, ITEMS, BUS_ROUTES, SHOE_SIZES, CINEMA_SEATS } from './town.js?v=20261221-muse1';

export function normOf(s) {
  return String(s || '').toLowerCase().replace(/[\s.,!?~'"“”‘’()\[\]{}·:;\/\\_\-]/g, '');
}

const PLACE_TABLE = PLACES.map((p) => ({ placeId: p.id, kws: p.keywords }));

// canonical token → 검색 키워드 (공백 제거된 형태로 비교)
const TOKEN_TABLE = [
  { token: 'kimbap', kws: ['삼각김밥', '김밥', 'trianglekimbap', 'kimbap', 'gimbap', 'riceball', 'onigiri'] },
  { token: 'ramen', kws: ['컵라면', '라면', 'cupramen', 'cupnoodles', 'ramen', 'noodles'] },
  { token: 'water', kws: ['생수', '물', 'water', 'bottleofwater'] },
  { token: 'snack', kws: ['과자', '스낵', '쿠키', '칩', 'snack', 'snacks', 'chips', 'cookies', 'cookie', 'crackers'] },
  { token: 'milk', kws: ['우유', 'milk'] },
  { token: 'icecream', kws: ['아이스크림', 'icecream', 'icecreamcone'] },
  { token: 'sneakers', kws: ['운동화', '스니커즈', 'sneakers', 'sneaker', 'runningshoes', 'trainers'] },
  { token: 'dressShoes', kws: ['구두', 'dressshoes', 'leathershoes'] },
  { token: 'boots', kws: ['부츠', '장화', 'boots'] },
  { token: 'sandals', kws: ['샌들', '슬리퍼', 'sandals', 'slippers'] },
  { token: 'americano', kws: ['아메리카노', '아아', 'americano'] },
  { token: 'coffee', kws: ['커피', '원두커피', 'coffee'] },
  { token: 'latte', kws: ['카페라떼', '라떼', 'latte'] },
  { token: 'cake', kws: ['케이크', '케익', 'cake'] },
  { token: 'sandwich', kws: ['샌드위치', 'sandwich', 'sandwiches'] },
  { token: 'juice', kws: ['주스', '쥬스', 'juice'] },
  { token: 'ticket', kws: ['영화표', '예매', '티켓', '표', 'movieticket', 'movie tickets', 'tickets', 'ticket', 'book'] },
  { token: 'popcorn', kws: ['팝콘', 'popcorn'] },
  { token: 'soda', kws: ['콜라', '사이다', '탄산음료', 'cola', 'coke', 'soda'] },
  { token: 'bibimbap', kws: ['비빔밥', 'bibimbap'] },
  { token: 'bulgogi', kws: ['불고기', 'bulgogi'] },
  { token: 'apple', kws: ['사과', 'apple', 'apples'] },
  { token: 'banana', kws: ['바나나', 'banana', 'bananas'] },
  { token: 'strawberry', kws: ['딸기', 'strawberry', 'strawberries'] },
  { token: 'carrot', kws: ['당근', 'carrot', 'carrots'] },
  { token: 'cabbage', kws: ['양배추', '배추', 'cabbage'] },
  { token: 'checkin', kws: ['접수', 'checkin', 'check-in', 'reception', 'register'] },
  { token: 'prescription', kws: ['처방전', '처방', '약받', 'prescription', 'medicine'] },
  { token: 'symptom:headache', kws: ['머리가아파', '머리아파', '머리', '두통', 'headache', 'headhurts', 'myheadhurts'] },
  { token: 'symptom:fever', kws: ['열이나', '열이나요', '발열', '열', 'fever'] },
  { token: 'symptom:stomach', kws: ['배가아파', '배아파', '복통', 'stomachache', 'stomachhurts', 'mystomachhurts'] },
  { token: 'symptom:cough', kws: ['기침', 'cough'] },
  { token: 'route:100', kws: ['100번', '백번', '100', '시청', 'cityhall'] },
  { token: 'route:200', kws: ['200번', '이백번', '200', '기차역', 'trainstation', 'station'] },
  { token: 'route:300', kws: ['300번', '삼백번', '300'] },
  { token: 'card', kws: ['교통카드', '버스카드', '카드', 'transitcard', 'card', 'tap'] },
  { token: 'takebus', kws: ['버스타', '타요', '타고', 'take', 'ride', 'gobybus'] },
  { token: 'order', kws: ['주문', '시켜', 'order'] },
];

const DIR_TABLE = [
  { dir: 'forward', kws: ['앞으로', '앞쪽', '직진', '전진', '앞으로가', 'goforward', 'forward', 'straight'] },
  { dir: 'back', kws: ['뒤로', '뒤쪽', '후진', '뒤로가', 'goback', 'backward', 'back'] },
  { dir: 'left', kws: ['왼쪽', '왼편', '좌회전', '왼쪽으로', 'turnleft', 'goleft', 'left'] },
  { dir: 'right', kws: ['오른쪽', '오른편', '우회전', '오른쪽으로', 'turnright', 'goright', 'right'] },
  { dir: 'stop', kws: ['멈춰', '정지', '그만', '스톱', '멈춰줘', 'stop', 'halt', 'freeze'] },
];

// canonical token → 장소별 실제 상품 id
const TOKEN_TO_ITEM = {
  water: { convenience: 'water', restaurant: 'water' },
  snack: { convenience: 'snack' },
  kimbap: { convenience: 'kimbapTri', restaurant: 'kimbap' },
  milk: { convenience: 'milk', mart: 'milk' },
  ramen: { convenience: 'ramenCup', restaurant: 'ramen' },
  icecream: { convenience: 'icecream' },
  sneakers: { shoes: 'sneakers' },
  dressShoes: { shoes: 'dressShoes' },
  boots: { shoes: 'boots' },
  sandals: { shoes: 'sandals' },
  coffee: { cafe: 'americano' },
  americano: { cafe: 'americano' },
  latte: { cafe: 'latte' },
  cake: { cafe: 'cake' },
  sandwich: { cafe: 'sandwich' },
  juice: { cafe: 'juice' },
  ticket: { cinema: 'ticket' },
  popcorn: { cinema: 'popcorn' },
  soda: { cinema: 'soda' },
  bibimbap: { restaurant: 'bibimbap' },
  bulgogi: { restaurant: 'bulgogi' },
  apple: { mart: 'apple' },
  banana: { mart: 'banana' },
  strawberry: { mart: 'strawberry' },
  carrot: { mart: 'carrot' },
  cabbage: { mart: 'cabbage' },
};

const TOKEN_KO = {
  water: '생수', snack: '과자', kimbap: '김밥', milk: '우유', ramen: '라면', icecream: '아이스크림',
  sneakers: '운동화', dressShoes: '구두', boots: '부츠', sandals: '샌들', coffee: '커피', americano: '아메리카노',
  latte: '라떼', cake: '케이크', sandwich: '샌드위치', juice: '주스', ticket: '영화표', popcorn: '팝콘', soda: '콜라',
  bibimbap: '비빔밥', bulgogi: '불고기', apple: '사과', banana: '바나나', strawberry: '딸기', carrot: '당근', cabbage: '배추',
};
const TOKEN_EN = {
  water: 'water', snack: 'snacks', kimbap: 'kimbap', milk: 'milk', ramen: 'ramen', icecream: 'ice cream',
  sneakers: 'sneakers', dressShoes: 'dress shoes', boots: 'boots', sandals: 'sandals', coffee: 'coffee', americano: 'americano',
  latte: 'latte', cake: 'cake', sandwich: 'sandwich', juice: 'juice', ticket: 'movie ticket', popcorn: 'popcorn', soda: 'cola',
  bibimbap: 'bibimbap', bulgogi: 'bulgogi', apple: 'apple', banana: 'banana', strawberry: 'strawberry', carrot: 'carrot', cabbage: 'cabbage',
};
const TOKEN_HOME = {
  water: { convenience: 1, restaurant: 1 }, snack: { convenience: 1 }, kimbap: { convenience: 1, restaurant: 1 },
  milk: { convenience: 1, mart: 1 }, ramen: { convenience: 1, restaurant: 1 }, icecream: { convenience: 1 },
  sneakers: { shoes: 1 }, dressShoes: { shoes: 1 }, boots: { shoes: 1 }, sandals: { shoes: 1 },
  coffee: { cafe: 1 }, americano: { cafe: 1 }, latte: { cafe: 1 }, cake: { cafe: 1 }, sandwich: { cafe: 1 }, juice: { cafe: 1 },
  ticket: { cinema: 1 }, popcorn: { cinema: 1 }, soda: { cinema: 1 },
  bibimbap: { restaurant: 1 }, bulgogi: { restaurant: 1 },
  apple: { mart: 1 }, banana: { mart: 1 }, strawberry: { mart: 1 }, carrot: { mart: 1 }, cabbage: { mart: 1 },
};

function findMatches(norm, table) {
  const cands = [];
  table.forEach((entry) => {
    (entry.kws || []).forEach((kw) => {
      const k = normOf(kw);
      if (!k) return;
      let from = 0; let idx;
      while ((idx = norm.indexOf(k, from)) !== -1) {
        cands.push({ entry, kw: k, start: idx, end: idx + k.length });
        from = idx + 1;
      }
    });
  });
  cands.sort((a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start);
  const picked = [];
  for (const c of cands) {
    if (picked.some((p) => !(c.end <= p.start || c.start >= p.end))) continue;
    picked.push(c);
  }
  picked.sort((a, b) => a.start - b.start);
  return picked;
}

const KO_NUM = { 한: 1, 하나: 1, 일: 1, 두: 2, 둘: 2, 이: 2, 세: 3, 셋: 3, 삼: 3, 네: 4, 넷: 4, 사: 4, 다섯: 5, 오: 5, 여섯: 6 };
const EN_NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };

function qtyFor(kwEnd, norm, isEnglish) {
  // 한국어: 키워드 바로 뒤 "2개 / 두 개 / 하나 / 세잔 ..." (공백은 이미 제거됨)
  const after = norm.slice(kwEnd, kwEnd + 6);
  const m = after.match(/^(\d{1,2}|하나|한|둘|두|셋|세|넷|네|다섯|여섯)(개|잔|장|줄|그릇|접시|송이|팩|포기|켤레|컵|병)?/);
  if (m && (m[2] || /^(하나|한|둘|두|셋|세|넷|네|다섯|여섯)$/.test(m[1]) || /^\d{1,2}$/.test(m[1]))) {
    const n = /^\d+$/.test(m[1]) ? parseInt(m[1], 10) : (KO_NUM[m[1]] || 1);
    // 숫자만 있고 단위가 없으면(예: "100번") 수량으로 보지 않음
    if (m[2] || isNaN(parseInt(m[1], 10))) return Math.max(1, Math.min(9, n));
  }
  return 1;
}

function enQtyBefore(kwStart, norm) {
  const before = norm.slice(Math.max(0, kwStart - 26), kwStart);
  const m = before.match(/(\d{1,2}|one|two|three|four|five|six)(?:bottles?of|bottles?|cups?of|cans?of|slices?of|pairs?of|packs?of|glasses?of|heads?of|bowls?of|plates?of|bunch(?:es)?of|cartons?of|pieces?of)?$/);
  if (!m) return 1;
  const n = /^\d+$/.test(m[1]) ? parseInt(m[1], 10) : (EN_NUM[m[1]] || 1);
  return Math.max(1, Math.min(9, n));
}

function parseSegment(segNorm, place, raw) {
  const toks = findMatches(segNorm, TOKEN_TABLE).map((h) => {
    const token = h.entry.token;
    let qty = 1;
    const isEng = /^[a-z]+$/.test(h.kw);
    if (isEng) qty = enQtyBefore(h.start, segNorm);
    else qty = qtyFor(h.end, segNorm, false);
    // 영어 수량이 앞에 있으면 우선
    if (isEng) { const q2 = qtyFor(h.end, segNorm); if (q2 > 1) qty = q2; }
    return { token, qty, start: h.start, end: h.end, kw: h.kw };
  });

  // 사이즈 · 좌석 · 노선
  let size = null;
  const sizeM = segNorm.match(/(2[3-8]0|255|265)/);
  if (sizeM && SHOE_SIZES.includes(sizeM[1])) size = sizeM[1];
  let seat = null;
  const seatM = segNorm.toUpperCase().match(/([A-E][1-6])/);
  if (seatM && CINEMA_SEATS.includes(seatM[1])) seat = seatM[1];
  return { toks, size, seat, segNorm };
}

function matchPlace(token, placeId) {
  return TOKEN_TO_ITEM[token] ? (TOKEN_TO_ITEM[token][placeId] || null) : null;
}

function itemLabelKo(placeId, id) {
  const it = ITEMS[id]; return it ? it.ko : String(id);
}
function suggestionForToken(token, placeId) {
  const homes = TOKEN_HOME[token];
  if (!homes) return null;
  const other = Object.keys(homes).find((pid) => pid !== placeId);
  if (!other) return null;
  const pl = PLACE_MAP[other];
  return { placeId: other, placeKo: pl.ko.name, placeEmoji: pl.emoji };
}

/** 한 장소 구간 → 실행 동작 목록 (auto:null 이면 그냥 가게 팝업 열기) */
function resolvePlaceOps(place, info, raw) {
  const { toks, size, seat, segNorm } = info;
  const ops = []; const notes = [];
  const itemQty = new Map(); // itemId → qty
  const addItem = (id, qty) => itemQty.set(id, Math.min(9, (itemQty.get(id) || 0) + qty));
  let symptom = null; let route = null; let flagCheckin = false; let flagPrescription = false;
  let flagCard = false; let flagTakeBus = false; let flagOrder = false; let ticketQty = 0; let hasTicketFlag = false;
  const unknownTokens = [];

  toks.forEach((t) => {
    const tk = t.token;
    if (tk.startsWith('symptom:')) { symptom = tk.slice(8); return; }
    if (tk.startsWith('route:')) { route = tk.slice(6); return; }
    if (tk === 'checkin') { flagCheckin = true; return; }
    if (tk === 'prescription') { flagPrescription = true; return; }
    if (tk === 'card') { flagCard = true; return; }
    if (tk === 'takebus') { flagTakeBus = true; return; }
    if (tk === 'order') { flagOrder = true; return; }
    if (tk === 'ticket') { hasTicketFlag = true; if (t.qty > ticketQty) ticketQty = t.qty; return; }
    const id = matchPlace(tk, place.id);
    if (id) addItem(id, t.qty);
    else unknownTokens.push(tk);
  });

  // ---- 불가능한 상품이 섞여 있으면 부드럽게 알려 주기 (실행하지 않고 안내) ----
  if (unknownTokens.length && place.id !== 'hospital' && place.id !== 'bus') {
    const tk = unknownTokens[0];
    const sug = suggestionForToken(tk, place.id);
    const nm = TOKEN_KO[tk] || tk;
    const nmEn = TOKEN_EN[tk] || tk;
    notes.push({ type: 'noSuchItem', token: tk, itemKo: nm, itemEn: nmEn, sug });
    return { ops: [], notes, blocked: true };
  }

  const pushBuyOps = () => {
    if (!itemQty.size) return;
    ops.push({ kind: 'buy', items: [...itemQty.entries()], size: place.id === 'shoes' ? (size || null) : null });
  };

  if (place.id === 'cinema') {
    // "영화표 두 장"처럼 수량이 키워드 뒤가 아니라 문장 뒤쪽에 있어도 찾아 줍니다.
    if (hasTicketFlag && ticketQty <= 1 && segNorm) {
      const qm = segNorm.match(/(\d{1,2}|한|하나|두|둘|세|셋|네|넷|다섯)(장)/);
      if (qm) ticketQty = /^\d+$/.test(qm[1]) ? parseInt(qm[1], 10) : (KO_NUM[qm[1]] || 1);
    }
    if (hasTicketFlag) {
      ops.push({ kind: 'ticket', items: [['ticket', ticketQty || 1]], seat: seat || null });
    }
    pushBuyOps();
    if (!ops.length && flagOrder) ops.push({ kind: 'buy', items: [['popcorn', 1]] });
    return { ops, notes };
  }
  if (place.id === 'hospital') {
    if (flagCheckin || flagPrescription || symptom) {
      ops.push({ kind: 'hospital', items: [['prescription', 1]], symptom: symptom || null });
    }
    return { ops, notes };
  }
  if (place.id === 'bus') {
    if (route || flagCard || flagTakeBus) {
      ops.push({ kind: 'bus', items: [['busTicket', 1]], route: route || null });
    }
    return { ops, notes };
  }

  // 일반 상점 (편의점 · 카페 · 식당 · 마트 · 신발가게)
  pushBuyOps();
  if (!ops.length && flagOrder) {
    if (place.id === 'cafe') ops.push({ kind: 'buy', items: [['americano', 1]] });
    else if (place.id === 'restaurant') ops.push({ kind: 'buy', items: [['kimbap', 1]] });
  }
  return { ops, notes };
}

/**
 * 자유 명령 문장 → 실행 계획
 * @returns {{ ok:boolean, actions:Array, notes:Array, heard:string }}
 *   action: { type:'place', placeId, auto:{kind, items, size?, seat?, symptom?, route?}|null }
 *         | { type:'dir', dir:'left'|'right'|'forward'|'back' } | { type:'stop' }
 */
export function parseCommand(raw) {
  const text = String(raw || '').trim();
  const norm = normOf(text);
  if (!norm) return { ok: false, actions: [], notes: [], heard: text };

  const placeHits = findMatches(norm, PLACE_TABLE);
  if (!placeHits.length) {
    const dirHits = findMatches(norm, DIR_TABLE);
    if (dirHits.length) {
      const actions = dirHits.map((h) => (h.entry.dir === 'stop' ? { type: 'stop' } : { type: 'dir', dir: h.entry.dir }));
      return { ok: true, actions, notes: [], heard: text };
    }
    return { ok: false, actions: [], notes: [], heard: text };
  }

  // 같은 장소가 문장 안에 두 번 나오면(예: "버스정류장 가서 100번 버스 타") 하나의 구간으로 합칩니다.
  const hits = [];
  placeHits.forEach((h) => { const pid = h.entry.placeId; if (hits.length && hits[hits.length - 1].placeId === pid) hits[hits.length - 1].end = Math.max(hits[hits.length - 1].end, h.end); else hits.push({ ...h, placeId: pid }); });

  const actions = []; const notes = [];
  hits.forEach((hit, i) => {
    // 한국어는 장소 뒤에 상품("편의점 가서 물 사"), 영어는 장소 앞에 상품("buy two snacks at the convenience store")이 옵니다.
    // → 먼저 '이 장소 뒤' 구간에서 단어를 찾고, 아무 단어도 없을 때만 '앞 장소 끝 ~ 이 장소 끝' 구간을 봅니다.
    const segEnd = i + 1 < hits.length ? hits[i + 1].start : norm.length;
    const place = PLACE_MAP[hit.placeId];
    const postSeg = norm.slice(hit.start, segEnd);
    const postInfo = parseSegment(postSeg, place, text);
    let info = postInfo;
    if (!postInfo.toks.length) {
      const preSeg = norm.slice(i === 0 ? 0 : hits[i - 1].end, hit.end);
      const preInfo = parseSegment(preSeg, place, text);
      if (preInfo.toks.length) {
        // 상품은 장소 앞에, 좌석·사이즈는 장소 뒤에 있을 수 있어 둘을 합칩니다.
        info = { toks: preInfo.toks, size: preInfo.size || postInfo.size, seat: preInfo.seat || postInfo.seat, segNorm: preSeg + postSeg };
      }
    }
    const res = resolvePlaceOps(place, info, text);
    res.notes.forEach((n) => notes.push({ ...n, placeId: place.id }));
    if (res.blocked) return;
    if (!res.ops.length) { actions.push({ type: 'place', placeId: place.id, auto: null }); return; }
    res.ops.forEach((auto) => actions.push({ type: 'place', placeId: place.id, auto }));
  });

  return { ok: actions.length > 0, actions, notes, heard: text };
}

// ================= 명령 칩 · 구조 칩 도우미 =================
const KO_QTY = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'];

export function suggestCommandForStep(step, lang = 'ko') {
  const place = PLACE_MAP[step.place];
  const its = (step.items || []).map(([id, qty]) => ({ it: ITEMS[id], qty }));
  if (lang === 'en') {
    const itemsEn = its.map(({ it, qty }) => (qty > 1 ? `${qty} ${it.en}s` : (it.enOne || `a ${it.en}`))).join(' and ');
    if (step.kind === 'ticket') return `Go to the cinema and book ${its[0].qty > 1 ? its[0].qty + ' movie tickets' : 'a movie ticket'}, seat ${step.seat}`;
    if (step.kind === 'hospital') return `Go to the hospital and check in, then get a prescription`;
    if (step.kind === 'bus') return `Go to the bus stop and take bus ${step.route}`;
    if (step.place === 'shoes') return `Go to the shoe store and buy ${its[0].it.en} in size ${step.size}`;
    return `Go to the ${place.en.name} and ${place.en.verb === 'order' ? 'order' : 'buy'} ${itemsEn}`;
  }
  const itemsKo = its.map(({ it, qty }) => `${it.ko} ${KO_QTY[qty] || qty}개`).join(', ');
  if (step.kind === 'ticket') { const q = its[0].qty; return `영화관 가서 영화표 ${q > 1 ? (KO_QTY[q] || q) + ' 장 ' : ''}${step.seat} 좌석으로 예매해`; }
  if (step.kind === 'hospital') return `병원 가서 접수하고 처방전 받아`;
  if (step.kind === 'bus') return `버스정류장 가서 ${step.route}번 버스 타`;
  if (step.place === 'shoes') return `신발가게 가서 ${its[0].it.ko} ${step.size} 사이즈로 사`;
  return `${place.ko.name} 가서 ${itemsKo} ${place.ko.verb === '주문하기' ? '주문해' : '사'}`;
}

// 모드 B에서 보여 주는 자주 쓰는 명령 칩 6개
export function quickCommands(lang = 'ko') {
  if (lang === 'en') {
    return [
      { emoji: '🏪', text: 'Go to the convenience store and buy water', label: 'Store · water' },
      { emoji: '☕', text: 'Go to the cafe and order coffee', label: 'Cafe · coffee' },
      { emoji: '👟', text: 'Go to the shoe store and buy sneakers', label: 'Shoes' },
      { emoji: '🎬', text: 'Go to the cinema and buy popcorn', label: 'Cinema · popcorn' },
      { emoji: '🏥', text: 'Go to the hospital and check in', label: 'Hospital' },
      { emoji: '🚌', text: 'Go to the bus stop and take bus 100', label: 'Bus 100' },
    ];
  }
  return [
    { emoji: '🏪', text: '편의점 가서 물 사', label: '편의점 · 물' },
    { emoji: '☕', text: '카페 가서 커피 주문해', label: '카페 · 커피' },
    { emoji: '👟', text: '신발가게 가서 운동화 사', label: '신발가게' },
    { emoji: '🎬', text: '영화관 가서 팝콘 사', label: '영화관 · 팝콘' },
    { emoji: '🏥', text: '병원 가서 접수해', label: '병원' },
    { emoji: '🚌', text: '버스정류장 가서 100번 버스 타', label: '버스 100' },
  ];
}

// 미션 단계 ↔ 명령 동작 비교 (모드 B에서 명령이 현재 미션 단계와 맞는지)
export function opMatchesStep(auto, step) {
  if (!auto || !step) return false;
  if ((auto.kind || 'buy') !== (step.kind || 'buy')) return false;
  const aItems = (auto.items || []).map(([id, q]) => `${id}:${q}`).sort().join(',');
  const sItems = (step.items || []).map(([id, q]) => `${id}:${q}`).sort().join(',');
  if (aItems !== sItems) return false;
  if (step.size && auto.size && auto.size !== step.size) return false;
  if (step.seat && auto.seat && auto.seat !== step.seat) return false;
  if (step.symptom && auto.symptom && auto.symptom !== step.symptom) return false;
  if (step.route && auto.route && auto.route !== step.route) return false;
  return true;
}
