export type RepeatDay = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type Alarm = {
  id: number;
  label: string;
  time: string; // HH:MM
  targetObject: string;
  targetObjectName: string;
  targetObjectEmoji?: string;
  isActive: boolean;
  repeatDays: RepeatDay[];
};

export type AlarmFormValues = {
  label: string;
  time: string;
  targetObject: string;
  repeatDays: RepeatDay[];
  isActive: boolean;
};
