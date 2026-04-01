export interface ReminderTime {
  id: number;
  hour: string;
  minute: string;
  period: 'AM' | 'PM';
}

export interface SavedReminder {
  id: string;
  medicineName: string;
  notes: string;
  times: Omit<ReminderTime, 'id'>[];
  days: number[]; // 0=Sun,1=Mon,...6=Sat. Empty array = every day
  voiceEnabled: boolean;
  pushEnabled: boolean;
  createdAt: string;
  active: boolean;
}

export interface FiredReminder {
  reminder: SavedReminder;
  time: Omit<ReminderTime, 'id'>;
  firedAt: string;
}
