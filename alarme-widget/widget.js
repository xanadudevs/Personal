// Alarme aos 15 minutos de cada hora: conta o tempo e deixa as notificações agendadas no ntfy (ntfy.sh), que as envia para o telemóvel.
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

const both = c => ({ light: c, dark: c });
const S = system({ ground: both("#121214"), well: both("#232326"), ink: both("#FFFFFF"), gray: both("#FFFFFFB3"), accent: both("#FEC394"), muted: both("#FFFFFF8C") });
const { t, second, root } = S;

const AHEAD = 28;   // avisos agendados de cada vez. Ligar e desligar logo a seguir fica abaixo dos 60 pedidos seguidos do ntfy
const slotsOf = (now, add) => { const d = new Date(now); return Array.from({ length: 24 }, (_, h) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + add, h, 15).getTime()); };
const plan = ctx => {
  const [before, today, tomorrow, after] = [-1, 0, 1, 2].map(n => slotsOf(ctx.now, n));
  const coming = [...today, ...tomorrow, ...after].filter(at => at > ctx.now), next = coming[0];
  const last = [...before, ...today].filter(at => at <= ctx.now).pop();
  const isToday = at => new Date(at).getDate() === new Date(ctx.now).getDate();
  const day = isToday(next) ? today : tomorrow;
  return { coming, next, last, day, left: day.filter(at => at > ctx.now).length, isToday, index: day.indexOf(next) };
};
const clock = (ctx, at) => {
  const d = new Date(at), h = d.getHours(), m = String(d.getMinutes()).padStart(2, "0");
  return ctx.units?.hours === 12 ? (h % 12 || 12) + ":" + m + (h < 12 ? " AM" : " PM") : String(h).padStart(2, "0") + ":" + m;
};

// AVISOS. state.sent: as horas já agendadas no ntfy. Cada aviso tem a sua hora como número, por isso nunca sai repetido
const waiting = ctx => ctx.state.sent.filter(at => at > ctx.now);
const send = async (ctx, at, options) => { try { return (await fetch("https://ntfy.sh/" + ctx.state.topic + "/" + at / 1000, options)).ok; } catch { return false; } };
const schedule = async ctx => {
  const s = ctx.state, have = waiting(ctx), missing = plan(ctx).coming.slice(0, AHEAD).filter(at => !have.includes(at));
  const done = await Promise.all(missing.map(at => send(ctx, at, { method: "POST", body: "Passam 15 minutos da hora.", headers: { Delay: String(at / 1000), Title: "Alarme", Priority: "high", Tags: "alarm_clock" } })));
  s.sent = [...have, ...missing.filter((_, i) => done[i])].sort((a, b) => a - b);
  s.failed = done.includes(false);
};
const cancel = async ctx => {
  const have = waiting(ctx), done = await Promise.all(have.map(at => send(ctx, at, { method: "DELETE" })));
  ctx.state.sent = have.filter((_, i) => !done[i]);
  ctx.state.failed = done.includes(false);
};

const leading = { maxWidth: "infinity", frameAlign: "leading" };
const hero = (ctx, p, font) => VStack({ align: "leading", spacing: 2, ...leading },
  second("Próximo alarme", font),
  Text({ timerInterval: [ctx.now, p.next], countsDown: true, font: 34, weight: "bold", monospacedDigit: true, lineLimit: 1, minScale: 0.7, height: 41, accentable: true, ...leading }),
  t("às " + clock(ctx, p.next), 15, "semibold", { color: S.accent }));
const power = (ctx, o) => waiting(ctx).length
  ? S.quiet("Desligar", "toggle", {}, { icon: "bell-slash", height: 36, ...o })
  : S.main("Avisar", "toggle", {}, { icon: "bell", height: 36, ...o });
const status = (ctx, long) => {
  const s = ctx.state, on = waiting(ctx).length > 0;
  return second(s.failed ? (long ? "Falhou. Tenta daqui a 3 minutos" : "Falhou, tenta já") : on ? (long ? "Avisos no canal ntfy " : "ntfy: ") + s.topic : "Avisos desligados", 13, { ...leading, height: 16 });
};
const dots = (p, o) => Dots({ data: p.day.map(at => (at >= p.next ? 1 : 0)), columns: 6, gap: 0.3, color: S.accent, today: p.index, label: p.left + " alarmes por vir", ...o });
const count = p => (!p.isToday(p.next) ? p.left + " amanhã" : p.left === 1 ? "Falta 1 hoje" : "Faltam " + p.left + " hoje");
const bar = p => ZStack({ height: 8, maxWidth: "infinity" }, Progress({ timerInterval: [p.last, p.next] }));
// O quadro do dia: cada linha começa com a hora do seu primeiro alarme
const board = (ctx, p, height) => HStack({ spacing: 8, height },
  VStack({ spacing: 0, width: 68 }, [0, 6, 12, 18].map(i => second(clock(ctx, p.day[i]), 13, { height: height / 4, monospacedDigit: true, ...leading }))),
  dots(p, FULL));
const top = (ctx, p) => { const gap = Spacer({ minLength: 0 }); return VStack({ spacing: 0, align: "leading", height: 318, maxWidth: "infinity" },
  HStack({ spacing: 8, align: "top" }, hero(ctx, p, 15), HStack({ margin: { trailing: -4 } }, power(ctx, { height: 40, width: 116, padding: { horizontal: 10 } }))), gap, bar(p), gap,
  t(count(p), 17, "semibold", { ...leading, padding: { bottom: 8 } }), board(ctx, p, 144), gap, status(ctx, true)); };
const agenda = (ctx, p, n, height) => List({ id: "next", spacing: 0 },
  Header({ height: 32 }, t("A seguir", 17, "semibold", leading)),
  p.coming.slice(1, n + 1).map(at => HStack({ height, maxWidth: "infinity", spacing: 8 },
    t(clock(ctx, at), 15, "semibold", { monospacedDigit: true, ...leading }), second(p.isToday(at) ? "Hoje" : "Amanhã", 15))));

widget = {
  layout: 2,
  initialState: { on: false, topic: "", sent: [], failed: false },
  refreshMinutes: 180,
  async load(ctx) {   // só depois de ligado: junta os avisos das horas novas. Desligado: apaga os que ficaram
    if (ctx.state.on) await schedule(ctx);
    else if (waiting(ctx).length) await cancel(ctx);
  },
  actions: {
    async toggle(ctx) {
      const s = ctx.state;
      s.on = !waiting(ctx).length;
      if (!s.topic) s.topic = "hora" + Array.from({ length: 8 }, () => Math.floor(Math.random() * 10)).join("");
      await (s.on ? schedule(ctx) : cancel(ctx));
    },
  },
  timeline(ctx) {   // uma imagem em cada alarme, e à meia-noite
    const d = new Date(ctx.now), midnight = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
    return [...plan(ctx).coming.slice(0, 24), midnight].sort((a, b) => a - b).map(at => ({ at, state: {} }));
  },
  render(ctx) {
    const f = ctx.family, p = plan(ctx), card = { ...root, align: "leading", spacing: 0 }, wide = { maxWidth: "infinity" }, half = (ctx.width - 72) / 2;
    if (f === "small") return VStack(card, hero(ctx, p, 13), Spacer({ minLength: 0 }), power(ctx, { ...wide, margin: { horizontal: -4, bottom: -4 } }));
    if (f === "medium") return HStack({ ...root, spacing: 16 },
      VStack({ align: "leading", spacing: 0, ...FULL }, hero(ctx, p, 15), Spacer({ minLength: 0 }), power(ctx, { ...wide, margin: { leading: -4, bottom: -4 } })),
      VStack({ align: "leading", spacing: 8, width: 146 }, second(count(p), 15, leading), dots(p, FULL), status(ctx, false)));
    if (f === "extraWide") return HStack({ ...root, spacing: 32 }, VStack({ width: half }, top(ctx, p)), VStack({ spacing: 0, width: half, maxHeight: "infinity" }, agenda(ctx, p, 7, (ctx.height - 72) / 7)));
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
