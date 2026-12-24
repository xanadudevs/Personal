// Alarme de hora a hora: quanto falta para o próximo, e os alarmes do dia como 1 ponto cada.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o, hidden: undefined })),
    quiet: (label, action, args, o) => Button({ action, args, hidden: o?.hidden }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o, hidden: undefined })),
    round: (icon, label, action, args, o) => Button({ action, args, hidden: o?.hidden }, Icon(icon, { label, font: 17, color: gray, width: 32, height: 32, ...o, hidden: undefined })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    pair: (title, line, font = 15, o = {}) => VStack({ align: "leading", spacing: font > 13 ? 6 : 4, maxWidth: "infinity", frameAlign: "leading" }, t(title, font, "semibold", o), line ? t(line, font, "regular", { color: gray, ...o }) : null),
    chip: (value, font = 15, o = {}) => t(value, font, "bold", { color: ground, background: accent, cornerRadius: 10, height: 36, padding: { horizontal: 8 }, ...o }),
    box: (o, ...kids) => VStack({ align: "leading", spacing: 6, padding: 12, background: well, cornerRadius: 16, ...o }, kids),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const both = c => ({ light: c, dark: c });
const S = system({ ground: both("#121214"), well: both("#232326"), ink: both("#FFFFFF"), gray: both("#FFFFFFB3"), accent: both("#FEC394"), muted: both("#FFFFFF8C") });
const { t, second, root } = S;

// Cada ritmo: os minutos do dia em que há alarme, e as colunas do quadro de pontos
const QUARTER = "Às :15 de cada hora", TWICE = "Às :00 e às :15", GAP = "De 1h15 em 1h15";
const hours = Array.from({ length: 24 }, (_, h) => h * 60);
const RHYTHMS = {
  [QUARTER]: { minutes: hours.map(m => m + 15), columns: 6, strip: 12 },
  [TWICE]: { minutes: hours.flatMap(m => [m, m + 15]), columns: 8, strip: 24 },
  [GAP]: { minutes: Array.from({ length: 20 }, (_, i) => i * 75), columns: 5, strip: 10 },
};
const alarmsOf = (now, add, minutes) => { const d = new Date(now); return minutes.map(m => new Date(d.getFullYear(), d.getMonth(), d.getDate() + add, 0, m).getTime()); };
const plan = ctx => {
  const rhythm = RHYTHMS[settingsOf(ctx).option] ?? RHYTHMS[QUARTER];
  const [before, today, tomorrow, after] = [-1, 0, 1, 2].map(n => alarmsOf(ctx.now, n, rhythm.minutes));
  const coming = [...today, ...tomorrow, ...after].filter(at => at > ctx.now), next = coming[0];
  const last = [...before, ...today].filter(at => at <= ctx.now).pop();
  const isToday = at => at < alarmsOf(ctx.now, 1, [0])[0];
  const day = isToday(next) ? today : tomorrow, left = day.filter(at => at > ctx.now).length;
  return { ...rhythm, coming, next, last, day, left, isToday, index: day.indexOf(next) };
};
const clock = (ctx, at) => {
  const d = new Date(at), h = d.getHours(), m = String(d.getMinutes()).padStart(2, "0");
  return ctx.units?.hours === 12 ? (h % 12 || 12) + ":" + m + (h < 12 ? " AM" : " PM") : String(h).padStart(2, "0") + ":" + m;
};
const leading = { maxWidth: "infinity", frameAlign: "leading" };

const hero = (ctx, p, font) => VStack({ align: "leading", spacing: 2, ...leading },
  second("Próximo alarme", font),
  Text({ timerInterval: [ctx.now, p.next], countsDown: true, font: 34, weight: "bold", monospacedDigit: true, lineLimit: 1, minScale: 0.7, height: 41, accentable: true, ...leading }),
  t("às " + clock(ctx, p.next), 15, "semibold", { color: S.accent }));
const dots = (p, columns, o) => Dots({ data: p.day.map(at => (at >= p.next ? 1 : 0)), columns, gap: 0.3, color: S.accent, today: p.index, label: p.left + " alarmes por tocar", ...o });
const count = p => (!p.isToday(p.next) ? p.left + " amanhã" : p.left === 1 ? "Falta 1 hoje" : "Faltam " + p.left + " hoje");
const bar = p => ZStack({ height: 8, maxWidth: "infinity" }, Progress({ timerInterval: [p.last, p.next] }));
// O quadro do dia: cada linha começa com a hora do seu primeiro alarme
const board = (ctx, p, height) => {
  const rows = p.day.length / p.columns, h = height / rows;
  return HStack({ spacing: 8, height },
    VStack({ spacing: 0, width: 68 }, Array.from({ length: rows }, (_, r) => second(clock(ctx, p.day[r * p.columns]), 13, { height: h, monospacedDigit: true, ...leading }))),
    dots(p, p.columns, { ...FULL }));
};
const top = (ctx, p) => VStack({ spacing: 0, align: "leading", height: 318, maxWidth: "infinity" },
  hero(ctx, p, 15), Spacer({ minLength: 0 }), bar(p), Spacer({ minLength: 0 }),
  t(count(p), 17, "semibold", { ...leading, padding: { bottom: 8 } }), board(ctx, p, 164));
const agenda = (ctx, p, n, height) => List({ id: "next", spacing: 0 },
  Header({ height: 32 }, t("A seguir", 17, "semibold", leading)),
  p.coming.slice(1, n + 1).map(at => HStack({ height, maxWidth: "infinity", spacing: 8 },
    t(clock(ctx, at), 15, "semibold", { monospacedDigit: true, ...leading }), second(p.isToday(at) ? "Hoje" : "Amanhã", 15))));

widget = {
  layout: 2,
  settings: { option: { title: "Ritmo", type: "list", choices: [QUARTER, TWICE, GAP], default: QUARTER } },
  initialState: {},
  refreshMinutes: 360,
  timeline(ctx) {   // uma imagem em cada alarme, e à meia-noite
    const midnight = alarmsOf(ctx.now, 1, [0])[0];
    return [...new Set([...plan(ctx).coming.slice(0, 26), midnight])].sort((a, b) => a - b).map(at => ({ at, state: {} }));
  },
  render(ctx) {
    const f = ctx.family, p = plan(ctx), card = { ...root, align: "leading", spacing: 0 };
    if (f === "small") return VStack(card, hero(ctx, p, 13), Spacer({ minLength: 0 }), dots(p, p.strip, { maxWidth: "infinity", height: 22 }));
    if (f === "medium") return HStack({ ...root, spacing: 16 },
      VStack({ align: "leading", spacing: 0, ...FULL }, hero(ctx, p, 15), Spacer({ minLength: 0 }), bar(p)),
      VStack({ align: "leading", spacing: 8, width: 138 }, second(count(p), 15, leading), dots(p, p.columns, { ...FULL })));
    if (f === "extraWide") return HStack({ ...root, spacing: 32 }, VStack({ width: (ctx.width - 72) / 2 }, top(ctx, p)), VStack({ spacing: 0, width: (ctx.width - 72) / 2, maxHeight: "infinity" }, agenda(ctx, p, 7, (ctx.height - 72) / 7)));
    if (f === "extraLarge") return VStack({ ...card, spacing: 16 }, top(ctx, p), agenda(ctx, p, 4, (ctx.height - 40 - 318 - 16 - 32) / 4));
    return VStack(card, top(ctx, p));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => VStack({ spacing: 2 }, Icon("alarm", { font: 17, style: "fill", label: "Próximo alarme" }), Text(clock(ctx, plan(ctx).next).split(" ")[0], { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 })),
    rectangular: ctx => { const p = plan(ctx); return VStack({ align: "leading", spacing: 3, ...leading },
      Text("Próximo alarme", { font: 15, weight: "semibold", lineLimit: 1 }), Text("às " + clock(ctx, p.next), { font: 15, lineLimit: 1 }), Progress({ timerInterval: [p.last, p.next] })); },
    inline: ctx => Text("Próximo alarme " + clock(ctx, plan(ctx).next)),
  },
};
