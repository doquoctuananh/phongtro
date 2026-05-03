export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  phone: string;
  image?: string;
  code: string;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface PagedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
