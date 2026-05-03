import apiClient from './apiClient';

export interface Invoice {
  id: number;
  contractId: number;
  month: number;
  year: number;
  status?: string;
  totalWater?: number;
  totalElectric?: number;
  totalelectric?: number;
  moneyWater?: number;
  moneyElectric?: number;
  createdAt: string;
  updatedAt: string;
  total: number;
  isDeleted: boolean;
}

export interface InvoicePagination {
  currentPage: number;
  limit: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface InvoiceListResponse {
  data: Invoice[];
  pagination: InvoicePagination;
}

export interface RestoreInvoiceResponse {
  message: string;
  invoice: Invoice;
}

export interface StudentCreateInvoiceRequest {
  contractId: number;
  waterMeter: number;
  electricMeter: number;
  month: number;
  year: number;
}

export interface AdminStaffCreateInvoiceRequest {
  contractId: number;
  userId?: number;
  waterMeter: number;
  electricMeter: number;
  month: number;
  year: number;
  status?: string;
}

export const invoiceApi = {
  getAllInvoices: (page: number = 1, includeDeleted: boolean = false) => apiClient.get<InvoiceListResponse>('/invoice', {
    params: { page, includeDeleted },
  }),
  getInvoiceById: (id: number) => apiClient.get<Invoice>(`/invoice/${id}`),
  createInvoice: (data: any) => apiClient.post<Invoice>('/invoice', data),
  createInvoiceForAdminStaff: (data: AdminStaffCreateInvoiceRequest) =>
    apiClient.post('/invoice/admin-staff-create', data),
  createInvoiceForStudent: (data: StudentCreateInvoiceRequest) =>
    apiClient.post('/invoice/student-create', data),
  markInvoicePaid: (id: number) => apiClient.patch(`/invoice/${id}/mark-paid`),
  restoreInvoice: (id: number) => apiClient.patch<RestoreInvoiceResponse>(`/Invoice/restore/${id}`),
  updateInvoice: (id: number, data: any) => apiClient.put<Invoice>(`/invoice/${id}`, data),
  deleteInvoice: (id: number) => apiClient.delete(`/invoice/${id}`),
};
