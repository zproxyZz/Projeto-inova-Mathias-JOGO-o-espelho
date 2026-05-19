import { useEffect, useMemo, useRef, useState } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import soulSprite from "@/assets/jacobina-soul-detailed.png";

/**
 * Mini-game: top-down. O jogador (ponto dourado) precisa alcançar
 * a saída antes que a alma interior (silhueta) o pegue.
 * Controles: WASD ou setas. Toque também funciona (arrastar).
 */

// Dimensões em "células" (devem ser ímpares para o backtracker funcionar).
const CELLS_W = 11;
const CELLS_H = 9;
const ROWS = CELLS_H * 2 + 1;
const COLS = CELLS_W * 2 + 1;

/**
 * Gera um labirinto perfeito (toda célula é alcançável) usando
 * recursive backtracking. Retorna uma matriz onde 1 = parede e 0 = livre.
 */
function generateMaze(): number[][] {
  const grid: number[][] = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => 1),
  );
  const visited = Array.from({ length: CELLS_H }, () =>
    Array.from({ length: CELLS_W }, () => false),
  );
  const stack: [number, number][] = [[0, 0]];
  visited[0][0] = true;
  grid[1][1] = 0;

  while (stack.length) {
    const [cy, cx] = stack[stack.length - 1];
    const dirs: [number, number][] = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ];
    // shuffle
    for (let i = dirs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [dirs[i], dirs[j]] = [dirs[j], dirs[i]];
    }
    let moved = false;
    for (const [dy, dx] of dirs) {
      const ny = cy + dy;
      const nx = cx + dx;
      if (ny < 0 || nx < 0 || ny >= CELLS_H || nx >= CELLS_W) continue;
      if (visited[ny][nx]) continue;
      visited[ny][nx] = true;
      // abre a célula e a parede entre elas
      grid[ny * 2 + 1][nx * 2 + 1] = 0;
      grid[cy * 2 + 1 + dy][cx * 2 + 1 + dx] = 0;
      stack.push([ny, nx]);
      moved = true;
      break;
    }
    if (!moved) stack.pop();
  }
  // Abre rotas de fuga adicionais: derruba ~18% das paredes internas
  // (não as bordas) para criar atalhos e múltiplos caminhos.
  const extraOpenings = Math.floor(CELLS_W * CELLS_H * 0.35);
  for (let i = 0; i < extraOpenings; i++) {
    const r = 1 + Math.floor(Math.random() * (ROWS - 2));
    const c = 1 + Math.floor(Math.random() * (COLS - 2));
    if (grid[r][c] !== 1) continue;
    // só derruba paredes "entre" células, não pilares estruturais
    const horizontalGap = grid[r]?.[c - 1] === 0 && grid[r]?.[c + 1] === 0;
    const verticalGap = grid[r - 1]?.[c] === 0 && grid[r + 1]?.[c] === 0;
    if (horizontalGap || verticalGap) grid[r][c] = 0;
  }
  return grid;
}

const START: [number, number] = [1, 1];
const EXIT: [number, number] = [ROWS - 2, COLS - 2];

// BFS: próximo passo do perseguidor em direção ao alvo (recebe o grid).
function nextStep(
  grid: number[][],
  from: [number, number],
  to: [number, number],
): [number, number] {
  const [sr, sc] = from;
  const [tr, tc] = to;
  if (sr === tr && sc === tc) return from;
  const visited = new Set<string>([`${sr},${sc}`]);
  const queue: { pos: [number, number]; first: [number, number] | null }[] = [
    { pos: [sr, sc], first: null },
  ];
  while (queue.length) {
    const { pos, first } = queue.shift()!;
    const [r, c] = pos;
    if (r === tr && c === tc) return first ?? from;
    for (const [dr, dc] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const nr = r + dr;
      const nc = c + dc;
      const key = `${nr},${nc}`;
      if (visited.has(key) || isWallIn(grid, nr, nc)) continue;
      visited.add(key);
      queue.push({
        pos: [nr, nc],
        first: first ?? [nr, nc],
      });
    }
  }
  return from;
}

const isWallIn = (grid: number[][], r: number, c: number) =>
  r < 0 || c < 0 || r >= ROWS || c >= COLS || grid[r][c] === 1;

type Props = {
  onWin: () => void;
  onCaught: () => void;
  /** chamado a cada movimento da alma — passa proximidade 0..1 (1 = próxima) */
  onProximity?: (p: number) => void;
};

export function Maze({ onWin, onCaught, onProximity }: Props) {
  const isMobile = useIsMobile();
  // grid gerado uma vez por instância — sempre solúvel
  const grid = useMemo(() => generateMaze(), []);
  const [player, setPlayer] = useState<[number, number]>(START);
  // alma começa no canto oposto, em célula livre garantida
  const [soul, setSoul] = useState<[number, number]>([1, COLS - 2]);
  const [dying, setDying] = useState(false);
  const [moveCount, setMoveCount] = useState(0);
  const playerRef = useRef(player);
  playerRef.current = player;
  const moveCountRef = useRef(0);
  moveCountRef.current = moveCount;
  const ended = useRef(false);

  // Movimento programático (compartilhado por teclado e D-pad)
  const move = (dr: number, dc: number) => {
    if (ended.current) return;
    setPlayer(([r, c]) => {
      const nr = r + dr;
      const nc = c + dc;
      if (isWallIn(grid, nr, nc)) return [r, c];
      setMoveCount((m) => m + 1);
      return [nr, nc];
    });
  };

  // Movimento do jogador
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (ended.current) return;
      let dr = 0,
        dc = 0;
      const k = e.key.toLowerCase();
      if (k === "arrowup" || k === "w") dr = -1;
      else if (k === "arrowdown" || k === "s") dr = 1;
      else if (k === "arrowleft" || k === "a") dc = -1;
      else if (k === "arrowright" || k === "d") dc = 1;
      else return;
      e.preventDefault();
      move(dr, dc);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [grid]);

  // Vitória
  useEffect(() => {
    if (ended.current) return;
    if (player[0] === EXIT[0] && player[1] === EXIT[1]) {
      ended.current = true;
      onWin();
    }
  }, [player, onWin]);

  // Alma persegue — velocidade CONSIDERAVELMENTE menor: ~600ms por passo,
  // e ainda pula 1 em 3 batidas. Resultado bem mais lento que o jogador.
  useEffect(() => {
    let beat = 0;
    const id = window.setInterval(() => {
      if (ended.current) return;
      beat++;
      if (beat % 3 === 0) return; // pula 1 em 3 → ~66% dessa cadência já lenta
      setSoul((s) => {
        const next = nextStep(grid, s, playerRef.current);
        const dist = Math.abs(next[0] - playerRef.current[0]) + Math.abs(next[1] - playerRef.current[1]);
        const maxDist = ROWS + COLS;
        const proximity = Math.max(0, Math.min(1, 1 - dist / maxDist));
        onProximity?.(proximity);
        if (next[0] === playerRef.current[0] && next[1] === playerRef.current[1]) {
          ended.current = true;
          setDying(true);
          // cena de captura mais longa antes de devolver o controle
          setTimeout(onCaught, 2800);
        }
        return next;
      });
    }, 600);
    return () => window.clearInterval(id);
  }, [onCaught, grid, onProximity]);

  // Render
  const cellSize = 22;
  return (
    <>
    <div
      className="relative mx-auto select-none"
      style={{
        width: COLS * cellSize,
        height: ROWS * cellSize,
        maxWidth: "92vw",
      }}
      tabIndex={0}
    >
      <svg
        viewBox={`0 0 ${COLS * cellSize} ${ROWS * cellSize}`}
        className="block w-full h-auto"
        style={{ imageRendering: "pixelated" }}
      >
        {/* paredes */}
        {grid.map((row, r) =>
          row.map((cell, c) =>
            cell === 1 ? (
              <g key={`w-${r}-${c}`}>
                {/* bloco de pedra escura com leve variação por célula */}
                <rect
                  x={c * cellSize}
                  y={r * cellSize}
                  width={cellSize}
                  height={cellSize}
                  fill={(r * 7 + c * 3) % 5 === 0 ? "oklch(0.26 0.03 45)" : "oklch(0.30 0.04 50)"}
                />
                {/* junta de argamassa */}
                <rect
                  x={c * cellSize}
                  y={r * cellSize}
                  width={cellSize}
                  height={1}
                  fill="oklch(0.18 0.02 40)"
                />
                <rect
                  x={c * cellSize}
                  y={r * cellSize}
                  width={1}
                  height={cellSize}
                  fill="oklch(0.18 0.02 40)"
                />
                {/* highlight superior (luz de vela) */}
                <rect
                  x={c * cellSize + 1}
                  y={r * cellSize + 1}
                  width={cellSize - 2}
                  height={1}
                  fill="oklch(0.55 0.12 65 / 0.45)"
                />
                {/* musgo ocasional */}
                {(r * c + r) % 11 === 0 && (
                  <rect
                    x={c * cellSize + 2}
                    y={r * cellSize + cellSize - 4}
                    width={cellSize - 4}
                    height={3}
                    fill="oklch(0.45 0.1 140 / 0.55)"
                  />
                )}
              </g>
            ) : (
              <g key={`f-${r}-${c}`}>
                {/* piso em ladrilho português alternado */}
                <rect
                  x={c * cellSize}
                  y={r * cellSize}
                  width={cellSize}
                  height={cellSize}
                  fill={(r + c) % 2 === 0 ? "oklch(0.14 0.02 40)" : "oklch(0.11 0.02 250)"}
                />
                {/* padrão azulejo: pequeno losango central */}
                {(r + c) % 2 === 0 && (
                  <polygon
                    points={`${c * cellSize + cellSize / 2},${r * cellSize + 4} ${c * cellSize + cellSize - 4},${r * cellSize + cellSize / 2} ${c * cellSize + cellSize / 2},${r * cellSize + cellSize - 4} ${c * cellSize + 4},${r * cellSize + cellSize / 2}`}
                    fill="oklch(0.22 0.06 250 / 0.4)"
                  />
                )}
              </g>
            ),
          ),
        )}
        {/* decoração temática: tochas, crucifixos, relógios, caveiras */}
        {grid.map((row, r) =>
          row.map((cell, c) => {
            if (cell !== 1) return null;
            const seed = (r * 13 + c * 7) % 23;
            if (seed > 4) return null;
            const cx = c * cellSize + cellSize / 2;
            const cy = r * cellSize + cellSize / 2;
            // tocha
            if (seed === 0) {
              return (
                <g key={`d-${r}-${c}`} style={{ pointerEvents: "none" }}>
                  <rect x={cx - 1} y={cy} width={2} height={cellSize / 2} fill="oklch(0.35 0.06 40)" />
                  <ellipse cx={cx} cy={cy - 1} rx={3} ry={5} fill="oklch(0.85 0.2 65)">
                    <animate attributeName="ry" values="4;6;4" dur="0.6s" repeatCount="indefinite" />
                  </ellipse>
                  <ellipse cx={cx} cy={cy - 1} rx={1.5} ry={3} fill="oklch(0.95 0.15 90)" />
                </g>
              );
            }
            // crucifixo
            if (seed === 1) {
              return (
                <g key={`d-${r}-${c}`} fill="oklch(0.7 0.12 75 / 0.7)" style={{ pointerEvents: "none" }}>
                  <rect x={cx - 0.5} y={cy - 5} width={1} height={10} />
                  <rect x={cx - 3} y={cy - 2} width={6} height={1} />
                </g>
              );
            }
            // relógio
            if (seed === 2) {
              return (
                <g key={`d-${r}-${c}`} style={{ pointerEvents: "none" }}>
                  <circle cx={cx} cy={cy} r={4} fill="oklch(0.2 0.03 40)" stroke="oklch(0.7 0.14 65 / 0.7)" strokeWidth="0.6" />
                  <line x1={cx} y1={cy} x2={cx} y2={cy - 3} stroke="oklch(0.85 0.15 75)" strokeWidth="0.5" />
                  <line x1={cx} y1={cy} x2={cx + 2} y2={cy} stroke="oklch(0.85 0.15 75)" strokeWidth="0.5" />
                </g>
              );
            }
            // caveira (▲ minúsculo simbólico)
            if (seed === 3) {
              return (
                <g key={`d-${r}-${c}`} fill="oklch(0.85 0.04 70 / 0.55)" style={{ pointerEvents: "none" }}>
                  <circle cx={cx} cy={cy - 1} r={3} />
                  <rect x={cx - 1.5} y={cy - 1} width={1} height={1} fill="oklch(0.1 0.02 30)" />
                  <rect x={cx + 0.5} y={cy - 1} width={1} height={1} fill="oklch(0.1 0.02 30)" />
                  <rect x={cx - 2} y={cy + 2} width={4} height={1.5} />
                </g>
              );
            }
            // teia
            return (
              <g key={`d-${r}-${c}`} stroke="oklch(0.85 0.04 70 / 0.35)" strokeWidth="0.4" fill="none" style={{ pointerEvents: "none" }}>
                <path d={`M${c * cellSize},${r * cellSize} L${cx},${cy} L${c * cellSize + cellSize},${r * cellSize}`} />
                <path d={`M${c * cellSize + 3},${r * cellSize + 3} Q${cx},${cy - 2} ${c * cellSize + cellSize - 3},${r * cellSize + 3}`} />
              </g>
            );
          }),
        )}
        {/* saída */}
        <rect
          x={EXIT[1] * cellSize + 3}
          y={EXIT[0] * cellSize + 3}
          width={cellSize - 6}
          height={cellSize - 6}
          fill="oklch(0.85 0.18 90)"
          opacity="0.85"
        >
          <animate attributeName="opacity" values="0.4;1;0.4" dur="1.2s" repeatCount="indefinite" />
        </rect>
        {/* portal/arco da saída */}
        <text
          x={EXIT[1] * cellSize + cellSize / 2}
          y={EXIT[0] * cellSize - 3}
          textAnchor="middle"
          fontSize={cellSize * 0.45}
          fill="oklch(0.85 0.18 90 / 0.8)"
          style={{ pointerEvents: "none" }}
        >
          ✦
        </text>
        {/* jogador */}
        {!dying && (
          <circle
            cx={player[1] * cellSize + cellSize / 2}
            cy={player[0] * cellSize + cellSize / 2}
            r={cellSize / 2.6}
            fill="oklch(0.92 0.15 75)"
            stroke="oklch(0.4 0.05 40)"
            strokeWidth="2"
            style={{ transition: "cx 0.08s, cy 0.08s" }}
          />
        )}
        {dying && (
          <g>
            {Array.from({ length: 14 }).map((_, i) => {
              const angle = (i / 14) * Math.PI * 2;
              const dx = Math.cos(angle) * cellSize * 1.6;
              const dy = Math.sin(angle) * cellSize * 1.6;
              return (
                <circle
                  key={i}
                  cx={player[1] * cellSize + cellSize / 2}
                  cy={player[0] * cellSize + cellSize / 2}
                  r={2.5}
                  fill="oklch(0.92 0.15 75)"
                  opacity="0.9"
                  style={{
                    animation: `disintegrate 1.4s ease-out forwards`,
                    transformOrigin: `${player[1] * cellSize + cellSize / 2}px ${player[0] * cellSize + cellSize / 2}px`,
                    ['--dx' as any]: `${dx}px`,
                    ['--dy' as any]: `${dy}px`,
                  }}
                />
              );
            })}
          </g>
        )}
      </svg>
      {/* alma — criatura em pixel-art (SVG) */}
      <div
        aria-hidden
        className="absolute pointer-events-none animate-flicker"
        style={{
          left: soul[1] * cellSize - cellSize * 0.05,
          top: soul[0] * cellSize - cellSize * 0.2,
          width: cellSize * 1.1,
          height: cellSize * 1.4,
          transition: "left 0.55s ease-in-out, top 0.55s ease-in-out, opacity 0.6s",
          filter:
            "drop-shadow(0 0 10px oklch(0.65 0.18 290 / 0.9)) drop-shadow(0 0 22px oklch(0.55 0.2 290 / 0.5))",
          opacity: dying ? 0.2 : 0.92,
        }}
      >
        <img
          src={soulSprite}
          alt=""
          className="pixelated h-full w-full object-contain"
          draggable={false}
        />
      </div>

      {dying && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[oklch(0.04_0.02_30_/_0.85)] animate-fade-up">
          <img
            src={soulSprite}
            alt=""
            style={{ width: cellSize * 5, height: cellSize * 6.5 }}
            className="pixelated object-contain animate-pulse-glow"
            draggable={false}
          />
          <p className="font-serif-old italic text-lg text-[oklch(0.9_0.15_25)] text-center px-4">
            "A alma interior perdeu a ação exclusiva — e o alferes engoliu o homem."
          </p>
          <p className="font-pixel text-[9px] uppercase tracking-widest text-[oklch(0.85_0.18_25)]">
            ✶ capturado ✶
          </p>
        </div>
      )}
      {/* neblina sutil sobre o labirinto */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 mix-blend-screen animate-fog-drift"
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 30% 40%, oklch(0.85 0.04 70 / 0.18) 0%, transparent 70%), radial-gradient(ellipse 70% 55% at 75% 65%, oklch(0.78 0.06 60 / 0.16) 0%, transparent 75%), radial-gradient(ellipse 80% 60% at 50% 80%, oklch(0.7 0.05 50 / 0.12) 0%, transparent 80%)",
          filter: "blur(6px)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 mix-blend-screen animate-fog-drift-slow"
        style={{
          background:
            "radial-gradient(ellipse 50% 40% at 70% 30%, oklch(0.9 0.03 75 / 0.14) 0%, transparent 70%), radial-gradient(ellipse 65% 50% at 20% 75%, oklch(0.8 0.05 65 / 0.12) 0%, transparent 75%)",
          filter: "blur(10px)",
        }}
      />
    </div>

      {/* D-pad para celular */}
      {isMobile && (
        <div className="mt-4 mx-auto w-full max-w-[240px] grid grid-cols-3 grid-rows-3 gap-2 select-none">
          <div />
          <DpadBtn label="▲" onPress={() => move(-1, 0)} />
          <div />
          <DpadBtn label="◀" onPress={() => move(0, -1)} />
          <div className="rounded bg-[oklch(0.18_0.02_40)] border border-[oklch(0.4_0.05_40)]" />
          <DpadBtn label="▶" onPress={() => move(0, 1)} />
          <div />
          <DpadBtn label="▼" onPress={() => move(1, 0)} />
          <div />
        </div>
      )}
    </>
  );
}

function DpadBtn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.preventDefault();
        onPress();
      }}
      className="aspect-square rounded-lg bg-[oklch(0.22_0.04_50)] border-2 border-[oklch(0.55_0.12_60)] text-[oklch(0.9_0.15_75)] font-pixel text-xl active:bg-[oklch(0.32_0.08_60)] active:scale-95 transition-transform touch-manipulation shadow-md"
      aria-label={label}
    >
      {label}
    </button>
  );
}
