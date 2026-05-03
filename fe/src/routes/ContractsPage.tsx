import React, { useEffect, useState } from 'react';
import { Layout, Table, Button, Space, Modal, Form, Input, InputNumber, message, Popconfirm, Select, DatePicker, Alert, Row, Col, Descriptions } from 'antd';
import { EditOutlined, DeleteOutlined, PlusOutlined, EyeOutlined, UndoOutlined } from '@ant-design/icons';
import { contractApi } from '../callApi/contract.api';
import type { Contract } from '../callApi/contract.api';
import { userApi } from '../callApi/auth.api';
import { departmentApi } from '../callApi/department.api';
import HeaderComponent from '../components/HeaderComponent';
import SidebarComponent from '../components/SidebarComponent';
import dayjs from 'dayjs';

const { Content } = Layout;

const moneyFormatter = new Intl.NumberFormat('vi-VN');

const formatMoney = (value?: number | string | null) => {
  if (value === null || value === undefined || value === '') {
    return '';
  }

  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? moneyFormatter.format(numericValue) : String(value);
};

interface ContractSearchFilters {
  roomName?: string;
  studentName?: string;
  studentCode?: string;
  startDate?: string;
  endDate?: string;
}

const ContractsPage: React.FC = () => {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingContract, setEditingContract] = useState<Contract | null>(null);
  const [viewingContract, setViewingContract] = useState<Contract | null>(null);
  const [isViewModalVisible, setIsViewModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [user, setUser] = useState<any>(null);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [selectedDepartment, setSelectedDepartment] = useState<any>(null);
  const [checkingContract, setCheckingContract] = useState(false);
  const [contractStatus, setContractStatus] = useState<any>(null);
  const [searchRoomName, setSearchRoomName] = useState('');
  const [searchStudentName, setSearchStudentName] = useState('');
  const [searchStudentCode, setSearchStudentCode] = useState('');
  const [searchStartDate, setSearchStartDate] = useState<dayjs.Dayjs | null>(null);
  const [searchEndDate, setSearchEndDate] = useState<dayjs.Dayjs | null>(null);
  const [appliedFilters, setAppliedFilters] = useState<ContractSearchFilters>({});
  const [messageApi, contextHolder] = message.useMessage();
  const isAdmin = user?.role === 'Admin' || user?.role === 'admin';
  const canDeleteContract = isAdmin;

  const statusLabels: Record<string, string> = {
    Active: 'Đang hiệu lực',
    Expired: 'Hết hạn',
    Terminated: 'Chấm dứt',
    Cancelled: 'Đã bị hủy',
  };

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
    loadData(1, pageSize);
  }, []);

  const loadData = async (
    page: number = currentPage,
    limit: number = pageSize,
    filters: ContractSearchFilters = appliedFilters,
  ) => {
    try {
      setLoading(true);
      const hasFilters = Object.values(filters).some((value) => Boolean(value));
      const [contractsRes, studentsRes, deptRes] = await Promise.all([
        hasFilters
          ? contractApi.searchContracts(page, limit, filters)
          : contractApi.getAllContractsPaged(page, limit),
        userApi.getStudentList(),
        departmentApi.getDepartmentList(),
      ]);
      setContracts(contractsRes.data?.data || []);
      setCurrentPage(contractsRes.data?.pagination?.currentPage || page);
      setPageSize(contractsRes.data?.pagination?.limit || limit);
      setTotal(contractsRes.data?.pagination?.totalCount || 0);
      setStudents(studentsRes.data || []);
      setDepartments(deptRes.data || []);
    } catch (error) {
      messageApi.error('Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    const nextFilters: ContractSearchFilters = {};

    if (searchRoomName.trim()) {
      nextFilters.roomName = searchRoomName.trim();
    }
    if (searchStudentName.trim()) {
      nextFilters.studentName = searchStudentName.trim();
    }
    if (searchStudentCode.trim()) {
      nextFilters.studentCode = searchStudentCode.trim();
    }
    if (searchStartDate) {
      nextFilters.startDate = searchStartDate.format('YYYY-MM-DD');
    }
    if (searchEndDate) {
      nextFilters.endDate = searchEndDate.format('YYYY-MM-DD');
    }

    setAppliedFilters(nextFilters);
    setCurrentPage(1);
    loadData(1, pageSize, nextFilters);
  };

  const handleClearSearch = () => {
    setSearchRoomName('');
    setSearchStudentName('');
    setSearchStudentCode('');
    setSearchStartDate(null);
    setSearchEndDate(null);
    setAppliedFilters({});
    setCurrentPage(1);
    loadData(1, pageSize, {});
  };

  const handleCheckUserContract = async (userId: number) => {
    try {
      setCheckingContract(true);
      const response = await contractApi.checkUserContract(userId);
      setContractStatus(response.data);
      if (response.data.hasActiveContract) {
        messageApi.error('Người này đang có hợp đồng thuê nhà rồi');
        form.setFieldValue('userId', undefined);
        setSelectedStudent(null);
      }
    } catch (error) {
      messageApi.error('Không thể kiểm tra trạng thái hợp đồng');
    } finally {
      setCheckingContract(false);
    }
  };

  const handleStudentChange = (userId: number) => {
    const student = students.find(s => s.id === userId);
    setSelectedStudent(student);
    if (userId) {
      handleCheckUserContract(userId);
    }
  };

  const handleDepartmentChange = (deptId: number) => {
    const dept = departments.find(d => d.id === deptId);
    setSelectedDepartment(dept);
    if (dept && selectedStudent) {
      const contractName = `Hợp đồng Phòng ${dept.name}`;
      form.setFieldValue('name', contractName);
    }
  };

  const handleOpenModal = (record?: Contract) => {
    if (record) {
      setEditingContract(record);
      form.setFieldsValue({
        ...record,
        startDate: record.startDate ? dayjs(record.startDate) : undefined,
        timeExpire: record.timeExpire ? dayjs(record.timeExpire) : undefined,
      });
    } else {
      setEditingContract(null);
      setSelectedStudent(null);
      setSelectedDepartment(null);
      setContractStatus(null);
      form.resetFields();
    }
    setIsModalVisible(true);
  };

  const handleSave = async (values: any) => {
    try {
      if (
        values.startDate
        && values.timeExpire
        && !dayjs(values.timeExpire).isAfter(dayjs(values.startDate), 'day')
      ) {
        messageApi.error('Ngày kết thúc phải lớn hơn ngày bắt đầu');
        return;
      }

      // For create: check contract status again before saving
      if (!editingContract) {
        const checkResponse = await contractApi.checkUserContract(values.userId);
        if (checkResponse.data.hasActiveContract) {
          messageApi.error('Không thể tạo hợp đồng, người dùng đang có hợp đồng active');
          return;
        }
      }

      if (editingContract) {
        const updatePayload: any = {};
        const nextTimeExpire = values.timeExpire ? dayjs(values.timeExpire).format('YYYY-MM-DD') : undefined;
        const currentTimeExpire = editingContract.timeExpire
          ? dayjs(editingContract.timeExpire).format('YYYY-MM-DD')
          : undefined;

        if (values.name !== undefined && values.name !== editingContract.name) {
          updatePayload.name = values.name;
        }
        if (values.priceWater !== undefined && Number(values.priceWater) !== Number(editingContract.priceWater)) {
          updatePayload.priceWater = Number(values.priceWater);
        }
        if (values.priceElectric !== undefined && Number(values.priceElectric) !== Number(editingContract.priceElectric)) {
          updatePayload.priceElectric = Number(values.priceElectric);
        }
        if (values.priceOtherServices !== undefined && Number(values.priceOtherServices) !== Number(editingContract.priceOtherServices)) {
          updatePayload.priceOtherServices = Number(values.priceOtherServices);
        }
        if (values.status !== undefined && values.status !== editingContract.status) {
          updatePayload.status = values.status;
        }
        if (values.departmentId !== undefined && Number(values.departmentId) !== Number(editingContract.departmentId)) {
          updatePayload.departmentId = Number(values.departmentId);
        }
        if (nextTimeExpire && nextTimeExpire !== currentTimeExpire) {
          updatePayload.timeExpire = nextTimeExpire;
        }

        if (Object.keys(updatePayload).length === 0) {
          messageApi.info('Không có thay đổi để cập nhật');
          return;
        }

        await contractApi.updateContract(editingContract.id, updatePayload);
        messageApi.success('Cập nhật hợp đồng thành công');
      } else {
        const payload = {
          ...values,
          startDate: values.startDate ? dayjs(values.startDate).format('YYYY-MM-DD') : null,
          timeExpire: values.timeExpire ? dayjs(values.timeExpire).format('YYYY-MM-DD') : null,
        };
        await contractApi.createContract(payload);
        messageApi.success('Tạo hợp đồng thành công');
      }
      setIsModalVisible(false);
      loadData(currentPage, pageSize);
    } catch (error) {
      const errorResponse = (error as any)?.response;
      const respData = errorResponse?.data;
      const respMessage = respData?.message;

      if (errorResponse?.status === 409 && respMessage) {
        if (editingContract) {
          messageApi.error(respMessage);
        } else {
          messageApi.error(`Không thể tạo hợp đồng: ${respMessage}`);
        }
        return;
      }

      if (respMessage) {
        messageApi.error(respMessage);
      } else {
        messageApi.error('Không thể lưu hợp đồng');
      }
    }
  };

  const handleDelete = async (id: number) => {
    if (!canDeleteContract) {
      messageApi.error('Bạn không có quyền xóa hợp đồng');
      return;
    }

    try {
      await contractApi.deleteContract(id);
      messageApi.success('Xóa mềm hợp đồng thành công');
      loadData(currentPage, pageSize);
    } catch (error) {
      messageApi.error('Không thể xóa hợp đồng');
    }
  };

  const handleView = async (id: number) => {
    try {
      const response = await contractApi.getContractById(id);
      setViewingContract(response.data);
      setIsViewModalVisible(true);
    } catch (error) {
      messageApi.error('Không thể tải chi tiết hợp đồng');
    }
  };

  const handleRestore = async (id: number) => {
    if (!isAdmin) {
      messageApi.error('Bạn không có quyền phục hồi hợp đồng');
      return;
    }

    try {
      await contractApi.restoreContract(id);
      messageApi.success('Phục hồi hợp đồng thành công');
      loadData(currentPage, pageSize);
    } catch (error) {
      const errorResponse = (error as any)?.response;
      const respMessage = errorResponse?.data?.message;

      if (errorResponse?.status === 409 && respMessage) {
        messageApi.error(respMessage);
        return;
      }

      messageApi.error(respMessage || 'Không thể phục hồi hợp đồng');
    }
  };

  const columns = [
    { title: 'Tên', dataIndex: 'name', key: 'name' },
    {
      title: 'Người dùng',
      dataIndex: 'userId',
      key: 'userId',
      render: (userId: number, record: Contract) => {
        if (record.user) {
          return `${record.user.name} - ${record.user.code}`;
        }
        const student = students.find(s => s.id === userId);
        return student ? `${student.name} - ${student.code}` : userId;
      },
    },
    {
      title: 'Phòng',
      dataIndex: 'departmentId',
      key: 'departmentId',
      render: (departmentId: number, record: Contract) => {
        if (record.department) {
          return record.department.name;
        }
        const department = departments.find(d => d.id === departmentId);
        return department ? department.name : departmentId;
      },
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => statusLabels[status] || status,
    },
    {
      title: 'Ngày bắt đầu',
      dataIndex: 'startDate',
      key: 'startDate',
      render: (date: string) => (date ? dayjs(date).format('DD/MM/YYYY') : ''),
    },
    {
      title: 'Ngày kết thúc',
      dataIndex: 'timeExpire',
      key: 'timeExpire',
      render: (date: string) => (date ? dayjs(date).format('DD/MM/YYYY') : ''),
    },
    { title: 'Giá nước(m3)', dataIndex: 'priceWater', key: 'priceWater', render: (value: number) => formatMoney(value) },
    { title: 'Giá điện(kWh)', dataIndex: 'priceElectric', key: 'priceElectric', render: (value: number) => formatMoney(value) },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: any, record: Contract) => {
        if (record.isDeleted) {
          if (isAdmin) {
            return (
              <Space>
                <Popconfirm
                  title="Phục hồi hợp đồng"
                  description="Bạn chắc chắn muốn phục hồi hợp đồng này?"
                  onConfirm={() => handleRestore(record.id)}
                >
                  <Button type="default" size="small" icon={<UndoOutlined />}>
                    Phục hồi
                  </Button>
                </Popconfirm>
              </Space>
            );
          }
          return <span style={{ color: '#999' }}>Đã bị xóa</span>;
        }

        return (
          <Space>
            <Button
              size="small"
              icon={<EyeOutlined />}
              onClick={() => handleView(record.id)}
            />
            <Button
              type="primary"
              size="small"
              icon={<EditOutlined />}
              onClick={() => handleOpenModal(record)}
            />
            {canDeleteContract && (
              <Popconfirm
                title="Xóa hợp đồng"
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
          <h2>Quản lý hợp đồng</h2>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => handleOpenModal()}
            >
              Tạo hợp đồng
            </Button>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <Input
                placeholder="Tên phòng"
                value={searchRoomName}
                onChange={(e) => setSearchRoomName(e.target.value)}
                style={{ width: 160 }}
              />
              <Input
                placeholder="Tên người thuê"
                value={searchStudentName}
                onChange={(e) => setSearchStudentName(e.target.value)}
                style={{ width: 180 }}
              />
              <Input
                placeholder="Mã người thuê"
                value={searchStudentCode}
                onChange={(e) => setSearchStudentCode(e.target.value)}
                style={{ width: 150 }}
              />
              <DatePicker
                placeholder="Ngày thuê từ"
                format="DD/MM/YYYY"
                value={searchStartDate}
                onChange={(date) => setSearchStartDate(date)}
              />
              <DatePicker
                placeholder="Ngày thuê đến"
                format="DD/MM/YYYY"
                value={searchEndDate}
                onChange={(date) => setSearchEndDate(date)}
              />
              <Button type="primary" onClick={handleSearch}>Tìm kiếm</Button>
              <Button onClick={handleClearSearch}>Bỏ tìm</Button>
            </div>
          </div>

          <Table
            columns={columns}
            dataSource={contracts}
            loading={loading}
            rowKey="id"
            pagination={{
              pageSize,
              current: currentPage,
              total,
              onChange: (page, size) => {
                const nextSize = size || pageSize;
                if (nextSize !== pageSize) {
                  loadData(1, nextSize, appliedFilters);
                  return;
                }
                loadData(page, nextSize, appliedFilters);
              },
              onShowSizeChange: (_current, size) => {
                loadData(1, size, appliedFilters);
              },
              pageSizeOptions: ['8', '10', '20', '50'],
              showSizeChanger: true,
            }}
          />

          <Modal
            title="Chi tiết hợp đồng"
            open={isViewModalVisible}
            onCancel={() => setIsViewModalVisible(false)}
            footer={[
              <Button key="close" onClick={() => setIsViewModalVisible(false)}>
                Đóng
              </Button>,
            ]}
          >
            {viewingContract && (
              <Descriptions column={1} bordered>
                <Descriptions.Item label="Tên hợp đồng">{viewingContract.name}</Descriptions.Item>
                <Descriptions.Item label="Người dùng">
                  {viewingContract.user
                    ? `${viewingContract.user.name} - ${viewingContract.user.code}`
                    : viewingContract.userId}
                </Descriptions.Item>
                <Descriptions.Item label="Phòng">
                  {viewingContract.department
                    ? viewingContract.department.name
                    : viewingContract.departmentId}
                </Descriptions.Item>
                <Descriptions.Item label="Trạng thái">
                  {statusLabels[viewingContract.status] || viewingContract.status}
                </Descriptions.Item>
                <Descriptions.Item label="Ngày bắt đầu">
                  {viewingContract.startDate ? dayjs(viewingContract.startDate).format('DD/MM/YYYY') : ''}
                </Descriptions.Item>
                <Descriptions.Item label="Ngày kết thúc">
                  {viewingContract.timeExpire ? dayjs(viewingContract.timeExpire).format('DD/MM/YYYY') : ''}
                </Descriptions.Item>
                <Descriptions.Item label="Giá nước">{`${formatMoney(viewingContract.priceWater)} đồng/m3`}</Descriptions.Item>
                <Descriptions.Item label="Giá điện">{`${formatMoney(viewingContract.priceElectric)} đồng/kWh`}</Descriptions.Item>
                <Descriptions.Item label="Giá dịch vụ khác">{`${formatMoney(viewingContract.priceOtherServices)} đồng`}</Descriptions.Item>
                <Descriptions.Item label="Tiền cọc">{`${formatMoney(viewingContract.deposit)} đồng`}</Descriptions.Item>
              </Descriptions>
            )}
          </Modal>

          <Modal
            title={editingContract ? 'Sửa hợp đồng' : 'Tạo hợp đồng'}
            open={isModalVisible}
            onOk={() => form.submit()}
            onCancel={() => setIsModalVisible(false)}
            width={700}
          >
            {!editingContract && contractStatus?.hasActiveContract && (
              <Alert
                message="Người này đang có hợp đồng thuê nhà rồi"
                type="error"
                style={{ marginBottom: 16 }}
              />
            )}
            <Form form={form} layout="vertical" onFinish={handleSave}>
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    name="userId"
                    label="Sinh viên"
                    rules={[{ required: true, message: 'Vui lòng chọn sinh viên' }]}
                  >
                    <Select
                      placeholder="Chọn sinh viên"
                      onChange={handleStudentChange}
                      loading={checkingContract}
                      disabled={editingContract !== null}
                    >
                      {students.map(s => (
                        <Select.Option key={s.id} value={s.id}>
                          {s.code} - {s.name}
                        </Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="departmentId"
                    label="Phòng"
                    rules={[{ required: true, message: 'Vui lòng chọn phòng' }]}
                  >
                    <Select
                      placeholder="Chọn phòng"
                      onChange={handleDepartmentChange}
                    >
                      {departments.map(d => (
                        <Select.Option key={d.id} value={d.id}>
                          {d.name}
                        </Select.Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item
                name="name"
                label="Tên hợp đồng"
                rules={[{ required: true, message: 'Vui lòng nhập tên hợp đồng' }]}
              >
                <Input placeholder="Hợp đồng Phòng 202" />
              </Form.Item>

              <Row gutter={16}>
                <Col span={8}>
                  <Form.Item
                    name="priceWater"
                    label="Giá nước (VNĐ/m³)"
                    rules={[{ required: true, message: 'Vui lòng nhập giá nước' }]}
                  >
                    <InputNumber min={0} placeholder="5000" style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item
                    name="priceElectric"
                    label="Giá điện (VNĐ/kWh)"
                    rules={[{ required: true, message: 'Vui lòng nhập giá điện' }]}
                  >
                    <InputNumber min={0} placeholder="3000" style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col span={8}>
                  <Form.Item
                    name="priceOtherServices"
                    label="Giá dịch vụ khác (VNĐ)"
                    rules={[{ required: true, message: 'Vui lòng nhập giá dịch vụ' }]}
                  >
                    <InputNumber min={0} placeholder="500" style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    name="startDate"
                    label="Ngày bắt đầu"
                    rules={[{ required: true, message: 'Vui lòng chọn ngày bắt đầu' }]}
                  >
                    <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="timeExpire"
                    label="Ngày kết thúc"
                    dependencies={['startDate']}
                    rules={[
                      { required: true, message: 'Vui lòng chọn ngày kết thúc' },
                      ({ getFieldValue }) => ({
                        validator(_, value) {
                          const startDate = getFieldValue('startDate');
                          if (!value || !startDate || dayjs(value).isAfter(dayjs(startDate), 'day')) {
                            return Promise.resolve();
                          }
                          return Promise.reject(new Error('Ngày kết thúc phải lớn hơn ngày bắt đầu'));
                        },
                      }),
                    ]}
                  >
                    <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
                  </Form.Item>
                </Col>
              </Row>

              <Form.Item
                name="deposit"
                label="Tiền cọc (VNĐ)"
                rules={[{ required: true, message: 'Vui lòng nhập Tiền cọc' }]}
              >
                <InputNumber min={0} placeholder="5000000" style={{ width: '100%' }} />
              </Form.Item>

              {editingContract && (
                <Form.Item
                  name="status"
                  label="Trạng thái"
                  rules={[{ required: true, message: 'Vui lòng chọn trạng thái' }]}
                >
                  <Select>
                    <Select.Option value="Active">Đang hiệu lực</Select.Option>
                    <Select.Option value="Expired">Hết hạn</Select.Option>
                    <Select.Option value="Terminated">Chấm dứt</Select.Option>
                  </Select>
                </Form.Item>
              )}
            </Form>
          </Modal>
        </Content>
      </Layout>
    </Layout>
  );
};

export default ContractsPage;
