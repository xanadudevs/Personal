"use client";

import { useEffect, useRef } from "react";

// Cabeçalho da viagem a Nova Iorque nos dias antes da partida: cidade à noite
// com neve a cair. Quanto menos dias faltam, mais neve há no chão e no ar. Tem
// árvore de Natal até aos Reis e fogo de artifício a 31 de dezembro e 1 de janeiro.

const SKY = "#14284b";
const W = 400;
const GROUND = 150;
// A cidade repete-se para os lados, para encher ecrãs largos sem ampliar.
const SIDES = [-4, -3, -2, -1, 1, 2, 3, 4];
// [x, largura, altura]
const FAR = [[0, 34, 62], [30, 26, 84], [62, 30, 70], [96, 24, 96], [150, 30, 80], [186, 26, 104], [228, 34, 76], [268, 24, 92], [300, 36, 68], [344, 26, 88], [372, 28, 64]];
const NEAR = [[0, 28, 44], [34, 32, 58], [70, 24, 40], [140, 30, 52], [176, 26, 38], [206, 32, 62], [286, 30, 48], [322, 26, 66], [354, 46, 42]];
const WINDOWS = NEAR.flatMap(([x, w, h]) => {
  const out: { x: number; y: number; n: number }[] = [];
  for (let wx = x + 5; wx < x + w - 4; wx += 7) for (let y = GROUND - h + 7; y < GROUND - 12; y += 9) out.push({ x: wx, y, n: (wx * 7 + y * 13) % 10 });
  return out;
});

export default function NovaIorqueNeve({ daysLeft }: { daysLeft: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const near = 1 - Math.min(daysLeft, 30) / 30; // 0 = falta um mês ou mais, 1 = é hoje
  const now = new Date();
  const md = (now.getMonth() + 1) * 100 + now.getDate();
  const tree = md >= 1201 || md <= 106;
  const fireworks = md === 1231 || md === 101;
  const snow = 5 + near * 11;

  // A barra do telemóvel acompanha a cor do céu.
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    const before = meta?.getAttribute("content");
    meta?.setAttribute("content", SKY);
    return () => {
      if (before) meta?.setAttribute("content", before);
    };
  }, []);

  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const flakes = Array.from({ length: Math.round(50 + near * 70) }, () => {
      const z = Math.random();
      return { x: Math.random(), y: Math.random(), r: 0.8 + z * 2, v: 14 + z * 32, s: Math.random() * 7 };
    });
    let w = 0;
    let h = 0;
    let frame = 0;
    let last = 0;
    let onScreen = true;

    const draw = (ms: number) => {
      const dt = Math.min((ms - last) / 1000, 0.05);
      last = ms;
      g.clearRect(0, 0, w, h);
      if (fireworks) {
        [0, 1, 2].forEach((k) => {
          const t = (ms / 1900 + k / 3) % 1;
          const turn = Math.floor(ms / 1900 + k / 3) * 3 + k;
          const cx = w * (0.2 + ((turn * 37) % 65) / 100);
          const cy = h * (0.15 + ((turn * 23) % 30) / 100);
          g.fillStyle = ["#ffd23f", "#ff6b6b", "#8fe3ff"][turn % 3];
          g.globalAlpha = 1 - t;
          for (let a = 0; a < 18; a++) {
            const d = 52 * Math.sqrt(t) * (a % 2 ? 1 : 0.65);
            g.beginPath();
            g.arc(cx + Math.cos((a * Math.PI) / 9) * d, cy + Math.sin((a * Math.PI) / 9) * d + 14 * t * t, 1.8, 0, 7);
            g.fill();
          }
        });
        g.globalAlpha = 1;
      }
      g.fillStyle = "#fff";
      for (const f of flakes) {
        f.y += (f.v * dt) / h;
        if (f.y > 1.02) {
          f.y = -0.02;
          f.x = Math.random();
        }
        g.globalAlpha = 0.35 + f.r / 5;
        g.beginPath();
        g.arc(f.x * w + Math.sin(ms / 1400 + f.s) * 8, f.y * h, f.r, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    };
    const loop = (ms: number) => {
      draw(ms);
      frame = requestAnimationFrame(loop);
    };
    // Parado quando não se vê (poupa bateria) ou com "reduzir movimento".
    const start = () => {
      cancelAnimationFrame(frame);
      if (still.matches) draw(600);
      else if (onScreen) frame = requestAnimationFrame(loop);
    };
    const size = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * ratio;
      c.height = h * ratio;
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      start();
    });
    const seen = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      start();
    });
    size.observe(c);
    seen.observe(c);
    still.addEventListener("change", start);
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      seen.disconnect();
      still.removeEventListener("change", start);
    };
  }, [near, fireworks]);

  const top = GROUND - snow;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" style={{ background: `linear-gradient(${SKY},#35568a)` }}>
      <style>{`
        @keyframes ny-taxi{from{transform:translateX(0)}to{transform:translateX(${W}px)}}
        .ny-taxi{animation:ny-taxi 16s linear infinite}
        @media (prefers-reduced-motion:reduce){.ny-taxi{animation:none;transform:translateX(236px)}}
      `}</style>
      <svg viewBox={`0 0 ${W} ${GROUND}`} preserveAspectRatio="xMidYMax meet" className="absolute inset-x-0 bottom-0 h-[150px] w-full overflow-visible">
        <g id="ny-cidade">
        <g fill="#2b477a">
          {FAR.map(([x, w, h]) => (
            <rect key={x} x={x} y={GROUND - h} width={w} height={h} />
          ))}
          {/* Chrysler */}
          <path d="M186 47q13-24 13-38q0 14 13 38z" />
        </g>
        {/* Empire State */}
        <path fill="#1d3461" d="M100 150V72h6V46h6V32h6V22h3V4h2v18h3v10h6v14h6v26h6v78z" />
        <g fill="#0f1f3d">
          {NEAR.map(([x, w, h]) => (
            <rect key={x} x={x} y={GROUND - h} width={w} height={h} />
          ))}
        </g>
        <g fill="#fff">
          {NEAR.map(([x, w, h]) => (
            <rect key={x} x={x - 1} y={GROUND - h - 1 - near * 2} width={w + 2} height={2 + near * 3} rx="1.5" />
          ))}
        </g>
        <g fill="#ffd76a">
          {WINDOWS.filter((p) => p.n < 3 + near * 4).map((p) => (
            <rect key={`${p.x}-${p.y}`} x={p.x} y={p.y} width="3" height="4" />
          ))}
        </g>
        </g>
        {SIDES.map((k) => (
          <use key={k} href="#ny-cidade" x={k * W} />
        ))}
        {tree && (
          <g transform={`translate(262 ${top + 3})`}>
            <rect x="-2" y="-6" width="4" height="6" fill="#5b3a22" />
            <path fill="#1f7a4a" d="M0-52L-10-34H-5L-15-20H-8L-19-5H19L8-20H15L5-34H10z" />
            {[[-3, -37, 0], [4, -30, 1], [-7, -24, 2], [1, -20, 0], [9, -12, 2], [-11, -9, 1], [-2, -10, 0]].map(([x, y, k]) => (
              <circle key={`${x}${y}`} cx={x} cy={y} r="1.8" fill={["#ff5a4f", "#ffd23f", "#8fe3ff"][k]} />
            ))}
            <path fill="#ffd23f" d="M0-60l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z" />
          </g>
        )}
        <path fill="#fff" d={`M${-4 * W} ${top}q50 -5 100 0${"t100 0".repeat(35)}V150H${-4 * W}z`} />
        <g className="ny-taxi">
          {[...SIDES, 0].map((k) => (
            <g key={k} transform={`translate(${k * W} ${top - 13})`}>
              <path fill="#f7b900" d="M1 13V7q0-2 3-2h4l4-5h12l5 5h5q4 0 4 4v4z" />
              <path fill="#14284b" d="M10 5l3-3.5h4V5zM19 5V1.5h4L26 5z" />
              <rect x="15" y="-3" width="6" height="3" fill="#fff" />
              <circle cx="9" cy="13" r="3" fill="#191919" />
              <circle cx="29" cy="13" r="3" fill="#191919" />
            </g>
          ))}
        </g>
      </svg>
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
