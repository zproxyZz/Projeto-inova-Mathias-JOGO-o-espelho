export type Question = {
  sentence: string; // texto com ___ no lugar do erro
  wrongWord: string; // o erro destacado
  options: string[]; // opções de correção (a correta é a primeira após embaralhar? não — definimos abaixo)
  correct: string; // resposta correta
  explanation: string;
  hint: string;
};

export const QUESTIONS: Question[] = [
  {
    sentence: "Naquela noite de domingo, ___ muitas estrelas no céu da fazenda.",
    wrongWord: "haviam",
    options: ["haviam", "havia", "tinham", "existiu"],
    correct: "havia",
    explanation: "O verbo 'haver' no sentido de 'existir' é impessoal e fica no singular.",
    hint: "'Haver' no sentido de 'existir' não tem plural.",
  },
  {
    sentence: "A tia recebeu o sobrinho com ___ ternura, ___ carinho e atenção.",
    wrongWord: "mui",
    options: ["mui", "muita", "mais", "muito"],
    correct: "muita",
    explanation: "'Mui' é forma arcaica/advérbio; antes de substantivo feminino usa-se 'muita' (concordância).",
    hint: "Pense na concordância com 'ternura' (feminino).",
  },
  {
    sentence: "Os escravos ___ ao alferes com reverência exagerada.",
    wrongWord: "obedeciam-o",
    options: ["obedeciam-o", "obedeciam", "obedecia", "obedecia-o"],
    correct: "obedeciam",
    explanation: "O verbo 'obedecer' é transitivo indireto e já está regido pela preposição 'a' ('ao alferes'); não cabe pronome oblíquo átono junto.",
    hint: "Já há 'ao alferes' na frase — basta o verbo no plural, sem pronome.",
  },
  {
    sentence: "Fiquei só na fazenda, ___ um espelho enorme na parede.",
    wrongWord: "afrente de",
    options: ["afrente de", "à frente de", "a frente de", "há frente de"],
    correct: "à frente de",
    explanation: "Locução prepositiva feminina exige crase: 'à frente de'.",
    hint: "Locução prepositiva feminina costuma levar crase.",
  },
  {
    sentence: "O relógio ___ as horas com solenidade fúnebre.",
    wrongWord: "bateu-as",
    options: ["bateu-as", "batia", "as batia", "batia-as"],
    correct: "batia",
    explanation: "No imperfeito, evita-se ênclise; o contexto narrativo pede 'batia'.",
    hint: "Narração contínua no passado pede o imperfeito sem ênclise.",
  },
  {
    sentence: "Vesti a farda de alferes ___ contemplar-me no espelho.",
    wrongWord: "afim de",
    options: ["afim de", "a fim de", "afins de", "há fim de"],
    correct: "a fim de",
    explanation: "'A fim de' = finalidade. 'Afim' significa semelhante, parente.",
    hint: "Finalidade se escreve em duas palavras.",
  },
  {
    sentence: "Não ___ ninguém na casa que pudesse me ouvir.",
    wrongWord: "havia mais",
    options: ["havia mais", "havia mas", "havia más", "havia mais a"],
    correct: "havia mais",
    explanation: "'Mais' (advérbio de quantidade) — não confundir com 'mas' (conjunção).",
    hint: "Quantidade ('nada além') ≠ adversativa ('porém').",
  },
  {
    sentence: "O reflexo no vidro era ___ sombra de sombra.",
    wrongWord: "uma vaga",
    options: ["uma vaga", "uma vaga,", "vaga uma", "vaga, uma"],
    correct: "uma vaga,",
    explanation: "A vírgula isola o aposto explicativo 'sombra de sombra'.",
    hint: "Aposto explicativo pede vírgula.",
  },
  {
    sentence: "A solidão ___ sobre minha alma como pesado manto.",
    wrongWord: "caia",
    options: ["caia", "caía", "cahia", "cai-a"],
    correct: "caía",
    explanation: "Hiato tônico em 'i' após vogal exige acento: 'caía'.",
    hint: "Hiato tônico em 'i' após vogal pede acento.",
  },
  {
    sentence: "Ao olhar-me fardado, senti que ___ era completo de novo.",
    wrongWord: "mim",
    options: ["mim", "eu", "me", "comigo"],
    correct: "eu",
    explanation: "Sujeito do verbo 'ser' exige pronome reto: 'eu'.",
    hint: "Sujeito de verbo pede pronome reto.",
  },
];