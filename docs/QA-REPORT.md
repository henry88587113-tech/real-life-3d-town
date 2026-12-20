# ✅ 리얼 라이프 3D 마을 — 자동 QA 리포트

- 실행 시각: 2026-12-20 15:15:58
- 통과: **152 / 152** (라이브 https://henry88587113-tech.github.io/real-life-3d-town/)

| 실행 | 스테이지 | 통과 |
|---|---|---|
| local | d1 | 23/23 |
| live | d1 | 23/23 |
| local | d2 | 28/28 |
| live | d2 | 28/28 |
| local | mobile | 22/22 |
| live | mobile | 22/22 |
| local | fallback | 3/3 |
| live | fallback | 3/3 |

## 라이브(live) 검증 항목 전체

- ✅ [desktop] 홈: 제목/CTA 존재
- ✅ [desktop] 홈: 🏠 홈 → playon-3d/#/ 링크 — `https://henry88587113-tech.github.io/playon-3d/#/`
- ✅ [desktop] UI 7개국어 드롭다운 — `['ko', 'en', 'ja', 'zh', 'vi', 'id', 'es']`
- ✅ [desktop] 홈: 가로 넘침 0px — `{'docW': 1280, 'innerW': 1280, 'bodyW': 1280, 'bad': []}`
- ✅ [desktop] 플레이: 3D 진입 & 첫 미션 배정 — `{'missionId': 'm20', 'stepIndex': 0, 'steps': 2, 'phase': 'go', 'playMode': 'listen', 'lang': 'ko', 'slow': True, 'use2d`
- ✅ [desktop] 플레이: 캔버스 렌더 크기
- ✅ [desktop] 상단 1줄 📍 내비 배지 문구 — `편의점 앞으로 가세요 →`
- ✅ [desktop] 데스크톱: 왼쪽 미션 패널 표시
- ✅ [desktop] PC 자판 연속 이동 (KeyD 0.65초) — `moved=2.56 anim=walk {'x': 0, 'y': 0, 'z': 5.7, 'anim': 'idle', 'moving': False}->{'x': 2.56, 'y': 0, 'z': 5.7, 'anim': `
- ✅ [desktop] 키를 떼면 이동 정지 — `{'x': 2.56, 'y': 0, 'z': 5.7, 'anim': 'idle', 'moving': False}->{'x': 2.56, 'y': 0, 'z': 5.7, 'anim': 'idle', 'moving': `
- ✅ [desktop] PC 방향키(↑) 이동 — `{'x': 2.56, 'y': 0, 'z': 5.7, 'anim': 'idle', 'moving': False}->{'x': 2.56, 'y': 0, 'z': 3.83, 'anim': 'idle', 'moving':`
- ✅ [desktop] 목표 앞 도착 → [👆 클릭하세요] 표시 — `door`
- ✅ [desktop] [👆 클릭] → 가게 팝업 열림
- ✅ [desktop] 빈 선택 → 혼냄 없는 힌트 & 팝업 유지 — `무엇을 살지 골라 주세요!`
- ✅ [desktop] 정답 선택 → 영수증 카드 — `{'missionId': 'm20', 'stepIndex': 0, 'steps': 2, 'phase': 'receipt', 'playMode': 'listen', 'lang': 'ko', 'slow': True, '`
- ✅ [desktop] 영수증 문장 자동 읽기(TTS) — `{'text': '편의점에서 삼각김밥 1개하고 우유 1개를 샀어요.', 'lang': 'ko-KR', 'rate': 0.8, 'tag': 'receipt-auto', 'ts': 1797747047415}`
- ✅ [desktop] 영수증 한/영 문장 표시 — `편의점에서 삼각김밥 1개하고 우유 1개를 샀어요. / I bought a triangle kimbap and a carton of milk at the convenience store.`
- ✅ [desktop] 24개 미션 완주 & 미션 ID 중복 0% — `n=24 unique=24 steps=36`
- ✅ [desktop] 완주 축하 팝업 표시
- ✅ [desktop] 완주: 영수증 도감 24+장 수집 — `37`
- ✅ [desktop] 완주: 축하 팝업에 [🔄 다시 도전하기]
- ✅ [desktop] [🔄 다시 도전하기] → 미션 초기화 + 도감 보존 — `done=0 bag=37 phase=go round=1 completeOpen=False mission=m18`
- ✅ [desktop] 콘솔 오류 0 · 404 0 · pageerror 0 (파트1) — `{'console': [], 'http': [], 'pageerror': []}`
- ✅ [desktop] 모드 B 전환 (🎤 말로 시키기)
- ✅ [desktop] 알 수 없는 명령 → 친절한 말풍선 — `무슨 말인지 모르겠어요. 예) 편의점 가서 물 사 (가서 뭐해)`
- ✅ [desktop] 모드 B 2번 실패 → 명령 구조 칩 3개 — `chips=3`
- ✅ [desktop] 구조 칩 명령 → 아바타가 실제로 걸어가 실행 — `phase=receipt popup=False receipt=True`
- ✅ [desktop] 모드 B 미션 명령 → 영수증 — `receipt`
- ✅ [desktop] 무공백 명령 "카페가서라떼주문해" → 걸어가 자동 주문·영수증 — `walked=28.8 receipt=True`
- ✅ [desktop] 자유 명령 영수증(카페) — `카페 영수증`
- ✅ [desktop] 방향 명령 "왼쪽으로 가" — `{'x': 10.32, 'y': 0, 'z': -10.32, 'anim': 'point', 'moving': False}->{'x': 6.72, 'y': 0, 'z': -10.32, 'anim': 'idle', 'm`
- ✅ [desktop] 없는 상품 → 다른 가게를 부드럽게 안내 — `편의점에는 운동화이(가) 없어요! 👟 신발가게에 가 보세요.`
- ✅ [desktop] 🇺🇸 English(영고) 전환 + 영어 명령 제안 — `Go to the cafe and order a slice of cake`
- ✅ [desktop] 영어 명령 실행 → 영수증(영어 문장) — `I ordered a slice of cake at the cafe.`
- ✅ [desktop] 모드 A 2번 실패 → 큰 그림 칩 3개 구제(혼냄 0) — `chips=3`
- ✅ [desktop] 구제 칩 클릭 → 바닥 화살표 따라 걸어가 [👆 클릭하세요] — `door`
- ✅ [desktop] 구제 후 팝업 정답 → 영수증 — `receipt`
- ✅ [desktop] [🔊 AI 안내 듣기] 0.75배속 TTS — `{'text': '식당에서 김밥 하나랑 물 주세요!', 'lang': 'ko-KR', 'rate': 0.75, 'tag': 'mission', 'ts': 1797747275589}`
- ✅ [desktop] 따라 말하기 인식 성공 → 아바타 자동 이동 → 가게 앞 — `door`
- ✅ [desktop] 2D 마을 지도 우회 진입 · 장소 타일 8개 — `tiles=8`
- ✅ [desktop] 2D: 타일 클릭 → 가게 앞 도착 — `door`
- ✅ [desktop] 2D: 팝업 정답 → 영수증 — `receipt`
- ✅ [desktop] 🎒 영수증 도감: 수집 카드/장소 표시 — `cards=5 places=3`
- ✅ [desktop] 도감: 🔊 다시 듣기(TTS) — `{'text': '병원에서 접수하고 처방전을 받았어요. 배가 아파요.', 'lang': 'ko-KR', 'rate': 0.85, 'tag': 'bag', 'ts': 1797747301587}`
- ✅ [desktop] 도감: 🇺🇸 영어 문장 다시 듣기 — `{'text': 'I checked in at the hospital and got a prescription. I have a stomachache.', 'lang': 'en-US', 'rate': 0.85, 't`
- ✅ [desktop] 관리자: 샘플 데이터(🧪) 기본 표시 — `🧪 샘플 데이터 표시 중 — 가상의 학생 기록이 함께 보여요 demoRows=26`
- ✅ [desktop] 관리자: 실제 기록만 보기 전환 — `✅ 이 기기의 실제 기록만 표시 중 demoRows=0`
- ✅ [desktop] 관리자: 엑셀 .xlsx 다운로드 — `리얼라이프3D마을_학습기록_20261220_1515.xlsx 59967B sheets=['요약', '학습자별', '미션별', '장소별', '영수증도감', '학습기록', '날짜별']`
- ✅ [desktop] 엑셀 파일 무결성 (시트 7개) — `sheets=7`
- ✅ [desktop] PWA manifest · 서비스 워커 등록 — `{'manifest': True, 'sw': True, 'reg': True, 'theme': '#16a566'}`
- ✅ [desktop] 콘솔 오류 0 · 404 0 · pageerror 0 — `{'console': [], 'http': [], 'pageerror': []}`
- ✅ [mobile] 홈(390): 가로 넘침 0px — `{'docW': 390, 'innerW': 390, 'bodyW': 390, 'bad': ['A:403', 'nav-how:479']}`
- ✅ [mobile] 모바일 3D 오픈 비율 80%+ — `stage=753px / vh=844px = 89.2%`
- ✅ [mobile] 모바일 상단바 슬림(≤52px) — `{'x': 0, 'y': 0, 'w': 390, 'h': 47, 'b': 47, 'r': 390, 'disp': 'flex', 'vis': 'visible'}`
- ✅ [mobile] 모바일 하단 슬림바 1줄(≤48px) — `{'x': 0, 'y': 800, 'w': 390, 'h': 44, 'b': 844, 'r': 390, 'disp': 'flex', 'vis': 'visible'}`
- ✅ [mobile] 모바일 7개국어 드롭다운 접근
- ✅ [mobile] 모바일 미션 정보 패널 기본 접힘
- ✅ [mobile] 모바일 상단 1줄 내비 배지 (겹침 없음) — `nav.b=93 hud.y=97 hud.b=133 card.y=139 card.b=295 dock.y=742`
- ✅ [mobile] 좌하단 작은 패드(≤130px·화면 안) — `{'x': 8, 'y': 606, 'w': 110, 'h': 110, 'b': 716, 'r': 118, 'disp': 'grid', 'vis': 'visible'}`
- ✅ [mobile] 우하단 퀵 칩(화면 안) — `{'x': 307, 'y': 573, 'w': 75, 'h': 143, 'b': 716, 'r': 382, 'disp': 'flex', 'vis': 'visible'}`
- ✅ [mobile] 모바일 가로 넘침 0px — `docW=390 bodyW=390 vw=390`
- ✅ [mobile] 모바일 미션 카드 문구 표시 — `신발가게에서 구두 사고, 버스정류장에서 300번 버스 타!`
- ✅ [mobile] 모바일 [👆 클릭하세요] 큰 버튼 (≥150px·패드/퀵칩과 안 겹침) — `{'hidden': False, 'w': 162, 'h': 58, 'x': 114, 'y': 546, 'b': 604, 'r': 276, 'padTop': 606, 'padRight': 118, 'quickLeft'`
- ✅ [mobile] 모바일 가게 팝업: 화면 안에 쏙 (가로/세로 넘침 0) — `{'w': 370, 'h': 598, 'x': 10, 'y': 124, 'b': 723, 'vw': 390, 'vh': 844, 'scrollable': False, 'ctaBottom': 709, 'bodyH': `
- ✅ [mobile] 모바일: 정답 → 영수증 카드 — `receipt`
- ✅ [mobile] 모바일 영수증 카드 화면 안 (주 버튼 접근 가능) — `{'x': 14, 'y': 167, 'w': 362, 'h': 516, 'b': 683, 'btnBottom': 590, 'vw': 390, 'vh': 844, 'scrollH': 510, 'clientH': 510`
- ✅ [mobile] 모바일 모드 B 도크 전환
- ✅ [mobile] 모바일 모드 B: 입력줄·퀵칩·패드 겹침 없음 — `{'dockTop': 712, 'dockH': 82, 'quickBottom': 690, 'padBottom': 690, 'inputH': 38, 'inputW': 283, 'vw': 390}`
- ✅ [mobile] 모바일 무공백 명령 → 아바타 이동 → 영수증 — `phase=receipt`
- ✅ [mobile] 모바일 ▲ 미션 정보 패널 펼침 — `{'open': True, 'y': 421, 'b': 798, 'h': 377, 'stageH': 753, 'vh': 844}`
- ✅ [mobile] 모바일(모드 B) 3D 비율 80%+ — `89.2%`
- ✅ [mobile] 모바일 2D 지도: 가로 넘침 0px · 타일 8개 — `{'docW': 390, 'innerW': 390, 'bodyW': 390, 'bad': []}`
- ✅ [mobile] 모바일 콘솔 오류 0 · 404 0 · pageerror 0 — `{'console': [], 'http': [], 'pageerror': []}`
- ✅ [webgl-off] WebGL 차단 → 2D 마을 지도 안전 화면 — `fallback=1 btn2d=1`
- ✅ [webgl-off] 안전 화면 → 2D 지도(#/play?mode=2d) 정상 동작 — `https://henry88587113-tech.github.io/real-life-3d-town/#/play?mode=2d`
- ✅ [webgl-off] pageerror 0 — `[]`
