// 🏙️ 리얼 라이프 3D 마을 — 마을 데이터 (8개 장소 · 상품 32종 · 양방향 미션 24개 · 영수증 문장)
// · 말문클릭(한국어 학습) · 영고(English 학습) 전용 실전 생활 시뮬레이션
// · 모든 것이 0원: 데이터·3D·음성 모두 브라우저에서 동작합니다.
// · 미션 규칙: 총 24개 (단일 12 + 다단계 12) · 24개를 다 깰 때까지 이미 완료한 미션은 절대 다시 출제하지 않습니다.

export const RING_R = 20;        // 장소들이 광장 둘레에 놓이는 반지름
export const FRONT_R = 14.6;     // 가게 앞(문 앞) 대기 지점 반지름
export const SPAWN = { x: 0, z: 5.7 };
export const TOWN_RADIUS = 25.5; // 아바타가 걸을 수 있는 범위 (광장 + 길)

// ================= 장소 8곳 =================
export const PLACES = [
  {
    id: 'convenience', emoji: '🏪', angle: -90, accent: '#16a566', roof: '#22a05a', wall: '#f1fbf4', trim: '#c9f0d8',
    ko: { name: '편의점', short: '편의점', desc: '물·과자·삼각김밥·우유를 사요', shopLine: '어서 오세요! 24시 편의점이에요.', verb: '장보기' },
    en: { name: 'convenience store', short: 'Store', desc: 'Buy water, snacks, triangle kimbap and milk', shopLine: 'Welcome! This is a 24-hour convenience store.', verb: 'shop' },
    items: ['water', 'snack', 'kimbapTri', 'milk', 'ramenCup', 'icecream'], kind: 'buy',
    receiptTitle: { ko: '편의점 영수증', en: 'Convenience store receipt' },
    keywords: ['편의점', '편의', '구멍가게', 'conveniencestore', 'convenience', 'cvs', 'store', '24시'],
  },
  {
    id: 'cafe', emoji: '☕', angle: -45, accent: '#a3652b', roof: '#8b5a2b', wall: '#fff7ec', trim: '#f2d7b6',
    ko: { name: '카페', short: '카페', desc: '아메리카노·라떼·케이크를 주문해요', shopLine: '어서 오세요! 무엇을 주문하시겠어요?', verb: '주문하기' },
    en: { name: 'cafe', short: 'Cafe', desc: 'Order an americano, latte or cake', shopLine: 'Welcome! What would you like to order?', verb: 'order' },
    items: ['americano', 'latte', 'cake', 'sandwich', 'juice'], kind: 'buy',
    receiptTitle: { ko: '카페 영수증', en: 'Cafe receipt' },
    keywords: ['카페', '커피숍', '커피집', 'cafe', 'coffeeshop', 'café'],
  },
  {
    id: 'cinema', emoji: '🎬', angle: 0, accent: '#d9432f', roof: '#c73a2a', wall: '#fff4f0', trim: '#ffd9cf',
    ko: { name: '영화관', short: '영화관', desc: '영화표를 예매하고 팝콘을 사요', shopLine: '어서 오세요! 오늘 볼 영화를 골라 주세요.', verb: '예매하기' },
    en: { name: 'cinema', short: 'Cinema', desc: 'Book movie tickets and buy popcorn', shopLine: 'Welcome! Pick the movie you want to watch today.', verb: 'book' },
    items: ['ticket', 'popcorn', 'soda'], kind: 'cinema',
    receiptTitle: { ko: '영화관 영수증', en: 'Cinema receipt' },
    keywords: ['영화관', '영화극장', '극장', 'cinema', 'movietheater', 'movietheatre', 'theater', 'theatre', 'movies'],
  },
  {
    id: 'restaurant', emoji: '🍜', angle: 45, accent: '#e07b1f', roof: '#d96a1a', wall: '#fff8ec', trim: '#ffd9a8',
    ko: { name: '식당', short: '식당', desc: '김밥·비빔밥·물을 주문해요', shopLine: '어서 오세요! 뭐 드실래요?', verb: '주문하기' },
    en: { name: 'restaurant', short: 'Restaurant', desc: 'Order kimbap, bibimbap and water', shopLine: 'Welcome! What would you like to eat?', verb: 'order' },
    items: ['kimbap', 'bibimbap', 'ramen', 'bulgogi', 'water'], kind: 'buy',
    receiptTitle: { ko: '식당 영수증', en: 'Restaurant receipt' },
    keywords: ['식당', '밥집', '음식점', '레스토랑', '분식', 'restaurant', 'diner', 'eatery'],
  },
  {
    id: 'hospital', emoji: '🏥', angle: 90, accent: '#e2564a', roof: '#f5f7fb', wall: '#ffffff', trim: '#d9ecf7',
    ko: { name: '병원', short: '병원', desc: '접수하고 증상을 말하고 처방전을 받아요', shopLine: '어서 오세요. 어디가 아프세요?', verb: '접수하기' },
    en: { name: 'hospital', short: 'Hospital', desc: 'Check in, say your symptoms and get a prescription', shopLine: 'Hello. What seems to be the problem?', verb: 'check in' },
    items: ['prescription'], kind: 'hospital',
    receiptTitle: { ko: '진료확인서 · 처방전', en: 'Medical certificate · Prescription' },
    keywords: ['병원', '의원', '진료소', 'hospital', 'clinic'],
  },
  {
    id: 'mart', emoji: '🛒', angle: 135, accent: '#e69b00', roof: '#f0a71b', wall: '#fffbea', trim: '#ffe39a',
    ko: { name: '마트', short: '마트', desc: '과일·채소를 장바구니에 담아요', shopLine: '어서 오세요! 신선한 과일과 채소가 있어요.', verb: '장보기' },
    en: { name: 'mart', short: 'Mart', desc: 'Put fruit and vegetables in your basket', shopLine: 'Welcome! Fresh fruit and vegetables are here.', verb: 'shop' },
    items: ['apple', 'banana', 'strawberry', 'carrot', 'cabbage', 'milk'], kind: 'buy',
    receiptTitle: { ko: '마트 영수증', en: 'Mart receipt' },
    keywords: ['마트', '슈퍼마켓', '대형마트', 'supermarket', 'grocery', 'mart'],
  },
  {
    id: 'bus', emoji: '🚌', angle: 180, accent: '#2563eb', roof: '#2f6fd6', wall: '#f2f7ff', trim: '#c9dcff',
    ko: { name: '버스정류장', short: '버스', desc: '노선을 확인하고 교통카드를 찍어요', shopLine: '몇 번 버스를 타실 거예요?', verb: '버스 타기' },
    en: { name: 'bus stop', short: 'Bus', desc: 'Check the route and tap your transit card', shopLine: 'Which bus are you taking?', verb: 'take the bus' },
    items: ['busTicket'], kind: 'bus',
    receiptTitle: { ko: '버스 승차권 · 교통카드 영수증', en: 'Bus ticket · Transit card receipt' },
    keywords: ['버스정류장', '정류장', '버스스톱', '버스타는곳', 'busstop', 'busstation', 'bus'],
  },
  {
    id: 'shoes', emoji: '👟', angle: -135, accent: '#6d4bd1', roof: '#f4efe9', wall: '#faf7ff', trim: '#d9cffa',
    ko: { name: '신발가게', short: '신발가게', desc: '운동화·구두·사이즈를 골라요', shopLine: '어서 오세요! 어떤 신발을 찾으세요?', verb: '사기' },
    en: { name: 'shoe store', short: 'Shoes', desc: 'Choose sneakers, dress shoes and a size', shopLine: 'Welcome! What kind of shoes are you looking for?', verb: 'buy' },
    items: ['sneakers', 'dressShoes', 'boots', 'sandals'], kind: 'buy',
    receiptTitle: { ko: '신발가게 영수증', en: 'Shoe store receipt' },
    keywords: ['신발가게', '신발점', '신발', '운동화가게', 'shoestore', 'shoeshop', 'shoes', 'shoe'],
  },
];

export const PLACE_MAP = Object.fromEntries(PLACES.map((p) => [p.id, p]));

export function placePos(p) {
  const a = (p.angle * Math.PI) / 180;
  return { x: Math.round(Math.cos(a) * RING_R * 100) / 100, z: Math.round(Math.sin(a) * RING_R * 100) / 100 };
}
export function frontPos(p) {
  const a = (p.angle * Math.PI) / 180;
  return { x: Math.round(Math.cos(a) * FRONT_R * 100) / 100, z: Math.round(Math.sin(a) * FRONT_R * 100) / 100 };
}
// 가게 정면(광장 쪽)을 바라보는 회전값 (Three.js rotation.y)
export function buildingYaw(p) {
  const pos = placePos(p);
  return Math.atan2(-pos.x, -pos.z);
}
export function faceShopYaw(p) {
  const pos = placePos(p);
  return Math.atan2(pos.x, pos.z);
}

// ================= 상품 · 서비스 32종 =================
// enOne / enMany: 영수증 영어 문장용 (qty 1 / qty>1)
export const ITEMS = {
  water:       { id: 'water', emoji: '💧', ko: '생수', en: 'water', price: 500, unitKo: '개', enOne: 'a bottle of water', enMany: '{n} bottles of water' },
  snack:       { id: 'snack', emoji: '🍪', ko: '과자', en: 'snack', price: 1500, unitKo: '개', enOne: 'a snack', enMany: '{n} snacks' },
  kimbapTri:   { id: 'kimbapTri', emoji: '🍙', ko: '삼각김밥', en: 'triangle kimbap', price: 1200, unitKo: '개', enOne: 'a triangle kimbap', enMany: '{n} triangle kimbap' },
  milk:        { id: 'milk', emoji: '🥛', ko: '우유', en: 'milk', price: 1300, unitKo: '개', enOne: 'a carton of milk', enMany: '{n} cartons of milk' },
  ramenCup:    { id: 'ramenCup', emoji: '🍜', ko: '컵라면', en: 'cup ramen', price: 1000, unitKo: '개', enOne: 'a cup of ramen', enMany: '{n} cups of ramen' },
  icecream:    { id: 'icecream', emoji: '🍦', ko: '아이스크림', en: 'ice cream', price: 1000, unitKo: '개', enOne: 'an ice cream', enMany: '{n} ice creams' },
  sneakers:    { id: 'sneakers', emoji: '👟', ko: '운동화', en: 'sneakers', price: 45000, unitKo: '켤레', enOne: 'a pair of sneakers', enMany: '{n} pairs of sneakers', size: true },
  dressShoes:  { id: 'dressShoes', emoji: '👞', ko: '구두', en: 'dress shoes', price: 60000, unitKo: '켤레', enOne: 'a pair of dress shoes', enMany: '{n} pairs of dress shoes', size: true },
  boots:       { id: 'boots', emoji: '🥾', ko: '부츠', en: 'boots', price: 55000, unitKo: '켤레', enOne: 'a pair of boots', enMany: '{n} pairs of boots', size: true },
  sandals:     { id: 'sandals', emoji: '🩴', ko: '샌들', en: 'sandals', price: 25000, unitKo: '켤레', enOne: 'a pair of sandals', enMany: '{n} pairs of sandals', size: true },
  americano:   { id: 'americano', emoji: '☕', ko: '아메리카노', en: 'americano', price: 4000, unitKo: '잔', enOne: 'an americano', enMany: '{n} americanos' },
  latte:       { id: 'latte', emoji: '🥛', ko: '라떼', en: 'latte', price: 4500, unitKo: '잔', enOne: 'a latte', enMany: '{n} lattes' },
  cake:        { id: 'cake', emoji: '🍰', ko: '케이크', en: 'cake', price: 6000, unitKo: '조각', enOne: 'a slice of cake', enMany: '{n} slices of cake' },
  sandwich:    { id: 'sandwich', emoji: '🥪', ko: '샌드위치', en: 'sandwich', price: 5500, unitKo: '개', enOne: 'a sandwich', enMany: '{n} sandwiches' },
  juice:       { id: 'juice', emoji: '🧃', ko: '주스', en: 'juice', price: 4000, unitKo: '잔', enOne: 'a glass of juice', enMany: '{n} glasses of juice' },
  ticket:      { id: 'ticket', emoji: '🎫', ko: '영화표', en: 'movie ticket', price: 12000, unitKo: '장', enOne: 'a movie ticket', enMany: '{n} movie tickets' },
  popcorn:     { id: 'popcorn', emoji: '🍿', ko: '팝콘', en: 'popcorn', price: 5000, unitKo: '개', enOne: 'a popcorn', enMany: '{n} popcorns' },
  soda:        { id: 'soda', emoji: '🥤', ko: '콜라', en: 'cola', price: 2500, unitKo: '잔', enOne: 'a cola', enMany: '{n} colas' },
  kimbap:      { id: 'kimbap', emoji: '🍙', ko: '김밥', en: 'kimbap', price: 4000, unitKo: '줄', enOne: 'a kimbap roll', enMany: '{n} kimbap rolls' },
  bibimbap:    { id: 'bibimbap', emoji: '🍲', ko: '비빔밥', en: 'bibimbap', price: 9000, unitKo: '그릇', enOne: 'a bowl of bibimbap', enMany: '{n} bowls of bibimbap' },
  ramen:       { id: 'ramen', emoji: '🍜', ko: '라면', en: 'ramen', price: 5000, unitKo: '그릇', enOne: 'a bowl of ramen', enMany: '{n} bowls of ramen' },
  bulgogi:     { id: 'bulgogi', emoji: '🥩', ko: '불고기', en: 'bulgogi', price: 12000, unitKo: '접시', enOne: 'a plate of bulgogi', enMany: '{n} plates of bulgogi' },
  prescription: { id: 'prescription', emoji: '📄', ko: '처방전', en: 'prescription', price: 0, unitKo: '장', enOne: 'a prescription', enMany: '{n} prescriptions' },
  apple:       { id: 'apple', emoji: '🍎', ko: '사과', en: 'apple', price: 1000, unitKo: '개', enOne: 'an apple', enMany: '{n} apples' },
  banana:      { id: 'banana', emoji: '🍌', ko: '바나나', en: 'banana', price: 3000, unitKo: '송이', enOne: 'a bunch of bananas', enMany: '{n} bunches of bananas' },
  strawberry:  { id: 'strawberry', emoji: '🍓', ko: '딸기', en: 'strawberry', price: 8000, unitKo: '팩', enOne: 'a pack of strawberries', enMany: '{n} packs of strawberries' },
  carrot:      { id: 'carrot', emoji: '🥕', ko: '당근', en: 'carrot', price: 1500, unitKo: '개', enOne: 'a carrot', enMany: '{n} carrots' },
  cabbage:     { id: 'cabbage', emoji: '🥬', ko: '배추', en: 'cabbage', price: 3000, unitKo: '포기', enOne: 'a head of cabbage', enMany: '{n} heads of cabbage' },
  busTicket:   { id: 'busTicket', emoji: '🚌', ko: '버스 승차권', en: 'bus ticket', price: 1500, unitKo: '장', enOne: 'a bus ticket', enMany: '{n} bus tickets' },
};

export const SYMPTOMS = {
  headache: { id: 'headache', emoji: '🤕', ko: '머리가 아파요', en: 'I have a headache', koShort: '머리', enShort: 'headache' },
  fever:    { id: 'fever', emoji: '🤒', ko: '열이 나요', en: 'I have a fever' },
  stomach:  { id: 'stomach', emoji: '🤢', ko: '배가 아파요', en: 'I have a stomachache' },
  cough:    { id: 'cough', emoji: '😷', ko: '기침이 나요', en: 'I have a cough' },
};

export const BUS_ROUTES = {
  '100': { id: '100', no: '100', emoji: '🚌', ko: '100번 버스 · 시청 방면', en: 'Bus 100 · to City Hall', toKo: '시청', toEn: 'City Hall' },
  '200': { id: '200', no: '200', emoji: '🚌', ko: '200번 버스 · 기차역 방면', en: 'Bus 200 · to the train station', toKo: '기차역', toEn: 'the train station' },
  '300': { id: '300', no: '300', emoji: '🚌', ko: '300번 버스 · 병원 방면', en: 'Bus 300 · to the hospital', toKo: '병원', toEn: 'the hospital' },
};

export const SHOE_SIZES = ['230', '240', '250', '255', '260', '265', '270', '280'];
export const CINEMA_SEATS = ['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2', 'C3', 'D4', 'D5', 'D6'];

// ================= 미션 24개 (단일 12 + 다단계 12) =================
// step: { place, kind, items:[[itemId, qty]], size?, seat?, symptom?, route? }
export const MISSIONS = [
  // ---------- 단일 미션 12 ----------
  {
    id: 'm01', level: 1,
    ko: { title: '편의점에서 생수 사기', say: '편의점에서 물 하나 사 와!', hint: '💧 생수를 1개 골라요' },
    en: { title: 'Buy water at the convenience store', say: 'Go to the convenience store and buy a bottle of water!', hint: '💧 Pick 1 bottle of water' },
    steps: [{ place: 'convenience', kind: 'buy', items: [['water', 1]] }],
  },
  {
    id: 'm02', level: 1,
    ko: { title: '편의점에서 삼각김밥과 우유 사기', say: '편의점에서 삼각김밥 두 개랑 우유 하나 사 와!', hint: '🍙 삼각김밥 2개 + 🥛 우유 1개' },
    en: { title: 'Buy triangle kimbap and milk at the convenience store', say: 'Buy two triangle kimbap and a carton of milk at the convenience store!', hint: '🍙 2 triangle kimbap + 🥛 1 milk' },
    steps: [{ place: 'convenience', kind: 'buy', items: [['kimbapTri', 2], ['milk', 1]] }],
  },
  {
    id: 'm03', level: 1,
    ko: { title: '신발가게에서 260 운동화 사기', say: '신발가게에서 260 사이즈 운동화 사 와!', hint: '👟 운동화 + 사이즈 260' },
    en: { title: 'Buy size 260 sneakers at the shoe store', say: 'Buy size 260 sneakers at the shoe store!', hint: '👟 Sneakers + size 260' },
    steps: [{ place: 'shoes', kind: 'buy', items: [['sneakers', 1]], size: '260' }],
  },
  {
    id: 'm04', level: 1,
    ko: { title: '카페에서 아메리카노와 케이크 주문하기', say: '카페에서 아메리카노 하나랑 케이크 하나 주문해!', hint: '☕ 아메리카노 1잔 + 🍰 케이크 1조각' },
    en: { title: 'Order an americano and a cake at the cafe', say: 'Order one americano and one slice of cake at the cafe!', hint: '☕ 1 americano + 🍰 1 slice of cake' },
    steps: [{ place: 'cafe', kind: 'buy', items: [['americano', 1], ['cake', 1]] }],
  },
  {
    id: 'm05', level: 1,
    ko: { title: '영화관에서 영화표 두 장 예매하기', say: '영화관에서 영화표 두 장 예매해! 좌석은 D5야.', hint: '🎫 영화표 2장 + 좌석 D5' },
    en: { title: 'Book two movie tickets at the cinema', say: 'Book two movie tickets at the cinema! The seat is D5.', hint: '🎫 2 tickets + seat D5' },
    steps: [{ place: 'cinema', kind: 'ticket', items: [['ticket', 2]], seat: 'D5' }],
  },
  {
    id: 'm06', level: 1,
    ko: { title: '식당에서 김밥과 물 주문하기', say: '식당에서 김밥 하나랑 물 주세요!', hint: '🍙 김밥 1줄 + 💧 생수 1개' },
    en: { title: 'Order kimbap and water at the restaurant', say: 'Order one kimbap and some water at the restaurant!', hint: '🍙 1 kimbap + 💧 1 water' },
    steps: [{ place: 'restaurant', kind: 'buy', items: [['kimbap', 1], ['water', 1]] }],
  },
  {
    id: 'm07', level: 1,
    ko: { title: '병원에서 접수하고 처방전 받기', say: '병원에서 접수하고 처방전 받아 와! 머리가 아파요.', hint: '🤕 머리가 아파요 → 📄 처방전' },
    en: { title: 'Check in at the hospital and get a prescription', say: 'Check in at the hospital and get a prescription! You have a headache.', hint: '🤕 headache → 📄 prescription' },
    steps: [{ place: 'hospital', kind: 'hospital', items: [['prescription', 1]], symptom: 'headache' }],
  },
  {
    id: 'm08', level: 1,
    ko: { title: '마트에서 사과 세 개 사기', say: '마트에서 사과 세 개 사 와!', hint: '🍎 사과 3개' },
    en: { title: 'Buy three apples at the mart', say: 'Buy three apples at the mart!', hint: '🍎 3 apples' },
    steps: [{ place: 'mart', kind: 'buy', items: [['apple', 3]] }],
  },
  {
    id: 'm09', level: 1,
    ko: { title: '100번 버스 타고 시청 가기', say: '버스정류장에서 100번 버스 타고 시청에 가!', hint: '🚌 100번 버스 · 교통카드 찍기' },
    en: { title: 'Take bus 100 to City Hall', say: 'Take bus number 100 at the bus stop and go to City Hall!', hint: '🚌 Bus 100 · tap your card' },
    steps: [{ place: 'bus', kind: 'bus', items: [['busTicket', 1]], route: '100' }],
  },
  {
    id: 'm10', level: 1,
    ko: { title: '카페에서 라떼와 샌드위치 주문하기', say: '카페에서 라떼 하나랑 샌드위치 하나 주문해!', hint: '🥛 라떼 1잔 + 🥪 샌드위치 1개' },
    en: { title: 'Order a latte and a sandwich at the cafe', say: 'Order one latte and one sandwich at the cafe!', hint: '🥛 1 latte + 🥪 1 sandwich' },
    steps: [{ place: 'cafe', kind: 'buy', items: [['latte', 1], ['sandwich', 1]] }],
  },
  {
    id: 'm11', level: 1,
    ko: { title: '마트에서 바나나와 딸기 사기', say: '마트에서 바나나 한 송이랑 딸기 한 팩 사 와!', hint: '🍌 바나나 1송이 + 🍓 딸기 1팩' },
    en: { title: 'Buy bananas and strawberries at the mart', say: 'Buy a bunch of bananas and a pack of strawberries at the mart!', hint: '🍌 1 bunch of bananas + 🍓 1 pack of strawberries' },
    steps: [{ place: 'mart', kind: 'buy', items: [['banana', 1], ['strawberry', 1]] }],
  },
  {
    id: 'm12', level: 1,
    ko: { title: '병원에서 열이 난다고 말하고 처방전 받기', say: '병원에서 열이 난다고 말하고 처방전 받아 와!', hint: '🤒 열이 나요 → 📄 처방전' },
    en: { title: 'Tell the hospital you have a fever and get a prescription', say: 'Tell the hospital you have a fever and get your prescription!', hint: '🤒 fever → 📄 prescription' },
    steps: [{ place: 'hospital', kind: 'hospital', items: [['prescription', 1]], symptom: 'fever' }],
  },

  // ---------- 다단계 연속 미션 12 ----------
  {
    id: 'm13', level: 2,
    ko: { title: '편의점에서 물·과자 사고 운동화 사기', say: '편의점에서 물 1개, 과자 2개 사고 밖으로 나가서 운동화 사 와!', hint: '1) 🏪 생수 1개 + 과자 2개  2) 👟 운동화 (260)' },
    en: { title: 'Buy water and snacks, then sneakers', say: 'Buy one bottle of water and two snacks at the convenience store, then go buy sneakers at the shoe store!', hint: '1) 🏪 1 water + 2 snacks  2) 👟 sneakers (size 260)' },
    steps: [
      { place: 'convenience', kind: 'buy', items: [['water', 1], ['snack', 2]] },
      { place: 'shoes', kind: 'buy', items: [['sneakers', 1]], size: '260' },
    ],
  },
  {
    id: 'm14', level: 2,
    ko: { title: '영화표 예매하고 팝콘 사기', say: '영화관에서 영화표 한 장 예매하고 팝콘 사 와!', hint: '1) 🎫 영화표 1장 (좌석 C3)  2) 🍿 팝콘 1개' },
    en: { title: 'Buy a movie ticket and popcorn', say: 'Go to the cinema, buy one movie ticket and popcorn!', hint: '1) 🎫 1 ticket (seat C3)  2) 🍿 1 popcorn' },
    steps: [
      { place: 'cinema', kind: 'ticket', items: [['ticket', 1]], seat: 'C3' },
      { place: 'cinema', kind: 'buy', items: [['popcorn', 1]] },
    ],
  },
  {
    id: 'm15', level: 2,
    ko: { title: '카페 아메리카노 마시고 편의점에서 우유 사기', say: '카페에서 아메리카노 한 잔 주문하고, 편의점에서 우유 사 와!', hint: '1) ☕ 아메리카노 1잔  2) 🏪 우유 1개' },
    en: { title: 'Order an americano, then buy milk at the convenience store', say: 'Order an americano at the cafe, then buy milk at the convenience store!', hint: '1) ☕ 1 americano  2) 🏪 1 milk' },
    steps: [
      { place: 'cafe', kind: 'buy', items: [['americano', 1]] },
      { place: 'convenience', kind: 'buy', items: [['milk', 1]] },
    ],
  },
  {
    id: 'm16', level: 2,
    ko: { title: '식당에서 비빔밥 먹고 영화관에서 팝콘 사기', say: '식당에서 비빔밥 먹고, 영화관에서 팝콘 사 와!', hint: '1) 🍜 비빔밥 1그릇  2) 🎬 팝콘 1개' },
    en: { title: 'Eat bibimbap, then buy popcorn at the cinema', say: 'Eat bibimbap at the restaurant, then buy popcorn at the cinema!', hint: '1) 🍜 1 bibimbap  2) 🎬 1 popcorn' },
    steps: [
      { place: 'restaurant', kind: 'buy', items: [['bibimbap', 1]] },
      { place: 'cinema', kind: 'buy', items: [['popcorn', 1]] },
    ],
  },
  {
    id: 'm17', level: 2,
    ko: { title: '병원 진료 받고 마트에서 사과 사기', say: '병원에서 배가 아프다고 진료 받고, 마트에서 사과 사 와!', hint: '1) 🏥 배가 아파요 → 처방전  2) 🛒 사과 2개' },
    en: { title: 'See the doctor, then buy apples at the mart', say: 'See the doctor at the hospital because your stomach hurts, then buy apples at the mart!', hint: '1) 🏥 stomachache → prescription  2) 🛒 2 apples' },
    steps: [
      { place: 'hospital', kind: 'hospital', items: [['prescription', 1]], symptom: 'stomach' },
      { place: 'mart', kind: 'buy', items: [['apple', 2]] },
    ],
  },
  {
    id: 'm18', level: 2,
    ko: { title: '마트에서 우유 사고 카페에서 아메리카노 주문하기', say: '마트에서 우유 한 개 사고, 카페에서 아메리카노 주문해!', hint: '1) 🛒 우유 1개  2) ☕ 아메리카노 1잔' },
    en: { title: 'Buy milk at the mart, then order an americano at the cafe', say: 'Buy a carton of milk at the mart, then order an americano at the cafe!', hint: '1) 🛒 1 milk  2) ☕ 1 americano' },
    steps: [
      { place: 'mart', kind: 'buy', items: [['milk', 1]] },
      { place: 'cafe', kind: 'buy', items: [['americano', 1]] },
    ],
  },
  {
    id: 'm19', level: 2,
    ko: { title: '구두 사고 300번 버스 타기', say: '신발가게에서 구두 사고, 버스정류장에서 300번 버스 타!', hint: '1) 👞 구두 (265)  2) 🚌 300번 버스 · 교통카드' },
    en: { title: 'Buy dress shoes, then take bus 300', say: 'Buy dress shoes at the shoe store, then take bus 300 at the bus stop!', hint: '1) 👞 dress shoes (size 265)  2) 🚌 bus 300 · tap card' },
    steps: [
      { place: 'shoes', kind: 'buy', items: [['dressShoes', 1]], size: '265' },
      { place: 'bus', kind: 'bus', items: [['busTicket', 1]], route: '300' },
    ],
  },
  {
    id: 'm20', level: 2,
    ko: { title: '편의점 삼각김밥·우유 사고 카페에서 케이크 주문하기', say: '편의점에서 삼각김밥이랑 우유 사고, 카페에서 케이크 주문해!', hint: '1) 🏪 삼각김밥 1개 + 우유 1개  2) ☕ 케이크 1조각' },
    en: { title: 'Buy triangle kimbap and milk, then order cake at the cafe', say: 'Buy triangle kimbap and milk at the convenience store, then order cake at the cafe!', hint: '1) 🏪 1 triangle kimbap + 1 milk  2) ☕ 1 slice of cake' },
    steps: [
      { place: 'convenience', kind: 'buy', items: [['kimbapTri', 1], ['milk', 1]] },
      { place: 'cafe', kind: 'buy', items: [['cake', 1]] },
    ],
  },
  {
    id: 'm21', level: 2,
    ko: { title: '영화표 예매하고 식당에서 비빔밥 먹기', say: '영화관에서 영화표 예매하고, 식당에서 비빔밥 먹어!', hint: '1) 🎫 영화표 1장 (좌석 B2)  2) 🍜 비빔밥 1그릇' },
    en: { title: 'Book a movie ticket, then eat bibimbap', say: 'Book a movie ticket at the cinema, then eat bibimbap at the restaurant!', hint: '1) 🎫 1 ticket (seat B2)  2) 🍜 1 bibimbap' },
    steps: [
      { place: 'cinema', kind: 'ticket', items: [['ticket', 1]], seat: 'B2' },
      { place: 'restaurant', kind: 'buy', items: [['bibimbap', 1]] },
    ],
  },
  {
    id: 'm22', level: 2,
    ko: { title: '병원 처방전 받고 편의점에서 물 사기', say: '병원에서 처방전 받고, 편의점에서 물 사 와! 기침이 나요.', hint: '1) 🏥 기침이 나요 → 처방전  2) 🏪 생수 1개' },
    en: { title: 'Get a prescription, then buy water at the convenience store', say: 'Get a prescription at the hospital because you have a cough, then buy water at the convenience store!', hint: '1) 🏥 cough → prescription  2) 🏪 1 water' },
    steps: [
      { place: 'hospital', kind: 'hospital', items: [['prescription', 1]], symptom: 'cough' },
      { place: 'convenience', kind: 'buy', items: [['water', 1]] },
    ],
  },
  {
    id: 'm23', level: 2,
    ko: { title: '200번 버스 타고 카페에서 라떼 주문하기', say: '버스정류장에서 200번 버스 타고, 카페에서 라떼 주문해!', hint: '1) 🚌 200번 버스 · 교통카드  2) ☕ 라떼 1잔' },
    en: { title: 'Take bus 200, then order a latte at the cafe', say: 'Take bus 200 at the bus stop, then order a latte at the cafe!', hint: '1) 🚌 bus 200 · tap card  2) ☕ 1 latte' },
    steps: [
      { place: 'bus', kind: 'bus', items: [['busTicket', 1]], route: '200' },
      { place: 'cafe', kind: 'buy', items: [['latte', 1]] },
    ],
  },
  {
    id: 'm24', level: 3,
    ko: { title: '물 사고 운동화 사고 영화표 예매하기', say: '편의점에서 물 사고, 신발가게에서 운동화 사고, 영화관에서 영화표 예매해!', hint: '1) 🏪 생수 1개  2) 👟 운동화 (255)  3) 🎫 영화표 1장 (좌석 B2)' },
    en: { title: 'Buy water, buy sneakers, and book a movie ticket', say: 'Buy water at the convenience store, buy sneakers at the shoe store, and book a movie ticket at the cinema!', hint: '1) 🏪 1 water  2) 👟 sneakers (size 255)  3) 🎫 1 ticket (seat B2)' },
    steps: [
      { place: 'convenience', kind: 'buy', items: [['water', 1]] },
      { place: 'shoes', kind: 'buy', items: [['sneakers', 1]], size: '255' },
      { place: 'cinema', kind: 'ticket', items: [['ticket', 1]], seat: 'B2' },
    ],
  },
];

export const MISSION_MAP = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));
export const TOTAL_MISSIONS = MISSIONS.length; // 24

// ================= 미션 고르기 — 0% 중복 출제 엔진 =================
// · 아직 깨지 않은 미션(!done) 중에서만 고릅니다. 24개를 다 깰 때까지 완료한 미션은 다시 나오지 않아요.
// · 24개를 모두 깼으면 null → 플레이 화면이 완주 축하 팝업을 띄웁니다.
export function pickMission(missions = MISSIONS, doneMap = {}, lastId = null, rng = Math.random) {
  const pool = missions.filter((m) => !doneMap || !doneMap[m.id]);
  if (!pool.length) return null;
  let best = null; let bestScore = -Infinity;
  for (const m of pool) {
    let sc = rng() * 100;
    if (m.id === lastId) sc -= 500;   // 같은 미션 연속 출제 금지
    if (sc > bestScore) { bestScore = sc; best = m; }
  }
  return best;
}

// 미션 순서 감사: 새 판에서 24번 뽑으면 정확히 24개가 모두 1번씩 나오고, 25번째는 null 인지 확인
export function auditMissionOrder(missions = MISSIONS, rng = Math.random) {
  const done = {};
  const order = [];
  for (let i = 0; i < missions.length; i++) {
    const m = pickMission(missions, done, order[order.length - 1] || null, rng);
    if (!m) return { ok: false, reason: `null at ${i}`, order };
    if (done[m.id]) return { ok: false, reason: `duplicate ${m.id} at ${i}`, order };
    done[m.id] = true;
    order.push(m.id);
  }
  const extra = pickMission(missions, done, order[order.length - 1] || null, rng);
  if (extra) return { ok: false, reason: `extra after done: ${extra.id}`, order };
  return { ok: order.length === missions.length && new Set(order).size === missions.length, order };
}

// ================= 미션 표시 도우미 =================
export function missionStepCount(m) { return (m && m.steps && m.steps.length) || 0; }

export function stepItemsList(step) {
  return (step.items || []).map(([id, qty]) => ({ ...ITEMS[id], qty }));
}

export function itemsText(step, lang = 'ko') {
  return stepItemsList(step).map((it) => (lang === 'en' ? `${it.emoji} ${it.en} ×${it.qty}` : `${it.emoji} ${it.ko} ${it.qty}${it.unitKo}`)).join(lang === 'en' ? ', ' : ', ');
}

// 팝업·내비 배지에 쓰는 "이번 단계에서 할 일" 짧은 문장
export function stepRequirement(step, lang = 'ko') {
  const place = PLACE_MAP[step.place];
  const its = stepItemsList(step);
  if (step.kind === 'ticket') {
    const t = its[0];
    return lang === 'en'
      ? `🎫 ${t.qty} movie ticket${t.qty > 1 ? 's' : ''} · seat ${step.seat}`
      : `🎫 영화표 ${t.qty}장 · 좌석 ${step.seat}`;
  }
  if (step.kind === 'hospital') {
    const sy = SYMPTOMS[step.symptom];
    return lang === 'en' ? `🩺 Check in (${sy.en}) → 📄 Prescription` : `🩺 접수 (${sy.ko}) → 📄 처방전`;
  }
  if (step.kind === 'bus') {
    const r = BUS_ROUTES[step.route];
    return lang === 'en' ? `🚌 ${r.en} · tap transit card` : `🚌 ${r.ko} · 교통카드 찍기`;
  }
  const base = itemsText(step, lang);
  if (step.size) return lang === 'en' ? `${base} · size ${step.size}` : `${base} · 사이즈 ${step.size}`;
  return base;
}

export function missionSay(m, lang = 'ko') { return m[lang] ? m[lang].say : m.ko.say; }
export function missionTitle(m, lang = 'ko') { return m[lang] ? m[lang].title : m.ko.title; }

// ================= 영수증 문장 만들기 =================
function itemEnPhrase(it, qty) {
  return qty > 1 ? it.enMany.replace('{n}', qty) : it.enOne;
}
function joinKo(parts) {
  if (parts.length <= 1) return parts[0] || '';
  return parts.slice(0, -1).join(', ') + '하고 ' + parts[parts.length - 1];
}
function joinEn(parts) {
  if (parts.length <= 1) return parts[0] || '';
  return parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1];
}

/** 완료한 단계 하나 → 영수증/티켓/처방전/승차권 객체 */
export function buildReceipt({ missionId = null, step, mode = 'click', no = 'R-0001', ts = new Date().toISOString() }) {
  const place = PLACE_MAP[step.place];
  const its = stepItemsList(step);
  const lines = its.map((it) => ({ id: it.id, emoji: it.emoji, ko: it.ko, en: it.en, qty: it.qty, price: it.price, unitKo: it.unitKo }));
  let total = lines.reduce((n, l) => n + l.price * l.qty, 0);
  const receipt = {
    id: 'r' + Date.now().toString(36) + Math.floor(Math.random() * 999),
    no, ts, placeId: place.id, kind: step.kind || place.kind, missionId, mode,
    lines, total, size: step.size || null, seat: step.seat || null, symptom: step.symptom || null, route: step.route || null,
    titleKo: place.receiptTitle.ko, titleEn: place.receiptTitle.en,
    ko: '', en: '', itemsKo: '', itemsEn: '',
  };

  const shopper = place.ko.verb === '주문하기' ? '주문했어요' : '샀어요';
  const shopperEn = place.en.verb === 'order' ? 'ordered' : 'bought';

  if (step.kind === 'ticket') {
    const t = its[0];
    const nKo = t.qty > 1 ? `${t.qty}장` : '한 장';
    receipt.titleKo = '영화표'; receipt.titleEn = 'Movie ticket';
    receipt.ko = `영화관에서 영화표 ${nKo}을 예매했어요. 좌석은 ${step.seat}이에요.`;
    receipt.en = `I booked ${t.qty > 1 ? t.qty + ' movie tickets' : 'a movie ticket'} at the cinema. My seat is ${step.seat}.`;
    receipt.itemsKo = `영화표 ${t.qty}장 · 좌석 ${step.seat}`;
    receipt.itemsEn = `${t.qty} movie ticket${t.qty > 1 ? 's' : ''} · seat ${step.seat}`;
  } else if (step.kind === 'hospital') {
    const sy = SYMPTOMS[step.symptom];
    receipt.titleKo = '진료확인서 · 처방전'; receipt.titleEn = 'Medical certificate · Prescription';
    receipt.ko = `병원에서 접수하고 처방전을 받았어요. ${sy.ko}.`;
    receipt.en = `I checked in at the hospital and got a prescription. ${sy.en}.`;
    receipt.itemsKo = `접수 · 증상: ${sy.ko} → 처방전 1장`;
    receipt.itemsEn = `Check-in · symptom: ${sy.enShort} → 1 prescription`;
  } else if (step.kind === 'bus') {
    const r = BUS_ROUTES[step.route];
    receipt.titleKo = '버스 승차권 · 교통카드 영수증'; receipt.titleEn = 'Bus ticket · Transit card receipt';
    receipt.ko = `버스정류장에서 ${r.no}번 버스를 탔어요. ${r.toKo}에 가요.`;
    receipt.en = `I took bus ${r.no} at the bus stop. I am going to ${r.toEn}.`;
    receipt.itemsKo = `${r.no}번 버스 · ${r.toKo} 방면 · 교통카드`;
    receipt.itemsEn = `Bus ${r.no} · to ${r.toEn} · transit card`;
  } else if (step.place === 'shoes') {
    const it = its[0];
    receipt.ko = `신발가게에서 ${step.size} 사이즈 ${it.ko} ${it.qty}켤레를 샀어요.`;
    receipt.en = `I bought ${itemEnPhrase(it, it.qty)} in size ${step.size} at the shoe store.`;
    receipt.itemsKo = `${it.ko} ${it.qty}켤레 · ${step.size} 사이즈`;
    receipt.itemsEn = `${itemEnPhrase(it, it.qty)} · size ${step.size}`;
  } else {
    const koParts = lines.map((l) => `${l.ko} ${l.qty}${l.unitKo}`);
    const enParts = lines.map((l) => itemEnPhrase(ITEMS[l.id], l.qty));
    receipt.itemsKo = koParts.join(', ');
    receipt.itemsEn = enParts.join(', ');
    const tail = koParts[koParts.length - 1] || '';
    const lastCh = tail.slice(-1);
    const hasJong = lastCh && lastCh.charCodeAt(0) >= 0xac00 && ((lastCh.charCodeAt(0) - 0xac00) % 28) !== 0;
    const objParticle = hasJong ? '을' : '를';
    receipt.ko = `${place.ko.name}에서 ${joinKo(koParts)}${objParticle} ${place.ko.verb === '주문하기' ? '주문했어요' : '샀어요'}.`;
    const verbEn = place.en.verb === 'order' ? 'ordered' : 'bought';
    receipt.en = `I ${verbEn} ${joinEn(enParts)} at the ${place.en.name}.`;
  }
  return receipt;
}
