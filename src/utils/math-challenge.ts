import type { DifficultyLevel } from '@/types/alarm';

export interface MathQuestion {
  id: string;
  prompt: string;
  answer: number;
}

const randomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

const newId = () => `${Date.now()}-${Math.random()}`;

// Level 2 — moderate, wake-you-up but fair.
function generateFocusQuestion(): MathQuestion {
  const templates: (() => { prompt: string; answer: number })[] = [
    () => {
      const a = randomInt(6, 15);
      const b = randomInt(4, 12);
      return { prompt: `${a} × ${b}`, answer: a * b };
    },
    () => {
      const a = randomInt(40, 99);
      const b = randomInt(20, 60);
      return { prompt: `${a} + ${b}`, answer: a + b };
    },
    () => {
      const b = randomInt(20, 60);
      const answer = randomInt(20, 70);
      return { prompt: `${answer + b} - ${b}`, answer };
    },
    () => {
      const divisor = randomInt(3, 12);
      const quotient = randomInt(4, 15);
      const plus = randomInt(5, 25);
      return { prompt: `${divisor * quotient} ÷ ${divisor} + ${plus}`, answer: quotient + plus };
    },
  ];
  return { ...templates[randomInt(0, templates.length - 1)](), id: newId() };
}

// Level 3 — harder, integer answers only.
function generateHardcoreQuestion(): MathQuestion {
  const templates: (() => { prompt: string; answer: number })[] = [
    () => {
      const a = randomInt(16, 29);
      const b = randomInt(11, 19);
      return { prompt: `${a} × ${b}`, answer: a * b };
    },
    () => {
      const divisor = randomInt(6, 15);
      const quotient = randomInt(8, 20);
      const plus = randomInt(25, 80);
      return { prompt: `${divisor * quotient} ÷ ${divisor} + ${plus}`, answer: quotient + plus };
    },
    () => {
      const a = randomInt(12, 24);
      const b = randomInt(5, 12);
      const c = randomInt(20, 80);
      return { prompt: `(${a} × ${b}) - ${c}`, answer: a * b - c };
    },
    () => {
      const a = randomInt(30, 90);
      const b = randomInt(20, 70);
      const c = randomInt(2, 5);
      return { prompt: `(${a} + ${b}) × ${c}`, answer: (a + b) * c };
    },
    () => {
      const baseOptions = [120, 160, 200, 240, 300, 360, 400];
      const percentOptions = [15, 20, 25, 30, 35, 40, 50];
      const base = baseOptions[randomInt(0, baseOptions.length - 1)];
      const percent = percentOptions[randomInt(0, percentOptions.length - 1)];
      return { prompt: `${percent}% dari ${base}`, answer: (percent * base) / 100 };
    },
    () => {
      const divisor = randomInt(9, 18);
      const quotient = randomInt(8, 20);
      const multiplier = randomInt(4, 12);
      return { prompt: `${divisor * quotient} ÷ ${divisor} × ${multiplier}`, answer: quotient * multiplier };
    },
  ];
  return { ...templates[randomInt(0, templates.length - 1)](), id: newId() };
}

export function getQuestionCountForDifficulty(difficultyLevel: DifficultyLevel): number {
  if (difficultyLevel === 3) return 3;
  if (difficultyLevel === 2) return 1;
  return 0;
}

export function generateMathQuestions(difficultyLevel: DifficultyLevel): MathQuestion[] {
  const count = getQuestionCountForDifficulty(difficultyLevel);
  if (count <= 0) return [];
  return Array.from({ length: count }, () =>
    difficultyLevel === 3 ? generateHardcoreQuestion() : generateFocusQuestion(),
  );
}

export function generateReplacementQuestion(difficultyLevel: DifficultyLevel): MathQuestion {
  return difficultyLevel === 3 ? generateHardcoreQuestion() : generateFocusQuestion();
}
