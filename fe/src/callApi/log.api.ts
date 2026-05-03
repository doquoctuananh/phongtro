import apiClient from './apiClient';

export interface ActivityLog {
  id: number;
  action: string;
  tableName?: string;
  recordId?: number;
  actionTime?: string;
  createdAt?: string;
  userId?: number;
  userName?: string;
  userRole?: string;
  details?: string;
  [key: string]: unknown;
}

export interface LogPagination {
  currentPage: number;
  limit: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface LogFilters {
  fromTime?: string;
  toTime?: string;
  action?: string;
}

export interface GetLogsResponse {
  data: ActivityLog[];
  pagination: LogPagination;
  filters: LogFilters;
}

interface GetLogsParams {
  page?: number;
  fromTime?: string;
  toTime?: string;
  action?: string;
}

export const logApi = {
  getLogs: (params: GetLogsParams = {}) =>
    apiClient.get<GetLogsResponse>('/Log', {
      params: {
        page: params.page ?? 1,
        fromTime: params.fromTime,
        toTime: params.toTime,
        action: params.action,
      },
    }),
  deleteLog: (id: number) => apiClient.delete(`/Log/${id}`),
};
