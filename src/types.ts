export interface StudyEntry {
  id: string;
  date: string;              // Automatic
  start_time: string;        // Automatic
  end_time: string;          // Automatic (only on remarks input)
  day: string;               // Timing of the Day (Automatic: Morning/Afternoon/Evening/Night)
  course: 'CA' | 'CFA' | 'Hobbies' | '';
  subject: string;
  topic: string;             // Chapter name
  brain_function: 'Analytical' | 'Memorising' | '';
  getting_other_thoughts: 'Yes' | 'No' | string;
  environment_disturbance: string; // TV/Notification/Mobile/Shouting etc.
  mood: 'Sad' | 'Happy' | 'Energetic' | 'Motivated' | string;
  body_status: 'Energetic' | 'Tired' | 'Sleepy' | 'Hungry' | string;
  writing_practice: 'Yes' | 'No' | '';
  laptop_book: 'Laptop' | 'Book' | '';
  motivated: 'Yes' | 'No' | '';
  target_achieved: 'Yes' | 'No' | '';
  remarks: string;
  created_at: string;
}

export interface ObsidianNote {
  id: string;
  title: string;
  content: string;
  tags: string[];
  backlinks: string[]; // IDs of notes referencing this note
  created_at: string;
  updated_at: string;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  useLocal: boolean;
}
