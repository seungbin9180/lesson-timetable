const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { textAlign: "leading", maxWidth: "infinity", frameAlign: "leading" };
const APP = "https://claude.ai/artifact/43t7AxHEGsUj8bWY3haHGH";
const INK = { light: "#241A29", dark: "#F1EBF3" }, GRAY = { light: "#241A29B3", dark: "#F1EBF3B3" }, GROUND = { light: "#FFFFFF", dark: "#1A141E" };
const PLUM = { light: "#6B4A80", dark: "#CDB4DE" }, TRACK = { light: "#241A291F", dark: "#F1EBF32E" };
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });
const second = (s, font = 13, o = {}) => t(s, font, "regular", { color: GRAY, ...o });

// Dates, as in start.js: a day is the count of calendar days since Jan 1 1970.
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);

const WEEK = "일월화수목금토", OLD = 2 * DAY + 3600000;
const hm = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const sayDay = (day, today) => day === today ? "오늘" : day === today + 1 ? "내일" : partsOf(day).month + "월 " + partsOf(day).n + "일 (" + WEEK[partsOf(day).weekday] + ")";
const msAt = (day, min) => { const p = partsOf(day); return new Date(p.year, p.month - 1, p.n, 0, min).getTime(); };

// The coming 14 days, worked out from the weekly rules and the single changes. So the widget stays right between 2 syncs.
function coming(ctx) {
  const today = dayOf(ctx.now, ctx.timeZone), last = today + 13, view = settingsOf(ctx).option, out = [];
  for (const it of ctx.state.items) {
    if (view === "레슨만" && it.mine || view === "개인 시간만" && !it.mine) continue;
    const from = dayOf(it.from, "UTC"), until = it.until ? dayOf(it.until, "UTC") : Infinity, own = ctx.state.changes.filter(c => c.id === it.id);
    const add = (day, c) => { if (day < today || day > last || c?.off) return; const start = c?.start >= 0 ? c.start : it.start, len = c?.minutes > 0 ? c.minutes : it.minutes;
      const at = msAt(day, start), end = at + len * 60000; if (end > ctx.now) out.push({ id: it.id + day, name: c?.name || it.name, place: c?.place || it.place, mine: it.mine, day, start, len, at, end }); };
    for (let day = today; day <= last; day++) if (day >= from && day <= until && (day - from) % 7 === 0) { const c = own.find(x => dayOf(x.on, "UTC") === day); if (!c?.to) add(day, c); }
    for (const c of own) if (c.to) add(dayOf(c.to, "UTC"), c);
  }
  return { today, list: out.sort((a, b) => a.at - b.at) };
}
const text = v => (typeof v === "string" ? v.trim() : ""), num = v => (Number.isFinite(v) ? v : -1), isDay = v => /^\d{4}-\d{2}-\d{2}$/.test(text(v)) ? v : "";

// What is left until the item, or the end of one that runs, or a word if no sync came for 2 days.
const left = (ctx, x, z, o) => ctx.state.at > 0 && ctx.now - ctx.state.at >= OLD ? second("오래된 정보", z, o) : ctx.now >= x.at ? second(hm(x.start + x.len) + "까지", z, o)
  : x.at - ctx.now < DAY ? Text({ date: x.at, style: "relative", font: z, color: PLUM, weight: "semibold", lineLimit: 1, ...o }) : second(x.mine ? "개인 시간" : "레슨", z, o);
const when = (ctx, x, today) => ctx.now >= x.at ? "지금" : sayDay(x.day, today);
const RIGHT = { textAlign: "trailing", maxWidth: "infinity", frameAlign: "trailing" };
// The hero of the wide families: day and place, the time, who.
const hero = (ctx, x, today) => Link(APP, VStack({ align: "leading", spacing: 0, ...LEFT }, HStack({ spacing: 8, maxWidth: "infinity" }, second([when(ctx, x, today), x.place].filter(Boolean).join(" · "), 15, { layoutPriority: 1 }), left(ctx, x, 15, RIGHT)),
  t(hm(x.start), 34, "bold", { color: PLUM, accentable: true, padding: { top: 2 }, ...LEFT }), t(x.name, 17, "semibold", { ...LEFT, padding: { top: 4 }, minScale: 0.8, privacy: true })));
const row = (x, h, today, long) => HStack({ spacing: 8, height: h, align: "center", ...LEFT }, VStack({ align: "leading", spacing: 4, width: long ? 56 : 42 }, t(hm(x.start), 13, "semibold", { color: PLUM }), long ? second(x.len + "분", 13) : second(" ", 13)),
  VStack({ align: "leading", spacing: 4, ...LEFT }, t(x.name, 13, "semibold", { ...LEFT, privacy: true }), second(long ? [sayDay(x.day, today), x.mine ? "개인" : x.place].filter(Boolean).join(" · ") : sayDay(x.day, today), 13, LEFT)));
// Hours of each of the next 7 days, the column of today in the full accent.
function week(ctx, h, today) {
  const { list } = coming(ctx), days = daysFrom(today, 7).map(d => list.filter(x => x.day === d).reduce((a, x) => a + x.len, 0) / 60), top = Math.max(1, ...days);
  return VStack({ align: "leading", spacing: 10, ...LEFT }, t("앞으로 7일 일정 시간", 15, "semibold", LEFT),
    HStack({ spacing: 8, align: "bottom", maxWidth: "infinity" }, days.map((v, i) => VStack({ spacing: 4, maxWidth: "infinity" },
      second(v ? String(Math.round(v * 10) / 10) : "0", 13), ZStack({ align: "bottom", height: h, maxWidth: "infinity" }, RoundedRectangle({ radius: 5, height: Math.max(6, v / top * h), maxWidth: "infinity", fill: v ? { color: PLUM, opacity: i ? 0.5 : 1 } : TRACK })),
      t(WEEK[partsOf(today + i).weekday], 13, i ? "regular" : "semibold", { color: i ? GRAY : INK })))));
}

widget = {
  layout: 2,
  settings: { option: { title: "보여줄 일정", type: "list", choices: ["전체", "레슨만", "개인 시간만"], default: "전체" } },
  initialState: { at: 0, items: [], changes: [] },
  refreshMinutes: 60,
  async load(ctx) {
    const d = storage.get("data", null), at = d && typeof d.at === "string" ? Date.parse(d.at) : NaN, rows = v => (Array.isArray(v) ? v : []).filter(x => x && typeof x === "object");
    ctx.state.at = isNaN(at) ? 0 : at;
    ctx.state.items = rows(d?.items).filter(x => text(x.name) && isDay(x.from) && num(x.start) >= 0 && num(x.minutes) > 0).slice(0, 60)
      .map(x => ({ id: text(x.id), name: text(x.name), mine: x.mine === true, from: isDay(x.from), until: isDay(x.until), start: x.start, minutes: x.minutes, place: text(x.place) }));
    ctx.state.changes = rows(d?.changes).filter(x => isDay(x.on)).slice(0, 40)
      .map(x => ({ id: text(x.id), on: isDay(x.on), to: isDay(x.to), off: x.off === true, start: num(x.start), minutes: num(x.minutes), name: text(x.name), place: text(x.place) }));
  },
  // A picture at each start and end of the next 2 days, at midnight, and when the data grows old.
  timeline(ctx) {
    const { list } = coming(ctx), at = new Set();
    for (const x of list.filter(x => x.at < ctx.now + 2 * DAY).slice(0, 8)) { at.add(x.at - 3600000); at.add(x.at); at.add(x.end); }
    const next = [...at].filter(a => a > ctx.now).map(a => ({ at: a, state: {} })).concat(midnights(ctx.now));
    if (ctx.state.at) next.push({ at: ctx.state.at + OLD, state: {} });
    return next.filter(e => e.at > ctx.now).sort((a, b) => a.at - b.at);
  },
  relevantNow(ctx) { const x = coming(ctx).list[0]; return !!x && x.at - ctx.now <= 3600000; },
  render(ctx) {
    const f = ctx.family, H = ctx.height, { today, list } = coming(ctx), x = list[0], rest = list.slice(1, 25);
    const base = { containerBackground: { linear: [GROUND, GROUND] }, tint: PLUM, color: INK, lineGap: 3, padding: 4, spacing: 0, align: "leading", ...FULL };
    if (!x) { const small = f === "small" || f === "medium", none = ctx.state.at > 0;
      return VStack({ ...base, frameAlign: "leading" }, Link(APP, VStack({ align: "leading", spacing: 0, ...LEFT }, Icon("calendar", { font: small ? 34 : 96, style: "duotone", color: PLUM, fill: TRACK, label: "시간표" }), Spacer({ minLength: 8 }),
        t(none ? "2주 안에 일정 없음" : "시간표 준비 중", small ? 17 : 28, "bold", { ...LEFT, lineLimit: 2 }), second(none ? "레슨 시간표" : "곧 가져와요", 15, { ...LEFT, padding: { top: 6 } })))); }
    if (f === "small") return VStack({ ...base, padding: { horizontal: 4, bottom: 4 } }, List({ id: "next", spacing: 0 }, Header({ height: 32 }, t("일정", 15, "semibold", LEFT)), list.slice(0, 25).map((r, i) => VStack({ align: "leading", spacing: 0, height: H - 68, ...LEFT },
      t(hm(r.start), 34, "bold", { color: PLUM, accentable: true, ...LEFT }), t(r.name, 13, "semibold", { ...LEFT, padding: { top: 2 }, privacy: true }), Spacer({ minLength: 0 }), i || r.at - ctx.now >= DAY ? second(when(ctx, r, today), 13, LEFT) : left(ctx, r, 13, LEFT)))));
    const pages = (title, pitch, z, long) => rest.length ? List({ id: "next", spacing: 0 }, Header({ height: 32 }, t(title, z, "semibold", { ...LEFT, minScale: 0.8 })), rest.map(r => row(r, pitch, today, long)))
      : VStack({ align: "leading", spacing: 6, ...FULL, frameAlign: "topLeading" }, t(title, z, "semibold", LEFT), second("더 잡힌 일정 없음", 13, LEFT));
    if (f === "medium") return HStack({ ...base, align: "top", spacing: 12, padding: { horizontal: 4, bottom: 4 } }, Link(APP, VStack({ align: "leading", spacing: 0, width: 112, height: H - 40, padding: 0, margin: { top: 4 } }, second(when(ctx, x, today), 15, LEFT),
      t(hm(x.start), 34, "bold", { color: PLUM, accentable: true, padding: { top: 2 }, ...LEFT }), t(x.name, 15, "semibold", { ...LEFT, padding: { top: 4 }, minScale: 0.86, privacy: true }), Spacer({ minLength: 0 }), left(ctx, x, 13, LEFT))), pages("그다음", (H - 68) / 2, 15, false));
    if (f === "extraWide") return HStack({ ...base, align: "top", spacing: 32, padding: { horizontal: 4, bottom: 4 } },
      VStack({ align: "leading", spacing: 0, ...FULL, padding: { top: 4 } }, hero(ctx, x, today), Spacer({ minLength: 16 }), week(ctx, 130, today)), VStack(FULL, pages("그다음 일정", (H - 68) / 5, 17, true)));
    const xl = f === "extraLarge", n = xl ? 5 : 4, pitch = (H - 36 - 88 - 8 - 32 - (xl ? 136 : 0)) / n;
    return VStack({ ...base, padding: { horizontal: 4, top: 4, bottom: xl ? 4 : 0 } }, VStack({ height: 88, maxWidth: "infinity" }, hero(ctx, x, today)),
      VStack({ ...FULL, padding: { top: 8 } }, pages("그다음 일정", pitch, 17, true)), xl ? VStack({ height: 132, maxWidth: "infinity", frameAlign: "bottom" }, week(ctx, 50, today)) : null);
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const { list: [x] } = coming(ctx); return x ? VStack({ spacing: 0 }, Icon("calendar", { font: 15, label: "다음 일정" }), t(hm(x.start), 15, "semibold", { color: "primary", minScale: 0.6 })) : Icon("calendar", { font: 28, label: "잡힌 일정 없음" }); },
    rectangular: ctx => { const { today, list: [x] } = coming(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT }, x ? [Text((ctx.now >= x.at ? "지금" : sayDay(x.day, today)) + " " + hm(x.start), { font: 15, weight: "semibold", lineLimit: 1 }), Text(x.name, { font: 15, lineLimit: 1, privacy: true }), Text(x.place || x.len + "분", { font: 15, color: "secondary", lineLimit: 1 })] : [Text("레슨 시간표", { font: 15, weight: "semibold", lineLimit: 1 }), Text("잡힌 일정 없음", { font: 15, lineLimit: 1 })]); },
    inline: ctx => { const { list: [x] } = coming(ctx); return Text(x ? hm(x.start) + " " + x.name.slice(0, 14) : "잡힌 일정 없음", { privacy: true }); },
  },
};
