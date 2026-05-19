const KEY = "espelho-save-v1";

export type SaveData = {
  unlockedLevel: number; // 1..5
  stars: Record<number, number>; // levelId -> 0..3
  totalScore: number;
};

const empty: SaveData = { unlockedLevel: 1, stars: {}, totalScore: 0 };

export function loadSave(): SaveData {
  if (typeof window === "undefined") return empty;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty;
    return { ...empty, ...JSON.parse(raw) };
  } catch {
    return empty;
  }
}

export function saveProgress(data: SaveData) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

export function resetSave() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function starsFromMistakes(mistakes: number): number {
  if (mistakes === 0) return 3;
  if (mistakes === 1) return 2;
  if (mistakes <= 3) return 1;
  return 0;
}
