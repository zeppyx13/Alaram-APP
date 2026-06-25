export type RepeatDay = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type DifficultyLevel = 1 | 2 | 3;

export type AlarmSoundKey = 'default' | 'classic' | 'digital' | 'morning' | 'emergency';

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
  soundKey: AlarmSoundKey; // preset alarm tone; defaults to "default"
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
  soundKey: AlarmSoundKey;
  repeatDays: RepeatDay[];
  isActive: boolean;
};
