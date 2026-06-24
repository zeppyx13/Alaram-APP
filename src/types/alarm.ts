export type RepeatDay = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type Alarm = {
  id: number;
  userId?: number;
  label: string;
  time: string; // HH:MM
  targetObject: string; // usually "random"
  targetObjects?: string[] | null; // Pro custom scan pool (cocoLabels), null = random all
  targetObjectName?: string;
  targetObjectEmoji?: string;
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
  repeatDays: RepeatDay[];
  isActive: boolean;
};
