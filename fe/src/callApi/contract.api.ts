import apiClient from './apiClient';

interface ContractUserRef {
  id: number;
  code: string;
  name: string;
}

interface ContractDepartmentRef {
  id: number;
  name: string;
  price?: number;
}

export interface ContractPagination {
  currentPage: number;
  limit: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ContractPagedResponse {
  data: Contract[];
  pagination: ContractPagination;
}

export interface ContractFilterParams {
  roomName?: string;
  studentName?: string;
  studentCode?: string;
  startDate?: string;
  endDate?: string;
}

export interface Contract {
  id: number;
  userId: number;
  user?: ContractUserRef;
  departmentId: number;
  department?: ContractDepartmentRef;
  name: string;
  priceWater: number;
  priceElectric: number;
  priceOtherServices: number;
  startDate: string;
  timeExpire: string;
  status: string;
  deposit: number;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;
}

export const contractApi = {
  getAllContracts: () => apiClient.get<Contract[]>('/contract'),
  getMyContracts: () => apiClient.get<Contract[] | Contract>('/Contract/me'),
  getAllContractsPaged: (page: number = 1, limit: number = 8) =>
    apiClient.get<ContractPagedResponse>('/contract/all', {
      params: { page, limit },
    }),
  searchContracts: (page: number = 1, limit: number = 8, filters?: ContractFilterParams) =>
    apiClient.get<ContractPagedResponse>('/contract/search', {
      params: {
        page,
        limit,
        ...(filters || {}),
      },
    }),
  getContractById: (id: number) => apiClient.get<Contract>(`/contract/${id}`),
  checkUserContract: (userId: number) => apiClient.get<any>(`/Contract/check-user/${userId}`),
  createContract: (data: any) => apiClient.post<Contract>('/contract', data),
  updateContract: (id: number, data: any) => apiClient.put<Contract>(`/contract/${id}`, data),
  deleteContract: (id: number) => apiClient.delete(`/contract/${id}`),
  restoreContract: (id: number) => apiClient.patch<Contract>(`/contract/restore/${id}`),
};
