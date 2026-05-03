import apiClient from './apiClient';

export interface CreateNotificationRequest {
  title: string;
  description: string;
}

export interface UpdateNotificationRequest {
  status?: string;
}

export interface PagedNotificationResponse {
  data: Notification[];
  pagination: {
    currentPage: number;
    limit: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export interface Notification {
  id: number;
  userId: number;
  title: string;
  description: string;
  status: string;
  createdAt?: string;
  isDeleted: boolean;
}

export const notificationApi = {
  getNotifications: (page: number = 1) => apiClient.get<PagedNotificationResponse>('/notification', { params: { page } }),
  getNotificationById: (id: number) => apiClient.get<Notification>(`/notification/${id}`),
  createNotification: (data: CreateNotificationRequest) => apiClient.post<Notification>('/notification', data),
  updateNotification: (id: number, data: UpdateNotificationRequest) => apiClient.put<Notification>(`/notification/${id}`, data),
  deleteNotification: (id: number) => apiClient.delete(`/notification/${id}`),
  restoreNotification: (id: number) => apiClient.put<Notification>(`/notification/${id}/restore`),
  sendViolation: (data: { UserId: number; Title: string; Description: string }) => apiClient.post('/Notification/violation', data),
};
