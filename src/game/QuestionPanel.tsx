import { useMemo, useState } from "react";
import { Lightbulb } from "lucide-react";
import type { Question } from "./questions";

type Props = {
  question: Question;
  onAnswer: (correct: boolean) => void;
  disabled: boolean;
  /** Habilita o botão de dica. Só após o jogador retornar do labirinto. */
  hintsEnabled?: boolean;
};

/**
 * O jogador 1) clica no erro destacado, 2) escolhe a correção.
 */
export function QuestionPanel({ question, onAnswer, disabled, hintsEnabled = false }: Props) {
  const [step, setStep] = useState<"find" | "fix">("find");
  const [picked, setPicked] = useState<string | null>(null);
  const [resolved, setResolved] = useState(false);
  const [hintShown, setHintShown] = useState(false);
  const [hintAvailable, setHintAvailable] = useState(false);

  const tokens = useMemo(() => question.sentence.split("___"), [question]);

  const reset = () => {
    setStep("find");
    setPicked(null);
    setResolved(false);
    setHintShown(false);
    setHintAvailable(false);
  };

  // Reset quando a questão muda
  useMemo(() => reset(), [question]);

  const handlePick = (opt: string) => {
    if (resolved) return;
    setPicked(opt);
    setResolved(true);
    const ok = opt === question.correct;
    // dica só se o jogador errou E está na fase pós-labirinto
    if (!ok && hintsEnabled) setHintAvailable(true);
    setTimeout(() => onAnswer(ok), 900);
  };

  return (
    <div className="rounded-lg border-2 border-[var(--gold)]/60 bg-[oklch(0.15_0.02_40_/_0.85)] p-5 backdrop-blur-sm shadow-gold-glow">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="font-pixel text-[10px] uppercase tracking-widest text-gold">
          {step === "find" ? "Encontre o erro" : "Escolha a correção"}
        </p>
        {hintAvailable && (
          <button
            onClick={() => setHintShown((v) => !v)}
            disabled={disabled}
            className="flex items-center gap-1 rounded border border-[var(--gold)]/50 bg-[var(--gold)]/10 px-2 py-1 font-pixel text-[8px] uppercase tracking-widest text-gold transition hover:bg-[var(--gold)]/25 animate-fade-up"
            title="Estalo de memória do Alferes"
          >
            <Lightbulb className="h-3 w-3" />
            {hintShown ? "Ocultar estalo" : "Estalo do Alferes"}
          </button>
        )}
      </div>

      <p className="font-serif-old text-lg leading-relaxed text-foreground">
        {tokens.map((tk, i) => (
          <span key={i}>
            {tk}
            {i < tokens.length - 1 &&
              (step === "find" ? (
                <button
                  onClick={() => !disabled && setStep("fix")}
                  disabled={disabled}
                  className="mx-1 inline-block rounded border-b-2 border-dashed border-[var(--blood)] bg-[var(--blood)]/20 px-2 py-0.5 italic text-[oklch(0.85_0.15_30)] transition hover:bg-[var(--blood)]/40 hover:scale-105"
                >
                  {question.wrongWord}
                </button>
              ) : (
                <span className="mx-1 inline-block rounded border-b-2 border-[var(--gold)] bg-[var(--gold)]/15 px-2 py-0.5 italic text-gold">
                  {resolved ? question.correct : "______"}
                </span>
              ))}
          </span>
        ))}
      </p>

      {step === "fix" && (
        <div className="mt-5 grid grid-cols-2 gap-2 animate-fade-up">
          {question.options.map((opt) => {
            const isPicked = picked === opt;
            const isCorrect = opt === question.correct;
            const reveal = resolved;
            const cls = reveal
              ? isCorrect
                ? "border-[var(--gold)] bg-[var(--gold)]/25 text-gold"
                : isPicked
                ? "border-[var(--blood)] bg-[var(--blood)]/30 text-[oklch(0.85_0.15_30)]"
                : "border-border/40 bg-secondary/40 text-muted-foreground"
              : "border-border bg-secondary/60 text-foreground hover:border-[var(--gold)] hover:bg-[var(--gold)]/15";
            return (
              <button
                key={opt}
                onClick={() => handlePick(opt)}
                disabled={resolved || disabled}
                className={`rounded border-2 px-3 py-2 font-serif-old text-base transition ${cls}`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      )}

      {hintShown && (
        <p className="mt-4 rounded border border-[var(--gold)]/40 bg-[var(--gold)]/10 px-3 py-2 font-serif-old text-sm italic text-gold animate-fade-up">
          💡 <span className="not-italic font-pixel text-[8px] uppercase tracking-widest text-gold/70">Estalo do Alferes:</span> {question.hint}
        </p>
      )}

      {resolved && (
        <p className="mt-4 font-serif-old text-sm italic text-muted-foreground animate-fade-up">
          {question.explanation}
        </p>
      )}
    </div>
  );
}