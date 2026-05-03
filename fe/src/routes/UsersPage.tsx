import React, { useEffect, useState } from 'react';
import { Layout, Table, Button, Space, Modal, Form, Input, message, Popconfirm, Select, Upload, Tabs, Descriptions, Avatar } from 'antd';
import { EditOutlined, DeleteOutlined, PlusOutlined, UploadOutlined, EyeOutlined, UndoOutlined } from '@ant-design/icons';
import { userApi } from '../callApi/auth.api';
import { API_URL } from '../configs/constants';
import dayjs from 'dayjs';
import type { User } from '../callApi/types';
import HeaderComponent from '../components/HeaderComponent';
import SidebarComponent from '../components/SidebarComponent';

const { Content } = Layout;

const UsersPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [form] = Form.useForm();
  const [user, setUser] = useState<any>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadFileList, setUploadFileList] = useState<any[]>([]);
  const [viewUser, setViewUser] = useState<User | null>(null);
  const [isViewModalVisible, setIsViewModalVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<'students' | 'staff' | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [searchName, setSearchName] = useState('');
  const [searchCode, setSearchCode] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [total, setTotal] = useState(0);
  const [messageApi, contextHolder] = message.useMessage();
  const roleLabels: Record<string, string> = {
    Admin: 'Quản trị',
    Staff: 'Cán bộ',
    Student: 'Sinh viên',
  };

  // Base URL for serving uploaded files — strip trailing `/api` if present
  const apiBase = API_URL.replace(/\/api\/?$/i, '');

  const handleSearch = () => {
    setPage(1);
    fetchUsers(user?.role, activeTab, 1, pageSize, '');
  };

  const handleCancelModal = () => {
    form.resetFields();
    setSelectedFile(null);
    setUploadFileList([]);
    setIsModalVisible(false);
  };

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
      if (parsedUser?.role === 'Staff') {
        setActiveTab('students');
      }
      fetchUsers(parsedUser?.role, activeTab, 1, pageSize, '');
      return;
    }
    fetchUsers(undefined, activeTab, 1, pageSize, '');
  }, []);

  const fetchUsers = async (
    role?: string,
    tab: 'students' | 'staff' | 'all' = activeTab,
    targetPage: number = page,
    limit: number = pageSize,
    search: string = searchTerm
  ) => {
    try {
      setLoading(true);
      const isSearch = search.trim().length > 0;
      let response;
      // If current user is Admin request includeDeleted=true so Admin sees deleted records
      const currentRole = role ?? user?.role;
      const includeDeleted = currentRole === 'Admin';

      if (role === 'Staff') {
        response = isSearch
          ? await userApi.searchStudents(search, targetPage, limit, includeDeleted)
          : await userApi.getStudents(targetPage, limit, includeDeleted);
      } else if (tab === 'students') {
        response = isSearch
          ? await userApi.searchStudents(search, targetPage, limit, includeDeleted)
          : await userApi.getStudents(targetPage, limit, includeDeleted);
      } else if (tab === 'staff') {
        response = isSearch
          ? await userApi.searchStaff(search, targetPage, limit, includeDeleted)
          : await userApi.getStaff(targetPage, limit, includeDeleted);
      } else {
        response = isSearch
          ? await userApi.searchUsers(search, targetPage, limit, includeDeleted)
          : await userApi.getUsers(targetPage, limit, includeDeleted);
      }
      let filteredData = response.data.data;
      // Client-side filter by name and code
      if (searchName || searchCode) {
        filteredData = filteredData.filter((item) => {
          const matchName = !searchName || item.name.toLowerCase().includes(searchName.toLowerCase());
          const matchCode = !searchCode || item.code.toLowerCase().includes(searchCode.toLowerCase());
          return matchName && matchCode;
        });
      }
      // Apply role-based visibility: Staff only sees Students
      if (currentRole === 'Staff') {
        filteredData = filteredData.filter((item) => item.role === 'Student');
      }
      // Always hide Admin rows from the table UI
      filteredData = filteredData.filter((item) => item.role !== 'Admin');
      setUsers(filteredData);
      setTotal(response.data.total);
      setPage(response.data.page);
      setPageSize(response.data.limit);
    } catch (error) {
      messageApi.error('Không thể tải danh sách người dùng');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (record?: User) => {
    if (record) {
      setEditingUser(record);
      form.setFieldsValue(record);
    } else {
      setEditingUser(null);
      form.resetFields();
    }
    setSelectedFile(null);
    setUploadFileList([]);
    setIsModalVisible(true);
  };

  const handleSave = async (values: any) => {
    try {
      if (user?.role === 'Staff' && values.role !== 'Student') {
        messageApi.error('Cán bộ chỉ được tạo sinh viên');
        return;
      }
      
      // Build FormData for both create and update to support file upload
      const formData = new FormData();
      formData.append('name', values.name);
      formData.append('email', values.email);
      if (!editingUser) {
        // Only append password for create
        formData.append('password', values.password);
      }
      if (values.phone) {
        formData.append('phone', values.phone);
      }
      formData.append('role', values.role);
      
      // Add file if user selected a new one
      const fallbackFile = uploadFileList[0]?.originFileObj as File | undefined;
      const fileToUpload = selectedFile || fallbackFile;
      if (fileToUpload) {
        formData.append('image', fileToUpload);
      }

      if (editingUser) {
        await userApi.updateUser(editingUser.id, formData);
        messageApi.success('Cập nhật người dùng thành công');
      } else {
        await userApi.createUser(formData);
        messageApi.success('Tạo người dùng thành công');
      }
      form.resetFields();
      setSelectedFile(null);
      setUploadFileList([]);
      setIsModalVisible(false);
      fetchUsers(user?.role, activeTab, page, pageSize, searchTerm);
    } catch (error) {
      // If backend returned a specific message (e.g., email already exists), translate and show it
      const respMessage = (error as any)?.response?.data?.message;
      if (respMessage) {
        let displayMessage = respMessage;
        if (respMessage.includes('Email already exists')) {
          displayMessage = 'Email đã tồn tại';
        }
        messageApi.error(displayMessage);
      } else {
        messageApi.error('Không thể lưu người dùng');
      }
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await userApi.deleteUser(id);
      messageApi.success('Xóa người dùng thành công');
      fetchUsers(user?.role, activeTab, page, pageSize, searchTerm);
    } catch (error) {
      messageApi.error('Không thể xóa người dùng');
    }
  };

  const columns = [
    { title: 'Mã', dataIndex: 'code', key: 'code' },
    { title: 'Tên', dataIndex: 'name', key: 'name' },
    { title: 'Email', dataIndex: 'email', key: 'email' },
    {
      title: 'Vai trò',
      dataIndex: 'role',
      key: 'role',
      render: (role: string) => roleLabels[role] || role,
    },
    { title: 'Số điện thoại', dataIndex: 'phone', key: 'phone' },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: any, record: User) => {
        if (record.isDeleted) {
          if (user?.role === 'Admin') {
            return (
                <Space>
                  <Popconfirm
                    title="Phục hồi người dùng"
                    description="Bạn chắc chắn muốn phục hồi người dùng này?"
                    onConfirm={() => handleRestore(record.id)}
                  >
                    <Button type="default" size="small" icon={<UndoOutlined />}>Phục hồi</Button>
                  </Popconfirm>
                </Space>
            );
          }
          return <span style={{ color: '#999' }}>Đã bị xóa</span>;
        }

        return (
          <Space>
            <Button
              type="primary"
              size="small"
              icon={<EditOutlined />}
              onClick={() => handleOpenModal(record)}
            />
            {user?.role === 'Admin' && (
              <Popconfirm
                title="Xóa người dùng"
                description="Bạn chắc chắn muốn xóa người dùng này?"
                onConfirm={() => handleDelete(record.id)}
              >
                <Button danger size="small" icon={<DeleteOutlined />} />
              </Popconfirm>
            )}
            <Button
              type="default"
              size="small"
              icon={<EyeOutlined />}
              onClick={() => handleView(record)}
            />
          </Space>
        );
      },
    },
  ];

  const handleView = (record: User) => {
    setViewUser(record);
    setIsViewModalVisible(true);
  };

  const handleRestore = async (id: number) => {
    try {
      const res = await userApi.restoreUser(id);
      const restored = res?.data;
      messageApi.success('Phục hồi người dùng thành công');
      // Update local list immediately so actions change to view/edit/delete
      if (restored) {
        setUsers((prev) => prev.map((u) => (u.id === restored.id ? { ...u, ...restored } : u)));
      }
      // Refresh list to keep pagination/totals in sync
      fetchUsers(user?.role, activeTab, page, pageSize, searchTerm);
    } catch (error) {
      messageApi.error('Không thể phục hồi người dùng');
    }
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {contextHolder}
      <HeaderComponent userRole={user?.role} userName={user?.name} />
      <Layout>
        <SidebarComponent userRole={user?.role} />
        <Content style={{ padding: '24px' }}>
          <h2>{user?.role === 'Staff' ? 'Quản lý sinh viên' : 'Quản lý người dùng'}</h2>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ width: '80%' }}>
                <div style={{ marginTop: 8, display: 'flex', gap: 28, alignItems: 'flex-start' }}>
                  <div style={{ minWidth: 320 }}>
                    <Input
                      placeholder="Tìm theo tên"
                      allowClear
                      value={searchName}
                      onChange={(e) => setSearchName(e.target.value)}
                      style={{ width: 320 }}
                    />
                  </div>
                  <div style={{ minWidth: 320 }}>
                    <Input
                      placeholder="Tìm theo mã"
                      allowClear
                      value={searchCode}
                      onChange={(e) => setSearchCode(e.target.value)}
                      style={{ width: 320 }}
                    />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'flex-end' }}>
                    <Button type="primary" onClick={handleSearch}>
                      Tìm kiếm
                    </Button>
                  </div>
                </div>
            </div>

            <div style={{ width: '20%', textAlign: 'right' }}>
              {(user?.role === 'Admin' || user?.role === 'Staff') && (
                <Button
                  type="primary"
                  icon={<PlusOutlined />}
                  onClick={() => handleOpenModal()}
                >
                  {user?.role === 'Staff' ? 'Tạo sinh viên' : 'Tạo người dùng'}
                </Button>
              )}
            </div>
          </div>

          {user?.role === 'Admin' && (
            <Tabs
              activeKey={activeTab}
              onChange={(key) => {
                const nextTab = key as 'students' | 'staff' | 'all';
                setActiveTab(nextTab);
                setPage(1);
                fetchUsers(user?.role, nextTab, 1, pageSize, searchTerm);
              }}
              items={[
                { key: 'all', label: 'Tất cả' },
                { key: 'students', label: 'Sinh viên' },
                { key: 'staff', label: 'Cán bộ' },
              ]}
            />
          )}

          <Table
            columns={columns}
            dataSource={users}
            loading={loading}
            rowKey="id"
            pagination={{
              current: page,
              pageSize,
              total,
              showSizeChanger: true,
              onChange: (nextPage, nextPageSize) => {
                setPage(nextPage);
                setPageSize(nextPageSize);
                fetchUsers(user?.role, activeTab, nextPage, nextPageSize, searchTerm);
              },
            }}
          />

          <Modal
            title={editingUser ? (user?.role === 'Staff' ? 'Sửa sinh viên' : 'Sửa người dùng') : (user?.role === 'Staff' ? 'Tạo sinh viên' : 'Tạo người dùng')}
            open={isModalVisible}
            onOk={() => form.submit()}
            onCancel={handleCancelModal}
          >
            <Form form={form} layout="vertical" onFinish={handleSave}>
              <Form.Item
                name="name"
                label="Tên"
                rules={[{ required: true }]}
              >
                <Input />
              </Form.Item>
              <Form.Item
                name="email"
                label="Email"
                rules={[{ required: true, type: 'email' }]}
              >
                <Input />
              </Form.Item>
              {!editingUser && (
                <Form.Item
                  name="password"
                  label="Mật khẩu"
                  rules={[{ required: true }]}
                >
                  <Input.Password />
                </Form.Item>
              )}
              <Form.Item name="phone" label="Số điện thoại">
                <Input />
              </Form.Item>
              <Form.Item name="role" label="Vai trò" rules={[{ required: true }]}>
                <Select placeholder="Chọn vai trò">
                  {user?.role === 'Admin' && (
                    <Select.Option value="Staff">Cán bộ</Select.Option>
                  )}
                  <Select.Option value="Student">Sinh viên</Select.Option>
                </Select>
              </Form.Item>
              <Form.Item label="Tải ảnh (jpg, png)">
                <Upload
                  beforeUpload={(file) => {
                    setSelectedFile(file);
                    return false;
                  }}
                  maxCount={1}
                  accept=".jpg,.jpeg,.png"
                  fileList={uploadFileList}
                  onChange={(info) => {
                    const file = info.file?.originFileObj as File | undefined;
                    setSelectedFile(file || null);
                    setUploadFileList(info.fileList);
                  }}
                >
                  <Button icon={<UploadOutlined />}>Chọn ảnh</Button>
                </Upload>
              </Form.Item>
            </Form>
          </Modal>

          <Modal
            title="Chi tiết người dùng"
            open={isViewModalVisible}
            footer={[
              <Button key="close" onClick={() => setIsViewModalVisible(false)}>
                Đóng
              </Button>,
            ]}
            onCancel={() => setIsViewModalVisible(false)}
          >
            {viewUser && (
              <div>
                <div style={{ textAlign: 'center', marginBottom: 16 }}>
                  {viewUser.image ? (
                    <Avatar src={`${apiBase}${viewUser.image}`} size={128} />
                  ) : (
                    <Avatar size={128}>{(viewUser.name || '').charAt(0).toUpperCase()}</Avatar>
                  )}
                </div>
                <Descriptions column={1} bordered>
                  <Descriptions.Item label="Mã">{viewUser.code}</Descriptions.Item>
                  <Descriptions.Item label="Tên">{viewUser.name}</Descriptions.Item>
                  <Descriptions.Item label="Email">{viewUser.email}</Descriptions.Item>
                  <Descriptions.Item label="Vai trò">{roleLabels[viewUser.role] || viewUser.role}</Descriptions.Item>
                  <Descriptions.Item label="Số điện thoại">{viewUser.phone}</Descriptions.Item>
                  <Descriptions.Item label="Tạo lúc">{viewUser.createdAt ? dayjs(viewUser.createdAt).format('DD/MM/YYYY HH:mm:ss') : ''}</Descriptions.Item>
                </Descriptions>
              </div>
            )}
          </Modal>
        </Content>
      </Layout>
    </Layout>
  );
};

export default UsersPage;
