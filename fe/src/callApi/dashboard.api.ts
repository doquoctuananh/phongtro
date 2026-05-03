import apiClient from './apiClient';

export const dashboardApi = {
  getUsers: () => apiClient.get<any>('/Dashboard/users'),
  getStaff: () => apiClient.get<any>('/Dashboard/staff'),
  getStudents: () => apiClient.get<any>('/Dashboard/students'),
  getDepartments: () => apiClient.get<any>('/Dashboard/departments'),
  getContracts: () => apiClient.get<any>('/Dashboard/contracts'),
  getInvoices: () => apiClient.get<any>('/Dashboard/invoices'),
};
