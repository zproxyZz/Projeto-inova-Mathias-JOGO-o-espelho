import mirrorFrame from "@/assets/mirror-frame.png";
import alferesProud from "@/assets/alferes-proud.jpg";

type Props = {
  /** 0..100 — quanto maior, mais nítido o reflexo */
  clarity: number;
  shake: boolean;
  /** true = paleta avermelhada / fase tensa */
  bloodMode?: boolean;
};

export function Mirror({ clarity, shake, bloodMode = false }: Props) {
  const c = Math.max(0, Math.min(100, clarity));
  const t = c / 100; // 0..1
  // Mesmo alferes do início ao fim — varia só nitidez/brilho conforme acerta.
  const blur = (1 - t) * 8; // px
  const saturation = 0.4 + t * 0.8;
  const brightness = 0.55 + t * 0.55;
  const glow = 0.2 + t * 0.8;

  return (
    <div
      className={`relative mx-auto w-[min(90vw,420px)] aspect-[3/4] ${shake ? "animate-shake" : ""}`}
      style={{ filter: "drop-shadow(0 30px 40px rgba(0,0,0,0.7))" }}
    >
      {/* Reflexo (dentro do oval) — fica ATRÁS da moldura */}
      <div className="absolute inset-0 z-0 flex items-center justify-center">
        <div
          className="relative overflow-hidden animate-pulse-glow"
          style={{
            width: "62%",
            height: "70%",
            marginTop: "1%",
            borderRadius: "48% / 50%",
          }}
        >
          {/* alferes — mesma figura, vai ganhando nitidez */}
          <img
            src={alferesProud}
            alt=""
            loading="lazy"
            width={768}
            height={1024}
            className="pixelated absolute inset-0 h-full w-full object-cover"
            style={{
              filter: `blur(${blur}px) saturate(${saturation}) brightness(${brightness})${
                bloodMode ? " hue-rotate(-25deg) saturate(1.3)" : ""
              }`,
              transition: "filter 1.2s ease-out",
            }}
          />
          {/* brilho dourado que cresce conforme avança */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse at 50% 40%, oklch(0.9 0.18 80 / 0.35) 0%, transparent 70%)",
              opacity: glow,
              transition: "opacity 1s ease-out",
              mixBlendMode: "screen",
            }}
          />
          {/* brilho do vidro */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(135deg, oklch(1 0 0 / 0.18) 0%, transparent 35%, transparent 70%, oklch(1 0 0 / 0.08) 100%)",
            }}
          />
        </div>
      </div>

      {/* moldura por cima — PNG com centro transparente */}
      <img
        src={mirrorFrame}
        alt="Espelho ornamental com moldura de ouro"
        className="pixelated pointer-events-none relative z-20 h-full w-full animate-flicker"
        style={{ filter: "drop-shadow(0 0 20px oklch(0.78 0.16 75 / 0.5))" }}
      />
    </div>
  );
}