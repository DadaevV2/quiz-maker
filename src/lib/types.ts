// Универсальные типы для всего проекта

export interface Option {
  id: string;
  text: string;
  is_correct: boolean;
}

export interface Question {
  id: string;
  text: string;
  image_url: string | null;
  options: Option[];
}

export interface Quiz {
  id?: string;
  title: string;
  questions: Question[];
}

// Типы для Supabase (с order_index и quiz_id)
export interface QuestionDB {
  id: string;
  quiz_id: string;
  order_index: number;
  text: string;
  image_url: string | null;
  options: Option[];
}

export interface QuizDB {
  id: string;
  title: string;
  guest_token: string;
  is_published: boolean;
  questions: QuestionDB[];
}
