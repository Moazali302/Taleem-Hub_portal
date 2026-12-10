export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl?: '';
  initials: string;
}

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  lastLogin: string | null;
}

export interface LanguageOption {
  code: string;
  label: string;
}
 