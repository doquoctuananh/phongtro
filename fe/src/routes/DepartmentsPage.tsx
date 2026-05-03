import React, { useEffect, useState } from 'react';
import { Layout, Table, Button, Space, Modal, Form, Input, InputNumber, message, Popconfirm, Upload, Avatar, Descriptions } from 'antd';
import { EditOutlined, DeleteOutlined, PlusOutlined, UploadOutlined, EyeOutlined, UndoOutlined } from '@ant-design/icons';
import { API_URL } from '../configs/constants';
import { departmentApi } from '../callApi/department.api';
import type { Department } from '../callApi/department.api';
import HeaderComponent from '../components/HeaderComponent';
import SidebarComponent from '../components/SidebarComponent';

const { Content } = Layout;

const DepartmentsPage: React.FC = () => {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [total, setTotal] = useState(0);
  const [searchName, setSearchName] = useState('');
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [form] = Form.useForm();
  const [user, setUser] = useState<any>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadFileList, setUploadFileList] = useState<any[]>([]);
  const [viewDept, setViewDept] = useState<Department | null>(null);
  const [isViewModalVisible, setIsViewModalVisible] = useState(false);
  const [originalCapacity, setOriginalCapacity] = useState<number | undefined>(undefined);
  const [originalPrice, setOriginalPrice] = useState<number | undefined>(undefined);
  const [messageApi, contextHolder] = message.useMessage();

  const formatWithDots = (value: number | string | undefined) => {
    if (value === null || value === undefined || value === '') return '';
    const num = typeof value === 'string' ? Number(value) : value;
    if (Number.isNaN(num)) return '';
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  };

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
    fetchDepartments(1);
  }, []);

  const fetchDepartments = async (page: number = 1, size: number = pageSize, nameOverride?: string) => {
    try {
      setLoading(true);
      const nameToUse = nameOverride !== undefined ? nameOverride : searchName;
      const response = nameToUse && nameToUse.trim() !== ''
        ? await departmentApi.searchDepartments(nameToUse.trim(), page, size)
        : await departmentApi.getAllDepartments(page, size);
      const respData = response.data;
      if (respData && Array.isArray(respData.data)) {
        setDepartments(respData.data);
        setTotal(respData.total);
        setCurrentPage(page);
      } else {
        setDepartments([]);
        setTotal(0);
      }
    } catch (error) {
      messageApi.error('Không thể tải danh sách phòng');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setCurrentPage(1);
    fetchDepartments(1, pageSize);
  };

  const handleClearSearch = () => {
    setSearchName('');
    setCurrentPage(1);
    fetchDepartments(1, pageSize, '');
  };

  const handleOpenModal = async (record?: Department) => {
    // show modal first so Form is mounted, then populate values
    setIsModalVisible(true);
    if (record) {
      try {
        // Fetch full details to ensure we have up-to-date numeric fields
        const res = await departmentApi.getDepartmentById(record.id);
        const full = res?.data ?? record;
        setEditingDept(full);
        // Normalize numeric fields for InputNumber (remove formatted dots if any)
        const capacityVal = full.capacity !== undefined && full.capacity !== null ? Number(full.capacity) : undefined;
        let priceVal: number | undefined = undefined;
        if (full.price !== undefined && full.price !== null) {
          const raw = String(full.price).replace(/\./g, '');
          priceVal = raw === '' ? undefined : Number(raw);
        }
        form.setFieldsValue({ ...full, capacity: capacityVal, price: priceVal });
        setOriginalCapacity(capacityVal);
        setOriginalPrice(priceVal);
        // If there's an existing image, show it in upload list (optional preview)
        if (full.image) {
          setUploadFileList([
            {
              uid: '-1',
              name: full.image.split('/').pop() || 'image',
              status: 'done',
              url: `${API_URL.replace(/\/api\/?$/i, '')}${full.image}`,
            },
          ]);
        } else {
          setUploadFileList([]);
        }
      } catch (error) {
        // fallback to using record if detail fetch fails
        setEditingDept(record);
        const capacityVal = record.capacity !== undefined && record.capacity !== null ? Number(record.capacity) : undefined;
        let priceVal: number | undefined = undefined;
        if (record.price !== undefined && record.price !== null) {
          const raw = String(record.price).replace(/\./g, '');
          priceVal = raw === '' ? undefined : Number(raw);
        }
        form.setFieldsValue({ ...record, capacity: capacityVal, price: priceVal });
        setOriginalCapacity(capacityVal);
        setOriginalPrice(priceVal);
        setUploadFileList([]);
      }
    } else {
      setEditingDept(null);
      form.resetFields();
      setUploadFileList([]);
      setOriginalCapacity(undefined);
      setOriginalPrice(undefined);
    }
    setSelectedFile(null);
  };

  const handleSave = async (values: any) => {
    try {
      // Build FormData to support optional image upload
      const formData = new FormData();
      formData.append('name', values.name);
      // capacity represents diện tích phòng
      if (!editingDept) {
        if (values.capacity !== undefined && values.capacity !== '') formData.append('capacity', String(values.capacity));
      } else {
        // only append if user changed the value
        if (values.capacity !== undefined && values.capacity !== '' && Number(values.capacity) !== originalCapacity) {
          formData.append('capacity', String(values.capacity));
        }
      }
      // Ensure price is sent as a raw number (remove formatting dots)
      const getPriceNumber = (val: any) => {
        if (val === undefined || val === '') return undefined;
        const rawPrice = String(val).replace(/\./g, '');
        const priceNum = rawPrice === '' ? undefined : Number(rawPrice);
        return priceNum;
      };
      const priceNum = getPriceNumber(values.price);
      if (!editingDept) {
        if (priceNum !== undefined && !Number.isNaN(priceNum)) formData.append('price', String(priceNum));
      } else {
        if (priceNum !== undefined && !Number.isNaN(priceNum) && priceNum !== originalPrice) {
          formData.append('price', String(priceNum));
        }
      }
      if (values.description) formData.append('description', values.description);
      const fallbackFile = uploadFileList[0]?.originFileObj as File | undefined;
      const fileToUpload = selectedFile || fallbackFile;
      if (fileToUpload) {
        formData.append('image', fileToUpload);
      }

      if (editingDept) {
        await departmentApi.updateDepartment(editingDept.id, formData);
        messageApi.success('Cập nhật phòng thành công');
      } else {
        await departmentApi.createDepartment(formData);
        messageApi.success('Tạo phòng thành công');
      }
      setIsModalVisible(false);
      fetchDepartments(currentPage, pageSize, searchName);
    } catch (error) {
      // If backend returned a specific message (e.g., duplicate name), translate and show it
      const respMessage = (error as any)?.response?.data?.message;
      if (respMessage) {
        let displayMessage = respMessage;
        if (respMessage.includes('Department with this name already exists')) {
          displayMessage = 'Phòng với tên này đã được tạo rồi';
        }
        messageApi.error(displayMessage);
      } else {
        messageApi.error('Không thể lưu phòng');
      }
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await departmentApi.deleteDepartment(id);
      messageApi.success('Xóa phòng thành công');
      fetchDepartments(currentPage, pageSize, searchName);
    } catch (error) {
      messageApi.error('Không thể xóa phòng');
    }
  };

  const handleView = async (id: number) => {
    try {
      const res = await departmentApi.getDepartmentById(id);
      const data = res?.data;
      setViewDept(data);
      setIsViewModalVisible(true);
    } catch (error) {
      messageApi.error('Không thể tải chi tiết phòng');
    }
  };

  const handleRestore = async (id: number) => {
    try {
      const res = await departmentApi.restoreDepartment(id);
      const restored = res?.data;
      messageApi.success('Phục hồi phòng thành công');
      if (restored) {
        setDepartments((prev) => prev.map((d) => (d.id === restored.id ? { ...d, ...restored } : d)));
      }
      fetchDepartments(currentPage, pageSize, searchName);
    } catch (error) {
      messageApi.error('Không thể phục hồi phòng');
    }
  };

  // Table columns: do not show description in table; view modal will fetch details including description
  const columns = [
    { title: 'Tên phòng', dataIndex: 'name', key: 'name' },
    {
      title: 'Diện tích',
      dataIndex: 'capacity',
      key: 'capacity',
      render: (val: number) => (val !== undefined && val !== null ? `${val} m2` : ''),
    },
    {
      title: 'Giá',
      dataIndex: 'price',
      key: 'price',
      render: (val: number) => (val !== undefined && val !== null ? `${formatWithDots(val)} đồng` : ''),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: any, record: Department) => {
        if (record.isDeleted) {
          if (user?.role === 'Admin') {
            return (
              <Space>
                <Popconfirm
                  title="Phục hồi phòng"
                  description="Bạn chắc chắn muốn phục hồi phòng này?"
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
            <Button type="default" size="small" icon={<EyeOutlined />} onClick={() => handleView(record.id)} />
            <Button type="primary" size="small" icon={<EditOutlined />} onClick={() => handleOpenModal(record)} />
            {user?.role === 'Admin' && (
              <Popconfirm
                title="Xóa phòng"
                description="Bạn chắc chắn chứ?"
                onConfirm={() => handleDelete(record.id)}
              >
                <Button danger size="small" icon={<DeleteOutlined />} />
              </Popconfirm>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {contextHolder}
      <HeaderComponent userRole={user?.role} userName={user?.name} />
      <Layout>
        <SidebarComponent userRole={user?.role} />
        <Content style={{ padding: '24px' }}>
          <h2>Quản lý phòng</h2>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => handleOpenModal()}
              >
                Tạo phòng
              </Button>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <Input
                placeholder="Tìm theo tên phòng"
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
                style={{ width: 240 }}
              />
              <Button type="primary" onClick={handleSearch}>Tìm</Button>
              <Button onClick={handleClearSearch}>Bỏ tìm</Button>
            </div>
          </div>

          <Table
            columns={columns}
            dataSource={departments}
            loading={loading}
            rowKey="id"
            pagination={{
              pageSize: pageSize,
              current: currentPage,
              total: total,
              onChange: (page) => fetchDepartments(page, pageSize),
              onShowSizeChange: (current, size) => {
                setPageSize(size);
                fetchDepartments(1, size);
              },
              pageSizeOptions: ['8', '10', '20', '50'],
              showSizeChanger: true,
            }}
          />

          <Modal
            title="Chi tiết phòng"
            open={isViewModalVisible}
            footer={[
              <Button key="close" onClick={() => setIsViewModalVisible(false)}>
                Đóng
              </Button>,
            ]}
            onCancel={() => setIsViewModalVisible(false)}
          >
            {viewDept && (
              <div>
                <div style={{ textAlign: 'center', marginBottom: 16 }}>
                  {viewDept.image ? (
                    <Avatar src={`${API_URL.replace(/\/api\/?$/i, '')}${viewDept.image}`} size={128} />
                  ) : (
                    <Avatar size={128}>{(viewDept.name || '').charAt(0).toUpperCase()}</Avatar>
                  )}
                </div>
                <Descriptions column={1} bordered>
                  <Descriptions.Item label="Mã">{viewDept.id}</Descriptions.Item>
                  <Descriptions.Item label="Tên">{viewDept.name}</Descriptions.Item>
                  <Descriptions.Item label="Diện tích">{viewDept.capacity !== undefined ? `${viewDept.capacity} m2` : ''}</Descriptions.Item>
                  <Descriptions.Item label="Giá">{viewDept.price !== undefined ? `${formatWithDots(viewDept.price)} đồng` : ''}</Descriptions.Item>
                  <Descriptions.Item label="Mô tả">{viewDept.description}</Descriptions.Item>
                </Descriptions>
              </div>
            )}
          </Modal>

          <Modal
            title={editingDept ? 'Sửa phòng' : 'Tạo phòng'}
            open={isModalVisible}
            onOk={() => form.submit()}
            onCancel={() => setIsModalVisible(false)}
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
                name="capacity"
                label="Diện tích phòng"
                rules={[{ required: !editingDept }]}
              >
                <div style={{ display: 'flex', gap: 8 }}>
                  <InputNumber style={{ width: '100%' }} min={0} />
                  <div style={{ alignSelf: 'center', whiteSpace: 'nowrap' }}>m2</div>
                </div>
              </Form.Item>
              <Form.Item
                name="price"
                label="Giá"
                rules={[{ required: !editingDept }]}
              >
                <div style={{ display: 'flex', gap: 8 }}>
                  <InputNumber
                    style={{ width: '100%' }}
                    min={0}
                    formatter={(value) => {
                      if (value === undefined || value === null) return '';
                      const str = String(value).replace(/\./g, '');
                      return str.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
                    }}
                    parser={(value) => (value ? value.replace(/\./g, '') : '')}
                  />
                  <div style={{ alignSelf: 'center', whiteSpace: 'nowrap' }}>đồng</div>
                </div>
              </Form.Item>
              <Form.Item name="description" label="Mô tả">
                <Input.TextArea />
              </Form.Item>
              <Form.Item label="Ảnh phòng (tùy chọn)">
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
        </Content>
      </Layout>
    </Layout>
  );
};

export default DepartmentsPage;
