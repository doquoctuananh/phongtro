import React, { useEffect, useState } from 'react';
import { Layout, Table, Button, Space, Select, DatePicker, message, Popconfirm, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import { DeleteOutlined, SearchOutlined, ReloadOutlined } from '@ant-design/icons';
import HeaderComponent from '../components/HeaderComponent';
import SidebarComponent from '../components/SidebarComponent';
import { logApi } from '../callApi/log.api';
import type { ActivityLog } from '../callApi/log.api';

const { Content } = Layout;
const { RangePicker } = DatePicker;
const { Text } = Typography;
const actionOptions = [
  { value: 'Create', label: 'Tạo mới' },
  { value: 'Update', label: 'Cập nhật' },
  { value: 'Delete', label: 'Xóa' },
  { value: 'Restore', label: 'Phục hồi' },
  { value: 'MarkPaid', label: 'Đánh dấu đã thanh toán' },
  { value: 'UpdateMyImage', label: 'Cập nhật ảnh đại diện' },
];

interface LocalUserInfo {
  role?: string;
  name?: string;
}

const LogsPage: React.FC = () => {
  const [user] = useState<LocalUserInfo | null>(() => {
    const userData = localStorage.getItem('user');
    if (!userData) {
      return null;
    }
    try {
      return JSON.parse(userData) as LocalUserInfo;
    } catch {
      return null;
    }
  });
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionKeyword, setActionKeyword] = useState<string | undefined>(undefined);
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pageSize, setPageSize] = useState(8);
  const [messageApi, contextHolder] = message.useMessage();

  const fetchLogs = async (
    page: number = 1,
    options?: {
      role?: string;
      action?: string;
      range?: [Dayjs | null, Dayjs | null] | null;
    }
  ) => {
    const role = options?.role ?? user?.role;
    if (role !== 'Admin' && role !== 'Staff') {
      return;
    }

    try {
      setLoading(true);

      const hasRangeInOptions = !!options && 'range' in options;
      const hasActionInOptions = !!options && 'action' in options;
      const effectiveRange = hasRangeInOptions ? (options?.range ?? null) : dateRange;
      const effectiveAction = hasActionInOptions ? options?.action : actionKeyword;

      const fromTime = effectiveRange?.[0] ? dayjs(effectiveRange[0]).startOf('day').toISOString() : undefined;
      const toTime = effectiveRange?.[1] ? dayjs(effectiveRange[1]).endOf('day').toISOString() : undefined;
      const action = effectiveAction?.trim() || undefined;

      const response = await logApi.getLogs({
        page,
        fromTime,
        toTime,
        action,
      });

      const payload = response.data;
      setLogs(payload.data ?? []);
      setCurrentPage(payload.pagination?.currentPage ?? page);
      setPageSize(payload.pagination?.limit ?? 8);
      setTotal(payload.pagination?.totalCount ?? 0);
    } catch {
      messageApi.error('Không thể tải nhật ký hoạt động');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role !== 'Admin' && user?.role !== 'Staff') {
      return;
    }

    const loadInitialLogs = async () => {
      try {
        const response = await logApi.getLogs({ page: 1 });
        const payload = response.data;
        setLogs(payload.data ?? []);
        setCurrentPage(payload.pagination?.currentPage ?? 1);
        setPageSize(payload.pagination?.limit ?? 8);
        setTotal(payload.pagination?.totalCount ?? 0);
      } catch {
        messageApi.error('Không thể tải nhật ký hoạt động');
      }
    };

    void loadInitialLogs();
  }, [user?.role, messageApi]);

  const handleSearch = () => {
    fetchLogs(1, { action: actionKeyword, range: dateRange });
  };

  const handleReset = () => {
    setActionKeyword(undefined);
    setDateRange(null);
    fetchLogs(1, { action: undefined, range: null });
  };

  const handleDelete = async (id: number) => {
    try {
      await logApi.deleteLog(id);
      messageApi.success('Xóa log thành công');

      const shouldGoPrevPage = logs.length === 1 && currentPage > 1;
      fetchLogs(shouldGoPrevPage ? currentPage - 1 : currentPage);
    } catch (error: unknown) {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 404) {
        messageApi.error('Log không tồn tại hoặc đã bị xóa');
      } else if (status === 403) {
        messageApi.error('Bạn không có quyền xóa log');
      } else {
        messageApi.error('Không thể xóa log');
      }
    }
  };

  const renderActor = (record: ActivityLog) => {
    const actor =
      (record.userName as string | undefined) ||
      ((record.user as { name?: string } | undefined)?.name ?? '') ||
      (record.createdBy as string | undefined) ||
      '-';
    return actor;
  };

  const formatActionTime = (record: ActivityLog) => {
    const rawValue = (record.actionTime || record.createdAt || '') as string;
    if (!rawValue) {
      return '-';
    }

    // Backend may return "YYYY-MM-DD HH:mm:ss", normalize to improve parsing consistency.
    const normalized = rawValue.includes(' ') && !rawValue.includes('T')
      ? rawValue.replace(' ', 'T')
      : rawValue;
    const parsed = dayjs(normalized);
    return parsed.isValid() ? parsed.format('DD/MM/YYYY HH:mm:ss') : rawValue;
  };

  const translateAction = (action: string) => {
    const actionLabels: Record<string, string> = {
      Restore: 'Phục hồi',
      Delete: 'Xóa',
      MarkPaid: 'Đánh dấu đã thanh toán',
      Create: 'Tạo mới',
      UpdateMyImage: 'Cập nhật ảnh đại diện',
      Update: 'Cập nhật',
    };

    return actionLabels[action] || action;
  };

  const translateTableName = (tableName?: string) => {
    if (!tableName) {
      return '-';
    }

    const tableLabels: Record<string, string> = {
      Invoices: 'Hóa đơn',
      Contracts: 'Hợp đồng',
      Departments: 'Phòng',
      Users: 'Người dùng',
      Notifications: 'Yêu cầu hỗ trợ',
      Logs: 'Nhật ký hoạt động',
    };

    return tableLabels[tableName] || tableName;
  };

  const translateUserRole = (role?: string) => {
    if (!role) {
      return '-';
    }

    const roleLabels: Record<string, string> = {
      Admin: 'Quản trị viên',
      Staff: 'Cán bộ',
      Student: 'Học sinh',
    };

    return roleLabels[role] || role;
  };

  const columns: ColumnsType<ActivityLog> = [
    {
      title: 'Bảng thực hiện',
      dataIndex: 'tableName',
      key: 'tableName',
      render: (value?: string) => translateTableName(value),
    },
    {
      title: 'Hành động',
      dataIndex: 'action',
      key: 'action',
      render: (value: string) => (value ? translateAction(value) : '-'),
    },
    {
      title: 'Người thực hiện',
      key: 'actor',
      render: (_: unknown, record: ActivityLog) => renderActor(record),
    },
    {
      title: 'Vai trò',
      dataIndex: 'userRole',
      key: 'userRole',
      render: (value?: string) => translateUserRole(value),
    },
    {
      title: 'Thời gian',
      key: 'actionTime',
      width: 220,
      render: (_: unknown, record: ActivityLog) => formatActionTime(record),
    },
  ];

  if (user?.role === 'Admin') {
    columns.push({
      title: 'Thao tác',
      key: 'actions',
      width: 120,
      render: (_: unknown, record: ActivityLog) => (
        <Popconfirm
          title="Xóa log"
          description="Bạn chắc chắn muốn xóa log này?"
          onConfirm={() => handleDelete(record.id)}
        >
          <Button danger size="small" icon={<DeleteOutlined />} />
        </Popconfirm>
      ),
    });
  }

  const canViewLogs = user?.role === 'Admin' || user?.role === 'Staff';

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {contextHolder}
      <HeaderComponent userRole={user?.role} userName={user?.name} />
      <Layout>
        <SidebarComponent userRole={user?.role} />
        <Content style={{ padding: '24px' }}>
          <h2>Nhật ký hoạt động</h2>

          {!canViewLogs ? (
            <Text type="danger">Bạn không có quyền truy cập trang này.</Text>
          ) : (
            <>
              <Space wrap style={{ marginBottom: 16 }}>
                <Select
                  placeholder="Chọn hành động"
                  value={actionKeyword}
                  onChange={(value) => setActionKeyword(value)}
                  style={{ width: 280 }}
                  options={actionOptions}
                  allowClear
                />
                <RangePicker
                  showTime
                  value={dateRange}
                  onChange={(values) => setDateRange(values as [Dayjs | null, Dayjs | null] | null)}
                  format="DD/MM/YYYY HH:mm:ss"
                />
                <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
                  Tìm
                </Button>
                <Button icon={<ReloadOutlined />} onClick={handleReset}>
                  Hủy tìm kiếm
                </Button>
              </Space>

              <Table
                rowKey="id"
                columns={columns}
                dataSource={logs}
                loading={loading}
                pagination={{
                  current: currentPage,
                  pageSize,
                  total,
                  showSizeChanger: false,
                  onChange: (page) => fetchLogs(page),
                }}
              />
            </>
          )}
        </Content>
      </Layout>
    </Layout>
  );
};

export default LogsPage;
