// 레슨 시간표 위젯 (Scriptable 앱용)
// 앱의 "설정 > 기기 연결과 위젯"에서 복사하면 아래 CFG 에 내 저장소 주소와 연결 키가 들어간다. 키가 든 채로 남에게 보내지 않는다.
const CFG = __CFG__;

const p2 = n => String(n).padStart(2, '0'), WEEK = '일월화수목금토';
const ymd = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const D = s => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c); };
const add = (s, n) => { const d = D(s); d.setDate(d.getDate() + n); return ymd(d); };
const diff = (a, b) => Math.round((D(a) - D(b)) / 864e5);
const hm = m => p2(Math.floor(m / 60)) + ':' + p2(m % 60);
const at = (s, m) => { const d = D(s); d.setMinutes(m); return d; };

const dyn = (l, d) => Color.dynamic(new Color(l), new Color(d));
const BG = dyn('#ffffff', '#1a141e'), INK = dyn('#241a29', '#f1ebf3'), SOFT = dyn('#71667a', '#aca0b3'), ACC = dyn('#c23c22', '#ff9d85');
const COL = ['#e07a5f', '#5b86d6', '#d9a32e', '#8f6fd1', '#3f9f97', '#d2648f', '#8a9f3a', '#a3805a'];

// 앱(index.html)의 occs() 와 같은 규칙: 매주 반복 + 회차별 이동과 휴강
function upcoming(T, kind, now) {
  const a = ymd(now), b = add(a, 13), out = [], by = {};
  for (const m of Object.values(T.marks || {})) by[m.lid] = Object.assign(by[m.lid] || {}, m.d);
  for (const id in T.lessons || {}) {
    const l = T.lessons[id], ms = by[id] || {}, ds = new Set(), st = (T.students || {})[l.sid];
    if (l.me ? kind === '레슨' : !st || kind === '개인') continue;
    const ok = s => s >= l.from && (!l.until || s <= l.until) && diff(s, l.from) % 7 === 0;
    for (let s = a > l.from ? add(a, (7 - diff(a, l.from) % 7) % 7) : l.from; s <= b && (!l.until || s <= l.until); s = add(s, 7)) ds.add(s);
    for (const k in ms) if (ms[k].to && ok(k)) ds.add(k);
    for (const o of ds) {
      const m = ms[o] || {}, date = m.to || o, start = m.start ?? l.start, dur = m.dur ?? l.dur;
      if (date < a || date > b || m.status === 'cancel' || at(date, start + dur) <= now) continue;
      out.push({ name: l.me ? m.title ?? l.title : st.name, me: !!l.me, color: l.me ? null : COL[(st.color | 0) % 8], place: m.place ?? l.place ?? '', date, start, dur, from: at(date, start), to: at(date, start + dur) });
    }
  }
  return out.sort((x, y) => x.from - y.from);
}

const fm = FileManager.local(), cache = fm.joinPath(fm.documentsDirectory(), 'lesson-timetable.json');
async function getData() {
  let why = '';
  try {
    const r = new Request('https://api.github.com/repos/' + CFG.repo + '/contents/' + CFG.path + '?t=' + Date.now());
    r.headers = { Authorization: 'Bearer ' + CFG.token, Accept: 'application/vnd.github.raw+json', 'X-GitHub-Api-Version': '2022-11-28' };
    r.timeoutInterval = 12;
    const s = await r.loadString(), code = r.response.statusCode;
    if (code === 401) why = '연결 키 만료';
    else if (code === 404) why = '저장된 시간표 없음';
    else if (code !== 200) why = '연결 안 됨';
    else { const j = JSON.parse(s); if (j.app !== 'lesson-timetable') throw 0; fm.writeString(cache, s); return { T: j.data, why }; }
  } catch (e) { why = '연결 안 됨'; }
  // 인터넷이 안 되면 마지막으로 받은 시간표를 보여 준다
  try { return { T: JSON.parse(fm.readString(cache)).data, why }; } catch (e) { return { T: null, why }; }
}

const now = new Date(), td = ymd(now);
const say = s => s === td ? '오늘' : diff(s, td) === 1 ? '내일' : D(s).getMonth() + 1 + '월 ' + D(s).getDate() + '일 (' + WEEK[D(s).getDay()] + ')';
function txt(to, s, size, color, weight = 'regular') {
  const t = to.addText(String(s));
  t.font = Font[weight + 'SystemFont'](size); t.textColor = color; t.lineLimit = 1; t.minimumScaleFactor = 0.75;
  return t;
}
const column = (to, w) => { const s = to.addStack(); s.layoutVertically(); if (w) s.size = new Size(w, 0); return s; };

function hero(to, x, big, why) {
  const on = x.from <= now;
  txt(to, on ? '지금' : say(x.date), 13, on ? ACC : SOFT, 'medium');
  txt(to, hm(x.start), big, INK, 'semibold');
  to.addSpacer(2);
  txt(to, x.name, 16, INK, 'semibold');
  if (x.place) txt(to, x.place, 13, SOFT);
  to.addSpacer();
  if (why) txt(to, why, 12, ACC, 'medium');
  else if (on) txt(to, hm(x.start + x.dur) + '까지', 13, SOFT);
  else if (x.from - now < 864e5) { const d = to.addDate(x.from); d.applyRelativeStyle(); d.font = Font.mediumSystemFont(13); d.textColor = ACC; d.lineLimit = 1; d.minimumScaleFactor = 0.7; }
  else txt(to, x.dur + '분', 13, SOFT);
}
function row(to, x) {
  const s = to.addStack(); s.centerAlignContent(); s.spacing = 8;
  const bar = s.addStack(); bar.size = new Size(4, 30); bar.cornerRadius = 2; bar.backgroundColor = x.color ? new Color(x.color) : SOFT;
  const c = column(s);
  txt(c, x.name, 14, INK, 'semibold');
  txt(c, [say(x.date) + ' ' + hm(x.start), x.place].filter(Boolean).join(' · '), 12, SOFT);
  s.addSpacer();
}

function build(f, L, why) {
  const w = new ListWidget(), x = L[0];
  // 다음에 화면이 달라질 때(시작, 끝)와 15분 뒤 중 빠른 쪽. 실제 간격은 iOS 가 정한다
  const next = L.flatMap(o => [o.from, o.to]).filter(d => d > now).sort((a, b) => a - b)[0];
  w.refreshAfterDate = new Date(Math.min(now.getTime() + 9e5, next ? next.getTime() + 1000 : Infinity));
  w.url = URLScheme.forRunningScript();
  if (f.startsWith('accessory')) {
    const none = why || '일정 없음';
    if (f === 'accessoryInline') w.addText(x ? hm(x.start) + ' ' + x.name : none);
    else if (f === 'accessoryCircular') {
      w.addAccessoryWidgetBackground = true;
      const a = w.addText(x ? x.from <= now ? '지금' : x.date === td ? '오늘' : WEEK[D(x.date).getDay()] + '요일' : '일정'); a.font = Font.systemFont(11); a.centerAlignText();
      const b = w.addText(x ? hm(x.start) : '없음'); b.font = Font.semiboldSystemFont(16); b.minimumScaleFactor = 0.6; b.lineLimit = 1; b.centerAlignText();
    } else {
      const line = (s, font) => { const t = w.addText(s); t.font = font; t.lineLimit = 1; };
      line(x ? (x.from <= now ? '지금' : say(x.date)) + ' ' + hm(x.start) : '레슨 시간표', Font.semiboldSystemFont(15));
      line(x ? x.name : none, Font.systemFont(15));
      if (x) line(x.place || x.dur + '분', Font.systemFont(13));
    }
    return w;
  }
  w.backgroundColor = BG; w.setPadding(14, 16, 14, 16);
  if (!x) {
    txt(w, '레슨 시간표', 13, SOFT, 'medium'); w.addSpacer();
    const t = txt(w, why || '2주 안에 잡힌 일정이 없어요', 17, INK, 'semibold'); t.lineLimit = 3;
    if (why) { w.addSpacer(4); const h = txt(w, '앱의 설정에서 연결을 확인해 주세요', 12, SOFT); h.lineLimit = 2; }
    return w;
  }
  if (f === 'small') { hero(w, x, 34, why); return w; }
  if (f === 'medium') {
    const h = w.addStack(); h.topAlignContent();
    hero(column(h, 118), x, 34, why); h.addSpacer(14);
    const r = column(h); r.spacing = 7;
    if (L.length > 1) L.slice(1, 4).forEach(o => row(r, o)); else txt(r, '그다음 일정 없음', 13, SOFT);
    h.addSpacer(); return w;
  }
  const top = w.addStack(); top.size = new Size(0, 118); top.layoutVertically(); hero(top, x, 40, why);
  w.addSpacer(14);
  const list = column(w); list.spacing = 8; L.slice(1, Device.screenSize().height < 800 ? 5 : 6).forEach(o => row(list, o));
  if (L.length < 2) txt(list, '그다음 일정 없음', 13, SOFT);
  w.addSpacer(); return w;
}

// 위젯을 누르면 앞으로 2주 일정을 목록으로 보여 준다
async function table(L, why) {
  const t = new UITable(); t.showSeparators = true; let d = '';
  const put = (a, b, head) => { const r = new UITableRow(); r.isHeader = !!head; r.height = b ? 56 : 44; r.addText(a, b || undefined); t.addRow(r); };
  if (why) put(why + (L.length ? ' · 마지막으로 받은 시간표예요' : ''));
  if (!L.length) put('2주 안에 잡힌 일정이 없어요');
  for (const x of L) { if (x.date !== d) put(say(d = x.date), '', true); put(hm(x.start) + '–' + hm(x.start + x.dur) + '  ' + x.name, x.place); }
  await t.present();
}

const { T, why } = await getData();
const kind = config.runsInWidget ? String(args.widgetParameter || '').trim() : '';
const L = T ? upcoming(T, kind, now) : [];
if (config.runsInWidget) Script.setWidget(build(config.widgetFamily || 'small', L, why));
else await table(L, why);
Script.complete();
