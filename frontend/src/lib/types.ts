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
  status?: string;
  instructor_name?: string;
  progress_percent?: string;
};
