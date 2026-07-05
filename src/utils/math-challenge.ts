import type { DifficultyLevel } from '@/types/alarm';

export interface MathQuestion {
  id: string;
  prompt: string;
  answer: number;
}

type QuestionDraft = {
  prompt: string;
  answer: number;
};

const randomInt = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const newId = () => `${Date.now()}-${Math.random()}`;

const roundToTwo = (value: number) => Math.round(value * 100) / 100;

const hasMaxTwoDecimals = (value: number) => {
  if (!Number.isFinite(value)) return false;

  const scaled = value * 100;
  return Math.abs(scaled - Math.round(scaled)) < 1e-8;
};

const createSafeQuestion = (factory: () => QuestionDraft): MathQuestion => {
  for (let i = 0; i < 30; i += 1) {
    const draft = factory();

    if (Number.isFinite(draft.answer) && hasMaxTwoDecimals(draft.answer)) {
      return {
        id: newId(),
        prompt: draft.prompt,
        answer: roundToTwo(draft.answer),
      };
    }
  }

  return {
    id: newId(),
    prompt: '27 × 14',
    answer: 378,
  };
};

const pick = <T,>(items: T[]): T => items[randomInt(0, items.length - 1)];

// focus: sedang, mayoritas jawaban bilangan bulat
function generateFocusQuestion(): MathQuestion {
  const templates: (() => QuestionDraft)[] = [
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
      const dividend = divisor * quotient;

      return {
        prompt: `${dividend} ÷ ${divisor} + ${plus}`,
        answer: quotient + plus,
      };
    },
    () => {
      const a = randomInt(12, 28);
      const b = randomInt(8, 24);
      const c = randomInt(2, 4);

      return {
        prompt: `(${a} + ${b}) × ${c}`,
        answer: (a + b) * c,
      };
    },
  ];

  return createSafeQuestion(pick(templates));
}

// hardcore: lebih sulit, tapi tetap jawaban bulat / max 2 desimal
function generateHardcoreQuestion(): MathQuestion {
  const percentQuestions: QuestionDraft[] = [
    { prompt: '12.5% dari 320', answer: 40 },
    { prompt: '15% dari 360', answer: 54 },
    { prompt: '17.5% dari 400', answer: 70 },
    { prompt: '25% dari 480', answer: 120 },
    { prompt: '35% dari 240', answer: 84 },
    { prompt: '40% dari 375', answer: 150 },
    { prompt: '45% dari 260', answer: 117 },
    { prompt: '62.5% dari 160', answer: 100 },
  ];

  const templates: (() => QuestionDraft)[] = [
    () => {
      const a = randomInt(17, 39);
      const b = randomInt(12, 29);

      return {
        prompt: `${a} × ${b}`,
        answer: a * b,
      };
    },
    () => {
      const divisor = randomInt(8, 18);
      const quotient = randomInt(12, 28);
      const multiplier = randomInt(4, 12);
      const plus = randomInt(25, 90);
      const dividend = divisor * quotient;

      return {
        prompt: `${dividend} ÷ ${divisor} × ${multiplier} + ${plus}`,
        answer: quotient * multiplier + plus,
      };
    },
    () => {
      const a = randomInt(16, 32);
      const b = randomInt(7, 15);
      const c = randomInt(35, 120);

      return {
        prompt: `(${a} × ${b}) - ${c}`,
        answer: a * b - c,
      };
    },
    () => {
      const a = randomInt(45, 120);
      const b = randomInt(30, 95);
      const c = randomInt(3, 7);
      const d = randomInt(40, 160);

      return {
        prompt: `(${a} + ${b}) × ${c} - ${d}`,
        answer: (a + b) * c - d,
      };
    },
    () => {
      return pick(percentQuestions);
    },
    () => {
      const divisor = randomInt(9, 20);
      const quotient = randomInt(15, 35);
      const a = randomInt(13, 28);
      const b = randomInt(6, 14);
      const dividend = divisor * quotient;

      return {
        prompt: `(${dividend} ÷ ${divisor}) + (${a} × ${b})`,
        answer: quotient + a * b,
      };
    },
    () => {
      const a = randomInt(18, 35);
      const b = randomInt(12, 24);
      const c = randomInt(5, 12);

      return {
        prompt: `${a} × ${b} - ${c}²`,
        answer: a * b - c * c,
      };
    },
    () => {
      const divisor = randomInt(6, 16);
      const quotient = randomInt(20, 45);
      const minus = randomInt(30, 120);
      const dividend = divisor * quotient;

      return {
        prompt: `(${dividend} ÷ ${divisor})² - ${minus}`,
        answer: quotient * quotient - minus,
      };
    },
  ];

  return createSafeQuestion(pick(templates));
}

export function getQuestionCountForDifficulty(difficultyLevel: DifficultyLevel): number {
  if (difficultyLevel === 4) return 6;
  if (difficultyLevel === 3) return 3;
  if (difficultyLevel === 2) return 1;
  return 0;
}

// Hardcore-tier generator for level 3+; Focus generator for level 2.
const useHardcore = (difficultyLevel: DifficultyLevel) => difficultyLevel >= 3;

export function generateMathQuestions(difficultyLevel: DifficultyLevel): MathQuestion[] {
  const count = getQuestionCountForDifficulty(difficultyLevel);
  if (count <= 0) return [];

  const questions: MathQuestion[] = [];
  let guard = 0;

  while (questions.length < count && guard < count * 20) {
    guard += 1;
    const question = useHardcore(difficultyLevel)
      ? generateHardcoreQuestion()
      : generateFocusQuestion();

    const alreadyExists = questions.some((item) => item.prompt === question.prompt);

    if (!alreadyExists) {
      questions.push(question);
    }
  }

  return questions;
}

export function generateReplacementQuestion(difficultyLevel: DifficultyLevel): MathQuestion {
  return useHardcore(difficultyLevel) ? generateHardcoreQuestion() : generateFocusQuestion();
}