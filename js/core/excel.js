// 🏙️ 리얼 라이프 3D 마을 — 전용 관리자 · 선생님 엑셀(.xlsx) 내보내기 (SheetJS 로컬 번들)
import {
  loadState, summary, deviceLearnerRow, sampleLearners, missionBreakdown, placeBreakdown,
  MISSIONS, MISSION_MAP, PLACE_MAP, getLearningLang,
} from './store.js?v=20261221-ctrl1';

function fmtDur(ms) {
  const s = Math.max(0, Math.round((ms || 0) / 1000));
  const m = Math.floor(s / 60); const r = s % 60;
  return m > 0 ? `${m}분 ${r}초` : `${r}초`;
}
function fmtTs(iso) {
  if (!iso) return '-';
  try { return new Date(iso).toLocaleString('ko-KR'); } catch (_) { return String(iso); }
}
function modeKo(m) {
  return m === 'voice' ? '말로' : m === 'key' ? '자판' : m === 'click' ? '클릭' : m === 'rescue' ? '그림 칩' : m === 'walk' ? '걸어가기' : (m || '-');
}
function levelKo(l) { return l === 3 ? '3단계 연속' : l === 2 ? '2단계 연속' : '단일'; }

export function buildWorkbook({ includeSample = true, state = null } = {}) {
  const XLSX = window.XLSX;
  if (!XLSX) throw new Error('no-xlsx');
  const s = state || loadState();
  const sm = summary(s);
  const device = deviceLearnerRow(s);
  const samples = includeSample ? sampleLearners() : [];
  const learners = [...samples, device];
  const missions = missionBreakdown({ includeSample, state: s });
  const places = placeBreakdown({ includeSample, state: s });
  const wb = XLSX.utils.book_new();

  const totalMissions = learners.reduce((n, l) => n + (l.missionIds ? l.missionIds.length : 0), 0);
  const totalReceipts = learners.reduce((n, l) => n + (l.receipts || 0), 0);
  const totalSentences = learners.reduce((n, l) => n + (l.sentences || 0), 0);
  const totalPlay = learners.reduce((n, l) => n + (l.playMs || 0), 0);

  // 1) 요약
  const summarySheet = [
    ['🏙️ 리얼 라이프 3D 마을 — 학습 기록 보고서'],
    ['생성 시각', fmtTs(new Date().toISOString())],
    ['포함 범위', includeSample ? `이 기기 실제 기록 + 샘플 학생 ${samples.length}명` : '이 기기 실제 기록만'],
    [],
    ['지표', '값'],
    ['학습자 수', learners.length],
    ['완료 미션 합계', `${totalMissions} / ${learners.length * MISSIONS.length}`],
    ['모은 영수증 합계', totalReceipts],
    ['말한 문장 합계', totalSentences],
    ['총 플레이 시간', fmtDur(totalPlay)],
    ['총 플레이 시간(분)', Math.round(totalPlay / 60000)],
    [],
    ['[이 기기 실제 기록]'],
    ['학습 언어', getLearningLang() === 'en' ? 'English (영고)' : '한국어 (말문클릭)'],
    ['오늘 말한 문장', sm.todaySentences],
    ['전체 말한 문장', sm.totalSentences],
    ['완료 미션', `${sm.doneCount}/${sm.totalMissionCount}`],
    ['모은 영수증', `${sm.bagCount}장 · ${sm.placesCollected}/${sm.totalPlaces} 장소`],
    ['말로 / 자판 / 클릭 / 그림 칩', `${sm.voice} / ${sm.typed} / ${sm.clicks} / ${sm.rescues}`],
    ['명령 성공', sm.commands],
    ['인식 실패', sm.fails],
    ['누적 플레이 시간', fmtDur(sm.playMs)],
    [],
    ['[장소별 영수증 수집]', '이 기기', '샘플'],
    ...places.map((p) => [`${p.emoji} ${p.nameKo} (${p.nameEn})`, p.realCount, p.sampleCount]),
    [],
    ['[최근 7일]', '말한 문장', '완료 단계', '플레이(초)'],
    ...sm.daily7.map((d) => [d.key, d.sentences || 0, d.steps || 0, Math.round((d.playMs || 0) / 1000)]),
  ];
  const ws1 = XLSX.utils.aoa_to_sheet(summarySheet);
  ws1['!cols'] = [{ wch: 34 }, { wch: 30 }, { wch: 12 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, ws1, '요약');

  // 2) 학습자별
  const lHead = ['이름', '구분', '학습 언어', '완료 미션', '영수증', '말한 문장', '말로', '자판', '클릭', '그림 칩 도움', '명령 성공', '플레이 시간(초)', '플레이 시간', '최근 활동'];
  const lRows = learners.map((l) => [
    l.name, l.demo ? '샘플' : '실제 기록', (l.lang || 'ko') === 'en' ? 'English' : '한국어',
    (l.missionIds || []).length, l.receipts || 0, l.sentences || 0, l.voice || 0, l.typed || 0, l.clicks || 0, l.rescues || 0, l.commands || 0,
    Math.round((l.playMs || 0) / 1000), fmtDur(l.playMs), fmtTs(l.lastAt),
  ]);
  const ws2 = XLSX.utils.aoa_to_sheet([lHead, ...lRows]);
  ws2['!cols'] = [{ wch: 24 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 8 }, { wch: 10 }, { wch: 7 }, { wch: 7 }, { wch: 7 }, { wch: 11 }, { wch: 10 }, { wch: 12 }, { wch: 12 }, { wch: 22 }];
  XLSX.utils.book_append_sheet(wb, ws2, '학습자별');

  // 3) 미션별 (24)
  const mHead = ['ID', '미션 (한국어)', 'Mission (English)', '단계', '장소', '이 기기 완료', '완료 시각', '방법', '샘플 완료 학생'];
  const mRows = missions.map((m) => [
    m.id, m.titleKo, m.titleEn, levelKo(m.level), m.places.map((pid) => PLACE_MAP[pid] ? PLACE_MAP[pid].ko.name : pid).join(' → '),
    m.done ? 'O' : 'X', fmtTs(m.at), m.done ? modeKo(m.mode) : '-', includeSample ? m.sampleDone : '',
  ]);
  const ws3 = XLSX.utils.aoa_to_sheet([mHead, ...mRows]);
  ws3['!cols'] = [{ wch: 7 }, { wch: 34 }, { wch: 40 }, { wch: 12 }, { wch: 22 }, { wch: 10 }, { wch: 22 }, { wch: 10 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, ws3, '미션별');

  // 4) 장소별 (8)
  const pHead = ['이모지', '장소', 'Place', '파는 것', '이 기기 영수증', '샘플 영수증'];
  const pRows = places.map((p) => [p.emoji, p.nameKo, p.nameEn, p.itemsKo, p.realCount, includeSample ? p.sampleCount : '']);
  const ws4 = XLSX.utils.aoa_to_sheet([pHead, ...pRows]);
  ws4['!cols'] = [{ wch: 6 }, { wch: 12 }, { wch: 16 }, { wch: 40 }, { wch: 12 }, { wch: 10 }];
  XLSX.utils.book_append_sheet(wb, ws4, '장소별');

  // 5) 영수증 도감 (이 기기 실제 영수증)
  const rHead = ['영수증 번호', '받은 시각', '장소', '종류', '내용', '합계(원)', '한국어 문장', 'English sentence', '미션', '방법'];
  const rRows = (s.bag || []).map((r) => [
    r.no, fmtTs(r.ts), PLACE_MAP[r.placeId] ? PLACE_MAP[r.placeId].ko.name : r.placeId,
    r.titleKo || r.kind, r.itemsKo || '', r.total || 0, r.ko || '', r.en || '',
    r.missionId ? (MISSION_MAP[r.missionId] ? MISSION_MAP[r.missionId].ko.title : r.missionId) : '자유 명령', modeKo(r.mode),
  ]);
  const ws5 = XLSX.utils.aoa_to_sheet([rHead, ...rRows]);
  ws5['!cols'] = [{ wch: 12 }, { wch: 20 }, { wch: 12 }, { wch: 20 }, { wch: 34 }, { wch: 10 }, { wch: 44 }, { wch: 52 }, { wch: 28 }, { wch: 10 }];
  XLSX.utils.book_append_sheet(wb, ws5, '영수증도감');

  // 6) 학습기록
  const gHead = ['시각', '학습자', '구분', '한 일', '장소', '언어', '방법', '말·입력'];
  const gRows = [];
  learners.forEach((l) => {
    (l.log || []).forEach((g) => {
      const pl = g.placeId && PLACE_MAP[g.placeId] ? PLACE_MAP[g.placeId].ko.name : (g.placeId || '-');
      const what = g.type === 'mission' ? `미션 완료: ${MISSION_MAP[g.missionId] ? MISSION_MAP[g.missionId].ko.title : g.missionId}`
        : g.type === 'command' ? '자유 명령' : `단계 완료${g.stepIndex ? ' ' + g.stepIndex : ''}`;
      gRows.push([fmtTs(g.ts), l.name, l.demo ? '샘플' : '실제 기록', what, pl, g.lang === 'en' ? 'English' : '한국어', modeKo(g.mode), g.text || '']);
    });
  });
  gRows.sort((a, b) => String(b[0]).localeCompare(String(a[0])));
  const ws6 = XLSX.utils.aoa_to_sheet([gHead, ...gRows.slice(0, 600)]);
  ws6['!cols'] = [{ wch: 22 }, { wch: 22 }, { wch: 10 }, { wch: 30 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(wb, ws6, '학습기록');

  // 7) 날짜별 (이 기기 최근 7일)
  const dHead = ['날짜', '말한 문장', '완료 단계', '완료 미션', '플레이 시간(초)'];
  const dRows = sm.daily7.map((d) => [d.key, d.sentences || 0, d.steps || 0, d.missions || 0, Math.round((d.playMs || 0) / 1000)]);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([dHead, ...dRows]), '날짜별');

  return wb;
}

export function exportLearningReport({ includeSample = true, state = null } = {}) {
  const XLSX = window.XLSX;
  const wb = buildWorkbook({ includeSample, state });
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}_${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
  const filename = `리얼라이프3D마을_학습기록_${stamp}.xlsx`;
  XLSX.writeFile(wb, filename);
  return { filename, sheets: wb.SheetNames };
}
