import apiClient from './apiClient';
import type { PagedResponse } from './types';

export interface Department {
  id: number;
  name: string;
  capacity: number;
  price: number;
  description: string;
  isDeleted: boolean;
  image?: string;
  createdAt: string;
}

export const departmentApi = {
  getAllDepartments: (page: number = 1, limit: number = 8) => apiClient.get<PagedResponse<Department>>('/Department', { params: { page, limit } }),
  getDepartmentById: (id: number) => apiClient.get<Department>(`/Department/${id}`),
  getDepartmentList: () => apiClient.get<Department[]>('/Department/list'),
  createDepartment: (data: any) => apiClient.post<Department>('/Department', data),
  updateDepartment: (id: number, data: any) => apiClient.put<Department>(`/Department/${id}`, data),
  deleteDepartment: (id: number) => apiClient.delete(`/Department/${id}`),
  restoreDepartment: (id: number) => apiClient.post<Department>(`/Department/${id}/restore`),
  searchDepartments: (name: string, page: number = 1, limit: number = 8) =>
    apiClient.get<PagedResponse<Department>>('/Department/search', { params: { name, page, limit } }),
};
