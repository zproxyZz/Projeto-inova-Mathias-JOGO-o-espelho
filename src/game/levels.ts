import type { Question } from "./questions";
import { QUESTIONS } from "./questions";
import sceneRoom from "@/assets/room-bg.jpg";
import sceneReflection from "@/assets/alferes-reflection.jpg";
import sceneSad from "@/assets/alferes-sad.jpg";
import sceneSoul from "@/assets/jacobina-soul.png";
import sceneProud from "@/assets/alferes-proud.jpg";

export type Level = {
  id: number;
  title: string;
  subtitle: string;
  passage: string;
  illustration: string;
  questions: Question[];
};

// Adicional (mais sutis) para fases avançadas
const EXTRA: Question[] = [
  {
    sentence: "Os convidados, ___ chegaram cedo, ocuparam a sala iluminada.",
    wrongWord: "que",
    options: ["que", "os quais", "quais", "onde"],
    correct: "que",
    explanation: "'Que' aqui é pronome relativo, sujeito da oração — está correto, mas exige vírgulas (oração explicativa).",
    hint: "Atenção à pontuação da oração explicativa.",
  },
  {
    sentence: "Entre ___ e o espelho, havia apenas o silêncio do quarto.",
    wrongWord: "eu",
    options: ["eu", "mim", "comigo", "min"],
    correct: "mim",
    explanation: "Após preposição, usa-se o pronome oblíquo tônico: 'entre mim e...'.",
    hint: "Depois de preposição, pronome oblíquo.",
  },
  {
    sentence: "O alferes ___ assentou-se diante do espelho, gravemente.",
    wrongWord: "se",
    options: ["se", "—", "lhe", "o"],
    correct: "—",
    explanation: "Início de oração não admite próclise sem palavra atrativa; o correto é não usar o pronome aqui (ênclise: 'assentou-se').",
    hint: "No início de oração, evite próclise sem atrativo.",
  },
];

const all = [...QUESTIONS, ...EXTRA];

export const LEVELS: Level[] = [
  {
    id: 1,
    title: "I — A Fazenda Vazia",
    subtitle: "Os tios partiram. Restou Jacobina, e o vidro.",
    passage:
      "“Achei-me só, na fazenda, com a minha voz, o meu silêncio e o relógio. Jamais o tempo me pareceu mais lento, jamais o sol caiu mais devagar...”",
    illustration: sceneRoom,
    questions: all.slice(0, 2),
  },
  {
    id: 2,
    title: "II — O Espelho Embaçado",
    subtitle: "Diante do vidro, o homem comum não se reconhece.",
    passage:
      "“Olhei o espelho, fui ao fundo dele... A figura era vaga, esfumada, dissolvida em sombras confusas — sombra de sombra.”",
    illustration: sceneSad,
    questions: all.slice(2, 4),
  },
  {
    id: 3,
    title: "III — O Uniforme Ressurge",
    subtitle: "A farda, talismã da alma exterior.",
    passage:
      "“Tirei a farda da mala, vesti-a inteira; e quando me pus outra vez diante do espelho, o homem era outro. A figura tinha agora contornos firmes; era o alferes que ressurgia.”",
    illustration: sceneReflection,
    questions: all.slice(4, 6),
  },
  {
    id: 4,
    title: "IV — A Hora Vermelha",
    subtitle: "O eu interior se rebela contra o eu exterior.",
    passage:
      "“Era o alferes que aniquilara o homem. Por alguns instantes, foram dois — e a alma de dentro estremeceu, vendo-se vencida.”",
    illustration: sceneSoul,
    questions: all.slice(6, 9),
  },
  {
    id: 5,
    title: "V — A Figura Integral",
    subtitle: "A alma exterior, restituída.",
    passage:
      "“Vi-me então completo — alferes da Guarda Nacional. Tinha enfim achado a minha alma. Sombra de sombra fugira; restava a figura inteira, viva no vidro polido.”",
    illustration: sceneProud,
    questions: all.slice(9, 13),
  },
];

export const TOTAL_LEVELS = LEVELS.length;
