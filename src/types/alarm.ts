export type RepeatDay = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type DifficultyLevel = 1 | 2 | 3;

export type Alarm = {
  id: number;
  userId?: number;
  label: string;
  time: string; // HH:MM
  targetObject: string; // usually "random"
  targetObjects?: string[] | null; // Pro custom scan pool (cocoLabels), null = random all
  targetObjectName?: string;
  targetObjectEmoji?: string;
  difficultyLevel: DifficultyLevel; // 1 Normal, 2 Focus, 3 Hardcore (Pro)
  isActive: boolean;
  repeatDays: number[];
  createdAt?: string;
  updatedAt?: string;
};

export type AlarmFormValues = {
  label: string;
  time: string;
  targetObject: string;
  targetObjects?: string[] | null;
  difficultyLevel: DifficultyLevel;
  repeatDays: RepeatDay[];
  isActive: boolean;
};
