import apiClient from './apiClient';
import type { User, LoginResponse, PagedResponse } from './types';

export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post<LoginResponse>('/auth/login', { email, password }),
};

export const userApi = {
  getUsers: (page: number, limit: number, includeDeleted = false) =>
    apiClient.get<PagedResponse<User>>('/User', { params: { page, limit, includeDeleted } }),
  getStudents: (page: number, limit: number, includeDeleted = false) =>
    apiClient.get<PagedResponse<User>>('/User/students', { params: { page, limit, includeDeleted } }),
  getStaff: (page: number, limit: number, includeDeleted = false) =>
    apiClient.get<PagedResponse<User>>('/User/staff', { params: { page, limit, includeDeleted } }),
  searchUsers: (search: string, page: number, limit: number, includeDeleted = false) =>
    apiClient.get<PagedResponse<User>>('/User/search', { params: { search, page, limit, includeDeleted } }),
  searchStudents: (search: string, page: number, limit: number, includeDeleted = false) =>
    apiClient.get<PagedResponse<User>>('/User/search-students', { params: { search, page, limit, includeDeleted } }),
  searchStaff: (search: string, page: number, limit: number, includeDeleted = false) =>
    apiClient.get<PagedResponse<User>>('/User/search-staff', { params: { search, page, limit, includeDeleted } }),
  getStudentList: () => apiClient.get<User[]>('/User/student-list'),
  getMe: () => apiClient.get<User>('/User/me'),
  updateMeImage: (image: File) => {
    const formData = new FormData();
    formData.append('image', image);
    return apiClient.put<{ image: string }>('/User/me/image', formData);
  },
  getUserById: (id: number) => apiClient.get<User>(`/User/${id}`),
  createUser: (data: any) => apiClient.post<User>('/User', data),
  updateUser: (id: number, data: any) => apiClient.put<User>(`/User/${id}`, data),
  deleteUser: (id: number) => apiClient.delete(`/User/${id}`),
  restoreUser: (id: number) => apiClient.post(`/User/${id}/restore`),
  changePassword: (data: any) => apiClient.post('/User/change-password', data),
};
