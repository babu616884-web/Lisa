export interface User {
  id: string;
  email: string;
  role: 'admin' | 'user';
  status: 'active' | 'blocked';
  createdAt: string;
}

export interface ContentItem {
  id: string;
  title: string;
  type: 'file' | 'link' | 'text' | 'code';
  category: string;
  url?: string;
  fileName?: string;
  createdAt: string;
}

export interface ActivityLog {
  action: string;
  timestamp: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}
