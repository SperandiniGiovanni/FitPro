
export enum UserRole {
  PT = 'PT',
  CLIENT = 'CLIENT'
}

export interface Exercise {
  id: string;
  title: string;
  description: string;
  sets: number;
  reps: string;
  rpe: number;
  videoUrl: string;
  muscleGroup: string;
  clientNotes?: string;
  completed?: boolean;
}

export interface TrainingSplit {
  id: string;
  name: string;
  dayOfWeek: number; // 0-6
  exercises: Exercise[];
}

export interface WeeklyProgram {
  id: string;
  clientId: string;
  weekNumber: number;
  splits: TrainingSplit[];
}

export interface DailyCheckin {
  id: string;
  date: string; // ISO format
  steps: number;
  sleepQuality: number; // 1-10
  stressLevel: number; // 1-10
  energyLevel: number; // 1-10
  weight: number;
  notes?: string;
}

export interface NutritionPlan {
  onDays: Macros;
  offDays: Macros;
}

export interface Macros {
  carbs: number;
  protein: number;
  fats: number;
  kcal: number;
}

export interface ProgressPhoto {
  id: string;
  date: string;
  url: string;
  view: 'FRONT' | 'SIDE' | 'BACK';
}
