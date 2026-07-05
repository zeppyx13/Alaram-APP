export type RepeatDay = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type DifficultyLevel = 1 | 2 | 3 | 4;

export type AlarmSoundKey = 'default' | 'classic' | 'digital' | 'morning' | 'emergency';

export type Alarm = {
  id: number;
  userId?: number;
  label: string;
  time: string; // HH:MM
  targetObject: string;
  targetObjects?: string[] | null;
  targetObjectName?: string;
  targetObjectEmoji?: string;
  difficultyLevel: DifficultyLevel;
  soundKey: AlarmSoundKey;
  customSoundId?: string | null;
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
  customSoundId?: string | null;
  repeatDays: RepeatDay[];
  isActive: boolean;
};
