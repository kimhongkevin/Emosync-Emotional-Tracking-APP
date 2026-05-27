export type MoodType = 'happy' | 'normal' | 'unhappy';

export interface MoodRecord {
  id: string;
  employeeName: string;
  date: string; // ISO Format YYYY-MM-DD
  time: string; // Format HH:MM
  mood: MoodType;
  emoji: string;
  note: string;
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  department: string;
  avatar: string;
}
