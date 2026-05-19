import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Star, Volume2, VolumeX } from "lucide-react";
import roomBg from "@/assets/room-bg.jpg";
import soulImg from "@/assets/jacobina-soul.png";
import { Mirror } from "@/game/Mirror";
import { QuestionPanel } from "@/game/QuestionPanel";
import { LEVELS, TOTAL_LEVELS } from "@/game/levels";
import { loadSave, saveProgress, resetSave, starsFromMistakes, type SaveData } from "@/game/storage";
import { useAmbientAudio } from "@/game/useTickingAudio";
import { Maze } from "@/game/Maze";

export const Route = createFileRoute("/")({
  component: Game,
  head: () => ({
    meta: [
      { title: "O Espelho — Jogo literário inspirado em Machado de Assis" },
      {
        name: "description",
        content:
          "Uma experiência interativa em pixel art baseada no conto 'O Espelho' de Machado de Assis. Resolva enigmas de português e restitua a alma exterior do alferes.",
      },
    ],
  }),
});

const ENCOURAGE = [
  "A alma exterior está retornando...",
  "O vidro do espelho desembaça.",
  "Os contornos do alferes se firmam.",
];
const WARN = [
  "Cuidado, o alferes está eliminando o homem.",
  "A imagem se faz esgaçada e mutilada.",
  "Sombra de sombra... a alma se esvai.",
];

type Phase =
  | "menu"
  | "intro"
  | "level-intro"
  | "playing"
  | "soul-out"
  | "maze"
  | "soul-return"
  | "level-end"
  | "soul-pull"
  | "ending"
  | "gameover";

function Game() {
  const [phase, setPhase] = useState<Phase>("menu");
  const [save, setSave] = useState<SaveData>({ unlockedLevel: 1, stars: {}, totalScore: 0 });
  // Carrega o save após hidratação para evitar mismatch SSR/cliente
  useEffect(() => {
    setSave(loadSave());
  }, []);
  const [levelIdx, setLevelIdx] = useState(0); // 0..4
  const [qIdx, setQIdx] = useState(0);
  const [clarity, setClarity] = useState(0);
  const [shake, setShake] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "good" | "bad"; text: string } | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [returnedFromMaze, setReturnedFromMaze] = useState(false);
  const [mazeAttempt, setMazeAttempt] = useState(0);
  const [mazeProximity, setMazeProximity] = useState(0);
  const [muted, setMuted] = useState(false);

  const level = LEVELS[levelIdx];
  const question = level.questions[Math.min(qIdx, level.questions.length - 1)];
  const isPlayingPhase = phase === "playing";
  // Fase 4 (id 4) é a "Hora Vermelha"
  const bloodMode = level.id >= 4 && (phase === "playing" || phase === "soul-pull" || phase === "gameover");
  const started = phase !== "menu" && phase !== "intro" && phase !== "ending" && phase !== "gameover";

  const tempo = useMemo(() => {
    if (phase === "maze") return 0.7 + mazeProximity * 1.6;
    const base = bloodMode ? 1.0 : 0.55;
    return base + ((100 - clarity) / 100) * 1.1;
  }, [clarity, bloodMode, phase, mazeProximity]);

  const { playFeedback } = useAmbientAudio(started && !muted, tempo);

  useEffect(() => {
    if (!shake) return;
    const t = setTimeout(() => setShake(false), 450);
    return () => clearTimeout(t);
  }, [shake]);

  function startLevel(idx: number) {
    setLevelIdx(idx);
    setQIdx(0);
    setClarity(0);
    setMistakes(0);
    setFeedback(null);
    setReturnedFromMaze(false);
    setPhase("level-intro");
  }

  function handleAnswer(correct: boolean) {
    playFeedback(correct ? "right" : "wrong");
    if (correct) {
      const step = 100 / level.questions.length;
      setClarity((c) => Math.min(100, c + step));
      setFeedback({ kind: "good", text: ENCOURAGE[Math.floor(Math.random() * ENCOURAGE.length)] });
      setTimeout(() => {
        const nextQ = qIdx + 1;
        if (nextQ >= level.questions.length) {
          finishLevel();
        } else {
          setQIdx(nextQ);
        }
      }, 900);
    } else {
      setShake(true);
      setMistakes((m) => m + 1);
      setFeedback({ kind: "bad", text: WARN[Math.floor(Math.random() * WARN.length)] });
      setClarity((c) => Math.max(0, c - 8));
      // Labirinto dispara a CADA erro: na "Hora Vermelha" (fase 4+) o 3º erro
      // arrasta a alma para o vidro (game over). Caso contrário → labirinto.
      if (level.id >= 4 && mistakes + 1 >= 3) {
        setTimeout(() => setPhase("soul-pull"), 900);
      } else {
        setTimeout(() => setPhase("soul-out"), 900);
      }
    }
  }

  function finishLevel() {
    const earned = starsFromMistakes(mistakes);
    const newSave: SaveData = {
      ...save,
      stars: { ...save.stars, [level.id]: Math.max(save.stars[level.id] ?? 0, earned) },
      totalScore: save.totalScore + earned * 100,
      unlockedLevel: Math.max(save.unlockedLevel, Math.min(TOTAL_LEVELS, level.id + 1)),
    };
    setSave(newSave);
    saveProgress(newSave);
    setPhase("level-end");
  }

  function nextLevel() {
    if (levelIdx + 1 >= TOTAL_LEVELS) {
      setPhase("ending");
    } else {
      startLevel(levelIdx + 1);
    }
  }

  function fullReset() {
    resetSave();
    const fresh = loadSave();
    setSave(fresh);
    setLevelIdx(0);
    setQIdx(0);
    setClarity(0);
    setMistakes(0);
    setFeedback(null);
    setReturnedFromMaze(false);
    setPhase("menu");
  }

  return (
    <main
      className={`relative min-h-screen w-full overflow-hidden ${bloodMode ? "blood-pulse" : ""}`}
      style={{
        backgroundImage: `url(${level.illustration ?? roomBg})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        imageRendering: "pixelated",
      }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: bloodMode
            ? "radial-gradient(ellipse at center, transparent 25%, oklch(0.18 0.15 25 / 0.85) 100%)"
            : "radial-gradient(ellipse at center, transparent 30%, oklch(0.05 0.02 30 / 0.88) 100%)",
        }}
      />

      <h1 className="sr-only">O Espelho — Jogo de Português baseado em Machado de Assis</h1>

      {/* HUD top-right */}
      {started && (
        <div className="absolute right-4 top-4 z-40 flex items-center gap-2">
          <div className="rounded border border-[var(--gold)]/50 bg-[oklch(0.1_0.02_40_/_0.75)] px-3 py-1.5 font-pixel text-[8px] uppercase tracking-widest text-gold">
            ★ {save.totalScore}
          </div>
          <button
            onClick={() => setMuted((m) => !m)}
            className="rounded border border-[var(--gold)]/50 bg-[oklch(0.1_0.02_40_/_0.75)] p-1.5 text-gold transition hover:bg-[var(--gold)]/20"
            aria-label={muted ? "Ativar som" : "Silenciar"}
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      )}

      {phase === "menu" && (
        <MenuScreen
          save={save}
          onStart={() => setPhase("intro")}
          onContinue={() => startLevel(Math.min(save.unlockedLevel - 1, TOTAL_LEVELS - 1))}
          onReset={fullReset}
        />
      )}

      {phase === "intro" && <IntroCutscene onDone={() => startLevel(0)} />}

      {phase === "level-intro" && (
        <LevelIntro level={level} onDone={() => setPhase("playing")} />
      )}

      {phase === "playing" && (
        <div className="relative z-10 mx-auto grid min-h-screen max-w-7xl grid-cols-1 items-center gap-6 px-4 py-8 lg:grid-cols-[1fr_1.1fr]">
          <section aria-label="Espelho ornamental" className="flex flex-col items-center">
            <Mirror clarity={clarity} shake={shake} bloodMode={bloodMode} />
            <p className="mt-4 max-w-sm text-center font-serif-old text-sm italic text-muted-foreground">
              {clarity < 30
                ? "Vago, esfumado, difuso — sombra de sombra."
                : clarity < 70
                ? "Um rosto começa a se desenhar no vidro."
                : "Os traços tomam cor. O reflexo retorna."}
            </p>
          </section>

          <section className="flex flex-col gap-5">
            <header>
              <p className={`font-pixel text-[10px] uppercase tracking-[0.3em] ${bloodMode ? "text-[oklch(0.85_0.18_25)]" : "text-gold/80"}`}>
                Capítulo {level.id} / {TOTAL_LEVELS}
              </p>
              <h2 className="mt-1 font-serif-old text-3xl text-foreground text-shadow-pixel">
                {level.title}
              </h2>
              <ProgressBar value={clarity} blood={bloodMode} />
              <p className="mt-2 font-pixel text-[8px] uppercase tracking-widest text-gold/60">
                Questão {qIdx + 1} / {level.questions.length} · Erros: {mistakes}
              </p>
            </header>

            <QuestionPanel
              key={`${levelIdx}-${qIdx}`}
              question={question}
              onAnswer={handleAnswer}
              disabled={false}
              hintsEnabled={returnedFromMaze}
            />

            {feedback && (
              <div
                key={`${levelIdx}-${qIdx}-${feedback.text}`}
                className={`animate-fade-up rounded border px-4 py-3 font-serif-old text-base italic ${
                  feedback.kind === "good"
                    ? "border-[var(--gold)]/60 bg-[var(--gold)]/10 text-gold"
                    : "border-[var(--blood)]/60 bg-[var(--blood)]/15 text-[oklch(0.85_0.15_30)]"
                }`}
              >
                “{feedback.text}”
              </div>
            )}

            <footer className="mt-2 font-pixel text-[9px] uppercase tracking-widest text-muted-foreground/70">
              Inspirado em <span className="text-gold/80">"O Espelho"</span> · Machado de Assis · 1882
            </footer>
          </section>
        </div>
      )}

      {phase === "soul-out" && <SoulOutCutscene onDone={() => setPhase("maze")} />}

      {phase === "maze" && (
        <MazeScreen
          key={mazeAttempt}
          onWin={() => setPhase("soul-return")}
          onCaught={() => {
            setMazeAttempt((n) => n + 1);
            setMazeProximity(0);
          }}
          onProximity={setMazeProximity}
        />
      )}

      {phase === "soul-return" && (
        <SoulReturnCutscene
          onDone={() => {
            setPhase("playing");
            setReturnedFromMaze(true);
            setMazeProximity(0);
          }}
        />
      )}

      {phase === "level-end" && (
        <LevelEnd
          level={level}
          stars={save.stars[level.id] ?? 0}
          isLast={levelIdx + 1 >= TOTAL_LEVELS}
          onNext={nextLevel}
        />
      )}

      {phase === "soul-pull" && <SoulPullCutscene onDone={() => setPhase("gameover")} />}

      {phase === "ending" && <Ending save={save} onReset={() => setPhase("menu")} />}
      {phase === "gameover" && <GameOver onReset={() => setPhase("menu")} />}
    </main>
  );
}

/* ----------------- UI atoms ----------------- */

function ProgressBar({ value, blood }: { value: number; blood: boolean }) {
  return (
    <div className="mt-3">
      <div className="mb-1 flex items-center justify-between">
        <p className="font-pixel text-[8px] uppercase tracking-widest text-gold/80">
          Nitidez do reflexo
        </p>
        <p className="font-pixel text-[8px] uppercase tracking-widest text-gold/60">
          {Math.round(value)}%
        </p>
      </div>
      <div
        className={`relative h-4 w-full rounded-sm border-2 p-[2px] ${
          blood
            ? "border-[oklch(0.6_0.22_25)] bg-[oklch(0.1_0.05_25)]"
            : "border-[var(--gold)]/70 bg-[oklch(0.1_0.02_40)] shadow-gold-glow"
        }`}
      >
        <div
          className="h-full rounded-[1px] transition-[width] duration-700 ease-out"
          style={{
            width: `${value}%`,
            background: blood
              ? "linear-gradient(90deg, oklch(0.4 0.2 25), oklch(0.7 0.22 25), oklch(0.85 0.2 30))"
              : "linear-gradient(90deg, oklch(0.6 0.18 50), oklch(0.78 0.16 75), oklch(0.9 0.18 90))",
          }}
        />
      </div>
    </div>
  );
}

function StarRow({ count, size = "md" }: { count: number; size?: "sm" | "md" | "lg" }) {
  const cls = size === "lg" ? "h-8 w-8" : size === "sm" ? "h-3 w-3" : "h-5 w-5";
  return (
    <div className="flex items-center justify-center gap-1">
      {[1, 2, 3].map((n) => (
        <Star
          key={n}
          className={`${cls} ${n <= count ? "fill-[var(--gold)] text-[var(--gold)]" : "text-[var(--gold)]/25"}`}
        />
      ))}
    </div>
  );
}

/* ----------------- Screens ----------------- */

function MenuScreen({
  save,
  onStart,
  onContinue,
  onReset,
}: {
  save: SaveData;
  onStart: () => void;
  onContinue: () => void;
  onReset: () => void;
}) {
  const [modal, setModal] = useState<null | "how" | "credits" | "levels">(null);
  const totalStars = Object.values(save.stars).reduce((a, b) => a + b, 0);
  const hasProgress = save.unlockedLevel > 1 || totalStars > 0;

  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="font-pixel text-xs tracking-[0.4em] text-gold animate-flicker">
        ○ MACHADO DE ASSIS ○
      </p>
      <h2 className="mt-6 font-serif-old text-6xl text-foreground text-shadow-pixel md:text-7xl">
        O Espelho
      </h2>
      <p className="mt-3 max-w-xl font-serif-old text-base italic text-muted-foreground md:text-lg">
        Uma experiência literária interativa inspirada em Machado de Assis.
      </p>
      {hasProgress && (
        <div className="mt-4 flex items-center gap-2 font-pixel text-[9px] uppercase tracking-widest text-gold/80">
          ★ {totalStars} / {TOTAL_LEVELS * 3} · Capítulo {save.unlockedLevel}
        </div>
      )}

      <div className="mt-8 flex w-full max-w-xs flex-col gap-3">
        <MenuButton primary onClick={onStart}>
          ▶ Começar Jornada
        </MenuButton>
        {hasProgress && (
          <MenuButton onClick={onContinue}>↻ Continuar do Capítulo {save.unlockedLevel}</MenuButton>
        )}
        <MenuButton onClick={() => setModal("levels")}>★ Capítulos</MenuButton>
        <MenuButton onClick={() => setModal("how")}>? Como Jogar</MenuButton>
        <MenuButton onClick={() => setModal("credits")}>✎ Créditos</MenuButton>
        {hasProgress && (
          <button
            onClick={() => {
              if (confirm("Apagar todo o progresso salvo?")) onReset();
            }}
            className="mt-1 font-pixel text-[8px] uppercase tracking-widest text-muted-foreground/60 transition hover:text-[var(--blood)]"
          >
            apagar progresso
          </button>
        )}
      </div>

      <p className="mt-8 font-pixel text-[8px] uppercase tracking-widest text-muted-foreground/60">
        use fones · ambiente escuro
      </p>

      {modal && <Modal onClose={() => setModal(null)} title={modal === "how" ? "Como Jogar" : modal === "credits" ? "Créditos" : "Capítulos"}>
        {modal === "how" && (
          <ul className="space-y-2 font-serif-old text-base text-foreground/90">
            <li>· O reflexo no espelho é o <em>alferes</em> — vago e esfumado.</li>
            <li>· Em cada questão, clique na palavra <span className="text-[oklch(0.85_0.15_30)]">destacada</span> e escolha a correção certa.</li>
            <li>· Cada acerto desembaça o vidro. Cada explicação ensina uma regra.</li>
            <li>· Errar liberta a alma interior — fuja dela no labirinto (WASD/setas).</li>
            <li>· Termine 5 capítulos para restituir a figura integral.</li>
          </ul>
        )}
        {modal === "credits" && (
          <div className="space-y-3 font-serif-old text-base text-foreground/90">
            <p className="italic text-muted-foreground">
              “Cada criatura humana traz duas almas consigo: uma que olha de dentro para fora, outra que olha de fora para dentro...”
            </p>
            <p className="text-sm text-gold/80">— Machado de Assis, <em>O Espelho</em>, 1882</p>
            <hr className="border-[var(--gold)]/30" />
            <p className="text-sm">Adaptação interativa em pixel art. Texto original em domínio público.</p>
          </div>
        )}
        {modal === "levels" && (
          <div className="grid grid-cols-1 gap-2">
            {LEVELS.map((lv) => {
              const unlocked = lv.id <= save.unlockedLevel;
              const stars = save.stars[lv.id] ?? 0;
              return (
                <div
                  key={lv.id}
                  className={`flex items-center justify-between rounded border-2 px-3 py-2 ${
                    unlocked
                      ? "border-[var(--gold)]/60 bg-[oklch(0.15_0.02_40_/_0.7)]"
                      : "border-border/40 bg-secondary/30 opacity-60"
                  }`}
                >
                  <div className="text-left">
                    <p className="font-pixel text-[9px] uppercase tracking-widest text-gold/80">
                      {unlocked ? `Capítulo ${lv.id}` : `🔒 Capítulo ${lv.id}`}
                    </p>
                    <p className="font-serif-old text-base text-foreground">{lv.title}</p>
                  </div>
                  <StarRow count={stars} size="sm" />
                </div>
              );
            })}
          </div>
        )}
      </Modal>}
    </div>
  );
}

function MenuButton({
  children,
  onClick,
  primary,
}: {
  children: React.ReactNode;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded border-2 px-6 py-3 font-pixel text-[10px] uppercase tracking-[0.25em] transition hover:scale-[1.02] ${
        primary
          ? "border-[var(--gold)] bg-[var(--gold)]/20 text-gold animate-pulse-glow hover:bg-[var(--gold)]/35"
          : "border-[var(--gold)]/50 bg-[oklch(0.12_0.02_40_/_0.8)] text-gold/90 hover:border-[var(--gold)] hover:bg-[var(--gold)]/15"
      }`}
    >
      {children}
    </button>
  );
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[oklch(0.04_0.02_30_/_0.85)] p-4 animate-fade-up">
      <div className="w-full max-w-lg rounded-lg border-2 border-[var(--gold)] bg-[oklch(0.1_0.02_40_/_0.97)] p-6 shadow-gold-glow">
        <div className="mb-4 flex items-center justify-between">
          <p className="font-pixel text-[10px] uppercase tracking-widest text-gold">{title}</p>
          <button
            onClick={onClose}
            className="rounded border border-[var(--gold)]/50 px-2 py-0.5 font-pixel text-[10px] text-gold hover:bg-[var(--gold)]/15"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function IntroCutscene({ onDone }: { onDone: () => void }) {
  const slides = [
    {
      text: "Era o ano de 18..., na fazenda de Itaboraí. Jacobina, recém-nomeado alferes da Guarda Nacional, foi visitar a tia.",
      img: roomBg,
    },
    {
      text: "Mas a tia partiu. Os escravos sumiram. Restou Jacobina, a casa vazia, e um espelho enorme na sala.",
      img: roomBg,
    },
    {
      text: "“Cada criatura humana traz duas almas consigo: uma que olha de dentro para fora, outra que olha de fora para dentro...”",
      img: roomBg,
    },
  ];
  const [i, setI] = useState(0);
  return (
    <CutsceneShell>
      <div className="relative flex h-[70vh] w-[min(92vw,640px)] flex-col items-center justify-center gap-6 text-center">
        <img
          src={slides[i].img}
          alt=""
          className="pixelated h-56 w-full max-w-md rounded-lg border-2 border-[var(--gold)]/50 object-cover shadow-gold-glow"
        />
        <p className="max-w-md font-serif-old text-xl italic text-foreground animate-fade-up">
          “{slides[i].text}”
        </p>
        <div className="flex items-center gap-3">
          <p className="font-pixel text-[9px] uppercase tracking-widest text-gold/60">
            {i + 1} / {slides.length}
          </p>
          <button
            onClick={() => (i + 1 < slides.length ? setI(i + 1) : onDone())}
            className="rounded border-2 border-[var(--gold)] bg-[var(--gold)]/15 px-5 py-2 font-pixel text-[10px] uppercase tracking-widest text-gold hover:bg-[var(--gold)]/30"
          >
            {i + 1 < slides.length ? "Continuar ▶" : "Entrar na sala ▶"}
          </button>
        </div>
        <button
          onClick={onDone}
          className="absolute bottom-0 right-0 font-pixel text-[8px] uppercase tracking-widest text-muted-foreground/60 hover:text-gold"
        >
          pular ›
        </button>
      </div>
    </CutsceneShell>
  );
}

type LevelType = (typeof LEVELS)[number];

function LevelIntro({ level, onDone }: { level: LevelType; onDone: () => void }) {
  return (
    <CutsceneShell>
      <div className="flex h-[80vh] w-[min(92vw,640px)] flex-col items-center justify-center gap-5 text-center">
        <p className="font-pixel text-[10px] uppercase tracking-[0.4em] text-gold animate-flicker">
          Capítulo {level.id} de {TOTAL_LEVELS}
        </p>
        <h2 className="font-serif-old text-4xl text-foreground text-shadow-pixel">{level.title}</h2>
        <p className="font-serif-old text-base italic text-muted-foreground">{level.subtitle}</p>
        <img
          src={level.illustration}
          alt=""
          className="pixelated h-48 w-full max-w-sm rounded-lg border-2 border-[var(--gold)]/50 object-cover shadow-gold-glow"
        />
        <p className="max-w-md font-serif-old text-lg italic text-foreground/90 animate-fade-up">
          {level.passage}
        </p>
        <button
          onClick={onDone}
          className="mt-2 rounded border-2 border-[var(--gold)] bg-[var(--gold)]/20 px-6 py-3 font-pixel text-[10px] uppercase tracking-widest text-gold hover:bg-[var(--gold)]/35 animate-pulse-glow"
        >
          ▶ Olhar-se no espelho
        </button>
      </div>
    </CutsceneShell>
  );
}
function LevelEnd({
  level,
  stars,
  isLast,
  onNext,
}: {
  level: LevelType;
  stars: number;
  isLast: boolean;
  onNext: () => void;
}) {
  return (
    <CutsceneShell>
      <div className="flex h-[80vh] w-[min(92vw,640px)] flex-col items-center justify-center gap-5 text-center">
        <p className="font-pixel text-[10px] uppercase tracking-widest text-gold">
          Capítulo {level.id} concluído
        </p>
        <h2 className="font-serif-old text-3xl text-foreground text-shadow-pixel">{level.title}</h2>
        <StarRow count={stars} size="lg" />
        <p className="font-serif-old text-base italic text-muted-foreground">
          {stars === 3
            ? "Maestria! Os contornos do alferes ganham brilho de ouro."
            : stars === 2
            ? "Bom progresso. O vidro clareia."
            : stars === 1
            ? "A imagem ainda treme — mas se mantém."
            : "Sombra de sombra... persiste e tenta de novo."}
        </p>
        <img
          src={level.illustration}
          alt=""
          className="pixelated h-44 w-full max-w-sm rounded-lg border-2 border-[var(--gold)]/50 object-cover shadow-gold-glow"
        />
        <button
          onClick={onNext}
          className="mt-2 rounded border-2 border-[var(--gold)] bg-[var(--gold)]/20 px-6 py-3 font-pixel text-[10px] uppercase tracking-widest text-gold hover:bg-[var(--gold)]/35"
        >
          {isLast ? "Ver desfecho ▶" : "Próximo capítulo ▶"}
        </button>
      </div>
    </CutsceneShell>
  );
}

function Ending({ save, onReset }: { save: SaveData; onReset: () => void }) {
  const total = Object.values(save.stars).reduce((a, b) => a + b, 0);
  const max = TOTAL_LEVELS * 3;
  const good = total >= Math.ceil(max * 0.6);
  return (
    <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-6 bg-[oklch(0.06_0.03_40_/_0.96)] p-6 text-center">
      <p className={`font-pixel text-xs tracking-[0.4em] animate-flicker ${good ? "text-gold" : "text-[oklch(0.85_0.18_25)]"}`}>
        ○ DESFECHO ○
      </p>
      <h3 className="font-serif-old text-5xl text-foreground text-shadow-pixel">
        {good ? "A figura integral." : "Apenas o vidro."}
      </h3>
      <StarRow count={Math.round((total / max) * 3)} size="lg" />
      <p className="font-pixel text-[9px] uppercase tracking-widest text-gold/80">
        ★ {total} / {max}
      </p>
      <p className="max-w-xl font-serif-old text-lg italic text-muted-foreground">
        {good
          ? "“Vi-me então completo — alferes da Guarda Nacional. Tinha enfim achado a minha alma exterior, restituída no vidro polido.”"
          : "“Restou apenas o vidro — e dentro dele, duas sombras que já não se distinguem. O homem foi consumido pelo silêncio.”"}
      </p>
      <p className="text-sm text-gold/80 font-serif-old">— Machado de Assis, <em>O Espelho</em>, 1882</p>
      <button
        onClick={onReset}
        className="mt-2 rounded border-2 border-[var(--gold)] bg-[var(--gold)]/20 px-6 py-3 font-pixel text-[10px] uppercase tracking-widest text-gold hover:bg-[var(--gold)]/35"
      >
        ↺ Voltar ao menu
      </button>
    </div>
  );
}

/* ----------------- Cutscenes (mantidas) ----------------- */

function CutsceneShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[oklch(0.04_0.02_30_/_0.93)] p-4">
      {children}
    </div>
  );
}

function SoulOutCutscene({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3000);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <CutsceneShell>
      <div className="relative h-[70vh] w-[min(90vw,500px)]">
        <img
          src={soulImg}
          alt=""
          className="pixelated absolute left-1/2 -translate-x-1/2 animate-soul-out"
          style={{ width: "60%", height: "auto", filter: "drop-shadow(0 0 30px oklch(0.85 0.1 230 / 0.8))" }}
        />
        <p className="absolute bottom-0 left-0 right-0 text-center font-serif-old text-xl italic text-foreground animate-fade-up">
          “A alma de dentro não suportou o silêncio. Saiu do vidro... e o quarto era um labirinto.”
        </p>
      </div>
    </CutsceneShell>
  );
}

function MazeScreen({
  onWin,
  onCaught,
  onProximity,
}: {
  onWin: () => void;
  onCaught: () => void;
  onProximity?: (p: number) => void;
}) {
  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-[oklch(0.04_0.02_30_/_0.95)] p-4">
      <p className="font-pixel text-[10px] uppercase tracking-widest text-gold animate-flicker">
        Fuga · WASD ou setas
      </p>
      <h3 className="font-serif-old text-2xl text-foreground text-shadow-pixel">
        Alcance a luz dourada antes que ela te alcance.
      </h3>
      <Maze onWin={onWin} onCaught={onCaught} onProximity={onProximity} />
    </div>
  );
}

function SoulReturnCutscene({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2800);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <CutsceneShell>
      <div className="relative h-[70vh] w-[min(90vw,500px)]">
        <img
          src={soulImg}
          alt=""
          className="pixelated absolute left-1/2 -translate-x-1/2 animate-soul-return"
          style={{ width: "60%", height: "auto", filter: "drop-shadow(0 0 30px oklch(0.85 0.1 230 / 0.8))" }}
        />
        <p className="absolute bottom-0 left-0 right-0 text-center font-serif-old text-xl italic text-foreground animate-fade-up">
          “Voltou ao vidro. Mas algo nele guardou-se rubro — agora há dicas em forma de estalo.”
        </p>
      </div>
    </CutsceneShell>
  );
}

function SoulPullCutscene({ onDone }: { onDone: () => void }) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const t = setTimeout(onDone, 3200);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <CutsceneShell>
      <div ref={ref} className="relative h-[70vh] w-[min(90vw,500px)] blood-pulse">
        <img
          src={soulImg}
          alt=""
          className="pixelated absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 animate-soul-pull"
          style={{ width: "70%", height: "auto", filter: "drop-shadow(0 0 30px oklch(0.7 0.22 25 / 0.9)) hue-rotate(-30deg)" }}
        />
        <p className="absolute bottom-0 left-0 right-0 text-center font-serif-old text-xl italic text-[oklch(0.9_0.15_25)] animate-fade-up">
          “A alma interior agarrou a exterior e arrastou-a para dentro do vidro.”
        </p>
      </div>
    </CutsceneShell>
  );
}

function GameOver({ onReset }: { onReset: () => void }) {
  return (
    <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-6 bg-[oklch(0.06_0.05_25_/_0.95)] p-6 text-center">
      <p className="font-pixel text-xs tracking-[0.4em] text-[oklch(0.85_0.18_25)] animate-flicker">○ FIM ○</p>
      <h3 className="font-serif-old text-5xl text-foreground text-shadow-pixel">O homem foi consumido.</h3>
      <p className="max-w-xl font-serif-old text-lg italic text-muted-foreground">
        “Restou apenas o vidro — e dentro dele, duas sombras que já não se distinguem.”
      </p>
      <button
        onClick={onReset}
        className="rounded border-2 border-[oklch(0.7_0.22_25)] bg-[oklch(0.4_0.2_25_/_0.3)] px-6 py-3 font-pixel text-[10px] uppercase tracking-widest text-[oklch(0.9_0.15_25)] hover:bg-[oklch(0.5_0.22_25_/_0.45)]"
      >
        ↺ Voltar ao menu
      </button>
    </div>
  );
}
