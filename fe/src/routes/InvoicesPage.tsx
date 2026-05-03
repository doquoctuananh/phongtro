import React, { useEffect, useMemo, useState } from 'react';
import { Layout, Table, Button, Space, Modal, Form, InputNumber, message, Popconfirm, Select, Descriptions } from 'antd';
import { EditOutlined, DeleteOutlined, PlusOutlined, EyeOutlined } from '@ant-design/icons';
import { invoiceApi } from '../callApi/invoice.api';
import type { Invoice } from '../callApi/invoice.api';
import { contractApi } from '../callApi/contract.api';
import type { Contract } from '../callApi/contract.api';
import HeaderComponent from '../components/HeaderComponent';
import SidebarComponent from '../components/SidebarComponent';

const { Content } = Layout;

const moneyFormatter = new Intl.NumberFormat('vi-VN');

const formatMoney = (value?: number | string | null) => {
  if (value === null || value === undefined || value === '') {
    return '';
  }

  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? moneyFormatter.format(numericValue) : String(value);
};

const formatStatus = (value?: string | null) => {
  const normalized = (value || '').toLowerCase();
  if (normalized === 'paid') {
    return 'Đã trả';
  }
  return 'Chưa trả';
};

interface InvoiceFormValues {
  contractId: number;
  month: number;
  year: number;
  waterMeter: number;
  electricMeter: number;
  status?: string;
}

const InvoicesPage: React.FC = () => {
  const [messageApi, contextHolder] = message.useMessage();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [isViewModalVisible, setIsViewModalVisible] = useState(false);
  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null);
  const [form] = Form.useForm();
  const [user] = useState<{ role?: string; name?: string } | null>(() => {
    const userData = localStorage.getItem('user');
    return userData ? JSON.parse(userData) : null;
  });

  const contractNameById = useMemo(() => {
    return contracts.reduce<Record<number, string>>((acc, contract) => {
      acc[contract.id] = contract.name;
      return acc;
    }, {});
  }, [contracts]);

  const isStaffRole = (user?.role || '').toLowerCase() === 'staff';
  const isAdminRole = (user?.role || '').toLowerCase() === 'admin';

  const loadData = async (page: number = 1) => {
    try {
      setLoading(true);
      const [invoicesRes, contractsRes] = await Promise.all([
        invoiceApi.getAllInvoices(page, true),
        contractApi.getAllContracts(),
      ]);
      setInvoices(invoicesRes.data.data || []);
      setCurrentPage(invoicesRes.data.pagination?.currentPage || page);
      setTotalCount(invoicesRes.data.pagination?.totalCount || 0);
      setTotalPages(invoicesRes.data.pagination?.totalPages || 1);
      setContracts(contractsRes.data);
    } catch {
      messageApi.error('Không thể tải hóa đơn');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOpenModal = (record?: Invoice) => {
    if (record) {
      setEditingInvoice(record);
      form.setFieldsValue({
        ...record,
        waterMeter: record.totalWater ?? record.moneyWater,
        electricMeter: record.totalelectric ?? record.totalElectric ?? record.moneyElectric,
      });
    } else {
      setEditingInvoice(null);
      form.resetFields();
    }
    setIsModalVisible(true);
  };

  const handleSave = async (values: InvoiceFormValues) => {
    try {
      if (editingInvoice) {
        await invoiceApi.updateInvoice(editingInvoice.id, {
          ...values,
          moneyWater: Number(values.waterMeter),
          moneyElectric: Number(values.electricMeter),
        });
        messageApi.success('Cập nhật hóa đơn thành công');
      } else {
        await invoiceApi.createInvoiceForAdminStaff({
          contractId: Number(values.contractId),
          month: Number(values.month),
          year: Number(values.year),
          waterMeter: Number(values.waterMeter),
          electricMeter: Number(values.electricMeter),
        });
        messageApi.success('Tạo hóa đơn thành công');
      }
      setIsModalVisible(false);
      loadData(currentPage);
    } catch (error: unknown) {
      const status = (error as { response?: { status?: number } })?.response?.status;
      const responseData = (error as { response?: { data?: { message?: string; details?: string } } })?.response?.data;
      const apiMessage = responseData?.message;
      const apiDetails = responseData?.details;

      if (status === 409) {
        messageApi.error(apiMessage || 'Da nhap roi');
        return;
      }

      if (apiMessage && apiDetails) {
        messageApi.error(`${apiMessage}: ${apiDetails}`);
        return;
      }

      messageApi.error(apiMessage || 'Không thể lưu hóa đơn');
    }
  };

  const handleOpenViewModal = (record: Invoice) => {
    setViewingInvoice(record);
    setIsViewModalVisible(true);
  };

  const handleDelete = async (id: number) => {
    try {
      await invoiceApi.deleteInvoice(id);
      messageApi.success('Xóa hóa đơn thành công');
      loadData(currentPage);
    } catch {
      messageApi.error('Không thể xóa hóa đơn');
    }
  };

  const handleRestore = async (id: number) => {
    try {
      const response = await invoiceApi.restoreInvoice(id);
      const apiMessage = response.data?.message;
      const normalizedMessage = (apiMessage || '').toLowerCase();
      if (normalizedMessage.includes('da o trang thai hoat dong')) {
        messageApi.info(apiMessage);
      } else {
        messageApi.success(apiMessage || 'Phục hồi hóa đơn thành công');
      }
      loadData(currentPage);
    } catch (error: unknown) {
      const responseData = (error as { response?: { data?: { message?: string } } })?.response?.data;
      messageApi.error(responseData?.message || 'Không thể phục hồi hóa đơn');
    }
  };

  const handleMarkPaid = async (record: Invoice) => {
    const currentStatus = (record.status || '').toLowerCase();
    if (currentStatus === 'paid') {
      messageApi.info('Hóa đơn đã ở trạng thái Đã trả');
      return;
    }

    try {
      await invoiceApi.markInvoicePaid(record.id);
      messageApi.success('Xác nhận đã trả tiền thành công');
      loadData(currentPage);
    } catch (error: unknown) {
      const responseData = (error as { response?: { data?: { message?: string } } })?.response?.data;
      const apiMessage = responseData?.message;
      if (apiMessage) {
        messageApi.error(apiMessage);
        return;
      }
      messageApi.error('Không thể xác nhận đã trả tiền');
    }
  };

  const columns = [
    {
      title: 'Hợp đồng',
      dataIndex: 'contractId',
      key: 'contractId',
      render: (contractId: number) => contractNameById[contractId] || `Hợp đồng #${contractId}`,
    },
    { title: 'Tháng', dataIndex: 'month', key: 'month' },
    { title: 'Năm', dataIndex: 'year', key: 'year' },
    {
      title: 'Tiền nước',
      dataIndex: 'totalWater',
      key: 'totalWater',
      render: (_: number, record: Invoice) => formatMoney(record.totalWater ?? record.moneyWater),
    },
    {
      title: 'Tiền điện',
      dataIndex: 'totalelectric',
      key: 'totalelectric',
      render: (_: number, record: Invoice) => formatMoney(record.totalelectric ?? record.totalElectric ?? record.moneyElectric),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (value: string | undefined) => formatStatus(value),
    },
    { title: 'Tổng', dataIndex: 'total', key: 'total', render: (value: number) => formatMoney(value) },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: unknown, record: Invoice) => (
        <Space>
          {record.isDeleted ? (
            isAdminRole ? (
              <Popconfirm
                title="Phục hồi hóa đơn"
                description="Bạn có chắc muốn phục hồi hóa đơn này?"
                onConfirm={() => handleRestore(record.id)}
              >
                <Button size="small">Phục hồi</Button>
              </Popconfirm>
            ) : (
              <span>Đã bị xóa</span>
            )
          ) : (
            <>
          <Button
            size="small"
            icon={<EyeOutlined />}
            onClick={() => handleOpenViewModal(record)}
          />
          <Button
            type="primary"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleOpenModal(record)}
          />
          <Button
            size="small"
            onClick={() => handleMarkPaid(record)}
            disabled={(record.status || '').toLowerCase() === 'paid'}
          >
            Xác nhận đã trả tiền
          </Button>
          {!isStaffRole && (
            <Popconfirm
              title="Xóa hóa đơn"
              description="Bạn chắc chắn chứ?"
              onConfirm={() => handleDelete(record.id)}
            >
              <Button danger size="small" icon={<DeleteOutlined />} />
            </Popconfirm>
          )}
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {contextHolder}
      <HeaderComponent userRole={user?.role} userName={user?.name} />
      <Layout>
        <SidebarComponent userRole={user?.role} />
        <Content style={{ padding: '24px' }}>
          <h2>Quản lý hóa đơn</h2>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => handleOpenModal()}
            style={{ marginBottom: 16 }}
          >
            Tạo hóa đơn
          </Button>

          <Table
            columns={columns}
            dataSource={invoices}
            loading={loading}
            rowKey="id"
            pagination={{
              current: currentPage,
              pageSize: 8,
              total: totalCount,
              showSizeChanger: false,
              onChange: (page) => {
                loadData(page);
              },
              showTotal: (total) => `Tổng ${total} hóa đơn • Trang hiện tại: ${currentPage}/${totalPages}`,
            }}
          />

          <Modal
            title={editingInvoice ? 'Sửa hóa đơn' : 'Tạo hóa đơn'}
            open={isModalVisible}
            onOk={() => form.submit()}
            onCancel={() => setIsModalVisible(false)}
          >
            <Form form={form} layout="vertical" onFinish={handleSave}>
              <Form.Item name="contractId" label="Hợp đồng" rules={[{ required: true }]}>
                <Select placeholder="Chọn hợp đồng" style={{ width: '100%' }}>
                  {contracts.map(c => (
                    <Select.Option key={c.id} value={c.id}>{c.name}</Select.Option>
                  ))}
                </Select>
              </Form.Item>
              <Form.Item name="month" label="Tháng" rules={[{ required: true }]}>
                <InputNumber min={1} max={12} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item name="year" label="Năm" rules={[{ required: true }]}>
                <InputNumber min={2020} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item name="waterMeter" label="Tiền nước" rules={[{ required: true }]}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item name="electricMeter" label="Tiền điện" rules={[{ required: true }]}>
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
            </Form>
          </Modal>

          <Modal
            title="Chi tiết hóa đơn"
            open={isViewModalVisible}
            onCancel={() => setIsViewModalVisible(false)}
            footer={[
              <Button key="close" onClick={() => setIsViewModalVisible(false)}>
                Đóng
              </Button>,
            ]}
          >
            {viewingInvoice && (
              <Descriptions column={1} bordered>
                <Descriptions.Item label="Hợp đồng">
                  {contractNameById[viewingInvoice.contractId] || `Hợp đồng #${viewingInvoice.contractId}`}
                </Descriptions.Item>
                <Descriptions.Item label="Tháng">{viewingInvoice.month}</Descriptions.Item>
                <Descriptions.Item label="Năm">{viewingInvoice.year}</Descriptions.Item>
                <Descriptions.Item label="Tiền nước">
                  {formatMoney(viewingInvoice.totalWater ?? viewingInvoice.moneyWater)}
                </Descriptions.Item>
                <Descriptions.Item label="Tiền điện">
                  {formatMoney(viewingInvoice.totalelectric ?? viewingInvoice.totalElectric ?? viewingInvoice.moneyElectric)}
                </Descriptions.Item>
                <Descriptions.Item label="Trạng thái">{formatStatus(viewingInvoice.status)}</Descriptions.Item>
                <Descriptions.Item label="Tổng">{formatMoney(viewingInvoice.total)}</Descriptions.Item>
              </Descriptions>
            )}
          </Modal>
        </Content>
      </Layout>
    </Layout>
  );
};

export default InvoicesPage;
