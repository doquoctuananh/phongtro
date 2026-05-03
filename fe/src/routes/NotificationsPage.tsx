import React, { useEffect, useState, useCallback } from 'react';
import { Layout, Table, Button, Space, Modal, Form, Input, Select, message, Popconfirm, Tag, Descriptions, Spin, InputNumber } from 'antd';
import { EditOutlined, DeleteOutlined, PlusOutlined, EyeOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { notificationApi } from '../callApi/notification.api';
import type { CreateNotificationRequest, Notification } from '../callApi/notification.api';
import { userApi } from '../callApi/auth.api';
import type { User } from '../callApi/types';
import HeaderComponent from '../components/HeaderComponent';
import SidebarComponent from '../components/SidebarComponent';

const { Content } = Layout;

interface LocalUserInfo {
  role?: string;
  name?: string;
}

const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingNotif, setEditingNotif] = useState<Notification | null>(null);
  const [detailNotif, setDetailNotif] = useState<Notification | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [isDetailVisible, setIsDetailVisible] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [studentCache, setStudentCache] = useState<Record<number, User>>({});
  const [studentList, setStudentList] = useState<User[]>([]);
  const [form] = Form.useForm();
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
  const statusLabels: Record<string, string> = {
    Pending: 'Chờ xử lý',
    Resolved: 'Đã xử lý',
    Rejected: 'Đã từ chối',
  };

  const canEditStatus = user?.role === 'Admin' || user?.role === 'Staff';
  const canDelete = user?.role === 'Admin';
  const canCreate = user?.role === 'Student';
  const canSendViolation = user?.role === 'Admin' || user?.role === 'Staff';

  const [isViolationModalVisible, setIsViolationModalVisible] = useState(false);
  const [violationForm] = Form.useForm();

  useEffect(() => {
    const fetchNotifications = async (page: number = 1) => {
      try {
        setLoading(true);
        const notifsRes = await notificationApi.getNotifications(page);
        setNotifications(notifsRes.data.data);
        setCurrentPage(notifsRes.data.pagination.currentPage);
        setTotalCount(notifsRes.data.pagination.totalCount);

        // Fetch student info for each notification
        const userIds = notifsRes.data.data.map(n => n.userId);
        const uniqueUserIds = [...new Set(userIds)];
        
        const newStudentCache: Record<number, User> = {};
        for (const userId of uniqueUserIds) {
          try {
            const userRes = await userApi.getUserById(userId);
            newStudentCache[userId] = userRes.data;
          } catch {
            // Silently fail for individual user fetch
          }
        }
        setStudentCache(prevCache => ({ ...prevCache, ...newStudentCache }));
      } catch {
        message.error('Không thể tải yêu cầu');
      } finally {
        setLoading(false);
      }
    };

    void fetchNotifications(1);

    // load student list for violation selector
    (async () => {
      try {
        const res = await userApi.getStudentList();
        setStudentList(res.data || []);
      } catch {
        // ignore
      }
    })();
  }, []);

  const loadNotifications = useCallback(async (page: number = 1) => {
    try {
      setLoading(true);
      const notifsRes = await notificationApi.getNotifications(page);
      setNotifications(notifsRes.data.data);
      setCurrentPage(notifsRes.data.pagination.currentPage);
      setTotalCount(notifsRes.data.pagination.totalCount);

      // Fetch student info for each notification
      const userIds = notifsRes.data.data.map(n => n.userId);
      const uniqueUserIds = [...new Set(userIds)];
      
      const newStudentCache: Record<number, User> = {};
      for (const userId of uniqueUserIds) {
        try {
          const userRes = await userApi.getUserById(userId);
          newStudentCache[userId] = userRes.data;
        } catch {
          // Silently fail for individual user fetch
        }
      }
      setStudentCache(prevCache => ({ ...prevCache, ...newStudentCache }));
    } catch {
      message.error('Không thể tải yêu cầu');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleOpenModal = (record?: Notification) => {
    if (record) {
      setEditingNotif(record);
      form.setFieldsValue({ status: record.status });
    } else {
      if (!canCreate) {
        message.error('Chỉ sinh viên mới có thể tạo yêu cầu hỗ trợ');
        return;
      }
      setEditingNotif(null);
      form.resetFields();
    }
    setIsModalVisible(true);
  };

  const handleViewDetail = async (id: number) => {
    try {
      setDetailLoading(true);
      const response = await notificationApi.getNotificationById(id);
      setDetailNotif(response.data);
      setIsDetailVisible(true);
    } catch {
      message.error('Không thể tải chi tiết yêu cầu');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSave = async (values: CreateNotificationRequest & { status?: string }) => {
    try {
      if (editingNotif) {
        const payload = { status: values.status || 'Resolved' };
        await notificationApi.updateNotification(editingNotif.id, payload);
        message.success('Cập nhật trạng thái thành công');
      } else {
        const payload: CreateNotificationRequest = {
          title: values.title,
          description: values.description,
        };
        await notificationApi.createNotification(payload);
        message.success('Tạo yêu cầu thành công');
      }
      setIsModalVisible(false);
      await loadNotifications(currentPage);
    } catch {
      message.error('Không thể lưu yêu cầu');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await notificationApi.deleteNotification(id);
      message.success('Xóa yêu cầu thành công');
      await loadNotifications(currentPage);
    } catch {
      message.error('Không thể xóa yêu cầu');
    }
  };

  const handleRestore = async (id: number) => {
    try {
      await notificationApi.restoreNotification(id);
      message.success('Phục hồi yêu cầu thành công');
      await loadNotifications(currentPage);
    } catch {
      message.error('Không thể phục hồi yêu cầu');
    }
  };

  const formatCreatedAt = (value?: string) => {
    if (!value) {
      return '-';
    }
    const parsed = dayjs(value);
    return parsed.isValid() ? parsed.format('DD/MM/YYYY HH:mm:ss') : value;
  };

  const columns = [
    { title: 'Tiêu đề', dataIndex: 'title', key: 'title' },
    {
      title: 'Ngày tạo',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (value?: string) => formatCreatedAt(value),
    },
    ...(canEditStatus ? [
      {
        title: 'Tên sinh viên',
        dataIndex: 'studentName',
        key: 'studentName',
        render: (_: unknown, record: Notification) => {
          const student = studentCache[record.userId];
          return student?.name ?? '-';
        },
      },
      {
        title: 'Mã sinh viên',
        dataIndex: 'studentCode',
        key: 'studentCode',
        render: (_: unknown, record: Notification) => {
          const student = studentCache[record.userId];
          return student?.code ?? '-';
        },
      },
    ] : []),
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const color = status === 'Resolved' ? 'green' : status === 'Rejected' ? 'red' : 'orange';
        return <Tag color={color}>{statusLabels[status] || status}</Tag>;
      },
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: unknown, record: Notification) => (
        <Space>
          {record.isDeleted ? (
            user?.role === 'Admin' ? (
              <Popconfirm
                title="Phục hồi yêu cầu"
                description="Bạn chắc chắn muốn phục hồi yêu cầu này?"
                onConfirm={() => handleRestore(record.id)}
              >
                <Button size="small">Phục hồi</Button>
              </Popconfirm>
            ) : user?.role === 'Staff' ? (
              <span style={{ color: '#999' }}>Đã bị xóa</span>
            ) : (
              <Button
                type="default"
                size="small"
                icon={<EyeOutlined />}
                onClick={() => handleViewDetail(record.id)}
              />
            )
          ) : (
            <>
              <Button
                type="default"
                size="small"
                icon={<EyeOutlined />}
                onClick={() => handleViewDetail(record.id)}
              />
              {canEditStatus && (
                <>
                  <Button
                    type="primary"
                    size="small"
                    icon={<EditOutlined />}
                    onClick={() => handleOpenModal(record)}
                  />
                  {canDelete && (
                    <Popconfirm
                      title="Xóa yêu cầu"
                      description="Bạn chắc chắn chứ?"
                      onConfirm={() => handleDelete(record.id)}
                    >
                      <Button danger size="small" icon={<DeleteOutlined />} />
                    </Popconfirm>
                  )}
                </>
              )}
            </>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <HeaderComponent userRole={user?.role} userName={user?.name} />
      <Layout>
        <SidebarComponent userRole={user?.role} />
        <Content style={{ padding: '24px' }}>
          <h2>Yêu cầu hỗ trợ</h2>
          {canCreate && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => handleOpenModal()}
              style={{ marginBottom: 16 }}
            >
              Tạo yêu cầu
            </Button>
          )}

          {canSendViolation && (
            <Button
              type="default"
              style={{ marginLeft: 8, marginBottom: 16 }}
              onClick={() => {
                violationForm.resetFields();
                setIsViolationModalVisible(true);
              }}
            >
              Gửi vi phạm
            </Button>
          )}

          <Table
            columns={columns}
            dataSource={notifications}
            loading={loading}
            rowKey="id"
            pagination={{
              current: currentPage,
              pageSize: 8,
              total: totalCount,
              showSizeChanger: false,
              onChange: (page) => loadNotifications(page),
            }}
          />

          <Modal
            title="Gửi vi phạm"
            open={isViolationModalVisible}
            onCancel={() => setIsViolationModalVisible(false)}
            onOk={() => violationForm.submit()}
            destroyOnClose
          >
            <Form
              form={violationForm}
              layout="vertical"
              onFinish={async (values: { UserId: number; Title: string; Description: string }) => {
                try {
                  // POST to violation endpoint
                  await notificationApi.sendViolation(values);
                  message.success('Gửi vi phạm thành công');
                  setIsViolationModalVisible(false);
                  await loadNotifications(currentPage);
                } catch (err) {
                  message.error('Không thể gửi vi phạm');
                }
              }}
            >
              <Form.Item
                name="UserId"
                label="Sinh viên"
                rules={[{ required: true, message: 'Vui lòng chọn sinh viên' }]}
              >
                <Select
                  showSearch
                  placeholder="Chọn sinh viên"
                  optionFilterProp="children"
                  filterOption={(input, option) =>
                    String(option?.children).toLowerCase().includes(String(input).toLowerCase())
                  }
                >
                  {studentList.map((s) => (
                    <Select.Option key={s.id} value={s.id}>
                      {s.code ? `${s.code} - ${s.name}` : s.name}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>

              <Form.Item
                name="Title"
                label="Tiêu đề"
                rules={[{ required: true, message: 'Vui lòng nhập tiêu đề' }]}
              >
                <Input />
              </Form.Item>

              <Form.Item
                name="Description"
                label="Mô tả"
                rules={[{ required: true, message: 'Vui lòng nhập mô tả' }]}
              >
                <Input.TextArea rows={4} />
              </Form.Item>
            </Form>
          </Modal>

          <Modal
            title={editingNotif ? 'Cập nhật trạng thái' : 'Tạo yêu cầu'}
            open={isModalVisible}
            onOk={() => form.submit()}
            onCancel={() => setIsModalVisible(false)}
          >
            <Form form={form} layout="vertical" onFinish={handleSave}>
              {editingNotif ? (
                <Form.Item
                  name="status"
                  label="Trạng thái"
                  rules={[{ required: true, message: 'Vui lòng chọn trạng thái' }]}
                >
                  <Select placeholder="Chọn trạng thái">
                    <Select.Option value="Pending">Chờ xử lý</Select.Option>
                    <Select.Option value="Resolved">Đã xử lý</Select.Option>
                    <Select.Option value="Rejected">Từ chối</Select.Option>
                  </Select>
                </Form.Item>
              ) : (
                <>
                  <Form.Item name="title" label="Tiêu đề" rules={[{ required: true }]}>
                    <Input />
                  </Form.Item>
                  <Form.Item name="description" label="Mô tả" rules={[{ required: true }]}>
                    <Input.TextArea />
                  </Form.Item>
                </>
              )}
            </Form>
          </Modal>

          <Modal
            title="Chi tiết yêu cầu"
            open={isDetailVisible}
            footer={null}
            onCancel={() => setIsDetailVisible(false)}
            destroyOnClose
          >
            {detailLoading ? (
              <Spin />
            ) : (
              <Descriptions bordered column={1} size="small">
                <Descriptions.Item label="Tiêu đề">{detailNotif?.title ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="Mô tả">{detailNotif?.description ?? '-'}</Descriptions.Item>
                <Descriptions.Item label="Ngày tạo">{formatCreatedAt(detailNotif?.createdAt)}</Descriptions.Item>
                <Descriptions.Item label="Trạng thái">{statusLabels[detailNotif?.status || ''] || detailNotif?.status || '-'}</Descriptions.Item>
              </Descriptions>
            )}
          </Modal>
        </Content>
      </Layout>
    </Layout>
  );
};

export default NotificationsPage;
