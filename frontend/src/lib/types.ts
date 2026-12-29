export type User = {
  id: string;
  fullName: string;
  email: string;
  roles: string[];
};

export type Course = {
  id: string;
  title: string;
  description?: string;
  category?: string;
  difficulty?: string;
  thumbnail_url?: string;
  price?: string | number;
  status?: string;
  instructor_name?: string;
  progress_percent?: string;
};

export type Enrollment = {
  id: string;
  course_id: string | null;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  category: string | null;
  difficulty: string | null;
  progress_percent: string | number | null;
};

export type Module = {
  id: string;
  course_id: string;
  title: string;
  order_index: number;
  lesson_count: number;
  quiz_count: number;
};

export type CourseModuleSummary = {
  id: string;
  title: string;
  order_index: number;
  lectures: { id: string; title: string; video_url?: string | null }[];
};

export type CourseModuleCollection = {
  modules: CourseModuleSummary[];
};

export type Assignment = {
  id: string;
  course_id: string | null;
  title: string | null;
  instructions: string | null;
  rubric: unknown;
  due_date: string | null;
};

export type AssignmentSubmission = {
  id: string;
  assignment_id: string | null;
  user_id: string | null;
  file_url: string | null;
  submitted_at: string | null;
  grade: string | number | null;
  candidate_name: string;
  assignment_title: string;
  rubric: unknown;
};

export type Announcement = {
  id: string;
  course_id: string | null;
  posted_by: string | null;
  posted_by_name: string | null;
  content: string | null;
  created_at: string | null;
};

export type QuizOption = {
  id: string;
  option_text: string | null;
  is_correct: boolean | null;
};

export type QuizQuestion = {
  id: string;
  question_text: string | null;
  question_type: string | null;
  order_index: number | null;
  quiz_options: QuizOption[];
};

export type LessonQuiz = {
  id: string;
  title: string | null;
  questions: QuizQuestion[];
};

export type Lecture = {
  id: string;
  module_id: string | null;
  title: string;
  video_url: string | null;
  order_index: number;
  resource_urls: string[];
  quiz: LessonQuiz | null;
};

export type LectureNote = {
  id: string;
  timestamp_seconds: number;
  content: string;
};
