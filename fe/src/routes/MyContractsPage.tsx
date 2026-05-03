import React, { useEffect, useState } from 'react';
import {
  Layout,
  Empty,
  message,
  Tag,
  Card,
  Descriptions,
  Button,
  Modal,
  Form,
  InputNumber,
  Select,
  Spin,
  Typography,
} from 'antd';
import dayjs from 'dayjs';
import { contractApi } from '../callApi/contract.api';
import type { Contract } from '../callApi/contract.api';
import { departmentApi } from '../callApi/department.api';
import { invoiceApi } from '../callApi/invoice.api';
import HeaderComponent from '../components/HeaderComponent';
import SidebarComponent from '../components/SidebarComponent';

const { Content } = Layout;
const { Title } = Typography;

const numberFormatter = new Intl.NumberFormat('vi-VN');

const formatNumber = (value?: number | string | null) => {
  if (value === null || value === undefined || value === '') {
    return '';
  }

  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numberFormatter.format(numericValue) : String(value);
};

const MyContractsPage: React.FC = () => {
  const [messageApi, contextHolder] = message.useMessage();
  const [contract, setContract] = useState<Contract | null>(null);
  const [monthlyRent, setMonthlyRent] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [isInvoiceModalVisible, setIsInvoiceModalVisible] = useState(false);
  const [savingInvoice, setSavingInvoice] = useState(false);
  const [user] = useState<{ role?: string; name?: string } | null>(() => {
    const userData = localStorage.getItem('user');
    return userData ? JSON.parse(userData) : null;
  });
  const [invoiceForm] = Form.useForm();

  const fetchMyContracts = async () => {
    try {
      setLoading(true);
      const response = await contractApi.getMyContracts();
      const myContract = Array.isArray(response.data) ? response.data[0] : response.data;
      setContract(myContract || null);
      if (myContract?.department?.price !== undefined && myContract?.department?.price !== null) {
        setMonthlyRent(Number(myContract.department.price));
      } else if (myContract?.departmentId) {
        try {
          const departmentRes = await departmentApi.getDepartmentById(myContract.departmentId);
          const roomPrice = Number(departmentRes.data?.price);
          setMonthlyRent(Number.isFinite(roomPrice) ? roomPrice : null);
        } catch {
          setMonthlyRent(null);
        }
      } else {
        setMonthlyRent(null);
      }
    } catch (error: unknown) {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 403) {
        messageApi.error('Chỉ tài khoản sinh viên mới xem được hợp đồng cá nhân');
      } else {
        messageApi.error('Không thể tải hợp đồng');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchMyContracts();
  }, []);

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      'Active': 'green',
      'Expired': 'red',
      'Terminated': 'orange',
    };
    return colors[status] || 'default';
  };

  const getStatusLabel = (status: string) => {
    const labels: { [key: string]: string } = {
      Active: 'Đang hiệu lực',
      Expired: 'Hết hạn',
      Terminated: 'Chấm dứt',
    };
    return labels[status] || status;
  };

  const handleOpenInvoiceModal = () => {
    const now = dayjs();
    invoiceForm.setFieldsValue({
      month: now.month() + 1,
      year: now.year(),
    });
    setIsInvoiceModalVisible(true);
  };

  const handleCreateInvoice = async (values: {
    electricMeter: number;
    waterMeter: number;
    month: number;
    year: number;
  }) => {
    if (!contract) {
      messageApi.error('Không tìm thấy hợp đồng để tạo hóa đơn');
      return;
    }

    try {
      setSavingInvoice(true);
      await invoiceApi.createInvoiceForStudent({
        contractId: contract.id,
        electricMeter: Number(values.electricMeter),
        waterMeter: Number(values.waterMeter),
        month: Number(values.month),
        year: Number(values.year),
      });
      messageApi.success('Tạo hóa đơn thành công');
      setIsInvoiceModalVisible(false);
      invoiceForm.resetFields();
    } catch (error: unknown) {
      const status = (error as { response?: { status?: number } })?.response?.status;
      const respMessage = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      if (status === 409) {
        messageApi.error(respMessage || 'Tiền hóa đơn đã nhập rồi');
        return;
      }
      messageApi.error(respMessage || 'Không thể tạo hóa đơn');
    } finally {
      setSavingInvoice(false);
    }
  };

  if (!contract && !loading) {
    return (
      <Layout style={{ minHeight: '100vh' }}>
        <HeaderComponent userRole={user?.role} userName={user?.name} />
        <Layout>
          <SidebarComponent userRole={user?.role} />
          <Content style={{ padding: '24px' }}>
            <h2>Hợp đồng của tôi</h2>
            <Empty description="Không có hợp đồng" />
          </Content>
        </Layout>
      </Layout>
    );
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {contextHolder}
      <HeaderComponent userRole={user?.role} userName={user?.name} />
      <Layout>
        <SidebarComponent userRole={user?.role} />
        <Content style={{ padding: '24px' }}>
          <Title level={2} style={{ marginTop: 0 }}>Hợp đồng của tôi</Title>

          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '48px 0' }}>
              <Spin size="large" />
            </div>
          ) : contract ? (
            <Card
              extra={
                <Button type="primary" onClick={handleOpenInvoiceModal}>
                  Nhập điện nước theo tháng
                </Button>
              }
            >
              <Descriptions column={1} bordered>
                <Descriptions.Item label="Mã hợp đồng">{contract.id}</Descriptions.Item>
                <Descriptions.Item label="Tên hợp đồng">{contract.name}</Descriptions.Item>
                <Descriptions.Item label="Phòng">{contract.department?.name || contract.departmentId}</Descriptions.Item>
                <Descriptions.Item label="Giá thuê 1 tháng">
                  {monthlyRent !== null ? `${formatNumber(monthlyRent)} đồng/tháng` : 'Chưa có dữ liệu'}
                </Descriptions.Item>
                <Descriptions.Item label="Ngày bắt đầu">
                  {contract.startDate ? dayjs(contract.startDate).format('DD/MM/YYYY') : ''}
                </Descriptions.Item>
                <Descriptions.Item label="Ngày hết hạn">
                  {contract.timeExpire ? dayjs(contract.timeExpire).format('DD/MM/YYYY') : ''}
                </Descriptions.Item>
                <Descriptions.Item label="Trạng thái">
                  <Tag color={getStatusColor(contract.status)}>{getStatusLabel(contract.status)}</Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Tiền cọc">{formatNumber(contract.deposit)}</Descriptions.Item>
                <Descriptions.Item label="Giá nước(m3)">{formatNumber(contract.priceWater)}</Descriptions.Item>
                <Descriptions.Item label="Giá điện(kWh)">{formatNumber(contract.priceElectric)}</Descriptions.Item>
              </Descriptions>
            </Card>
          ) : null}

          <Modal
            title="Nhập điện nước theo tháng"
            open={isInvoiceModalVisible}
            onCancel={() => setIsInvoiceModalVisible(false)}
            onOk={() => invoiceForm.submit()}
            okText="Lưu"
            confirmLoading={savingInvoice}
          >
            <Form form={invoiceForm} layout="vertical" onFinish={handleCreateInvoice}>
              <Form.Item
                label="Tiền điện công tơ(kWH)"
                name="electricMeter"
                rules={[{ required: true, message: 'Vui lòng nhập số kWh điện' }]}
              >
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item
                label="Số mét khối nước(m3)"
                name="waterMeter"
                rules={[{ required: true, message: 'Vui lòng nhập số mét khối nước' }]}
              >
                <InputNumber min={0} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item
                label="Tháng"
                name="month"
                rules={[{ required: true, message: 'Vui lòng chọn tháng' }]}
              >
                <Select
                  options={Array.from({ length: 12 }, (_, index) => ({
                    value: index + 1,
                    label: `Tháng ${index + 1}`,
                  }))}
                />
              </Form.Item>
              <Form.Item
                label="Năm"
                name="year"
                rules={[{ required: true, message: 'Vui lòng nhập năm' }]}
              >
                <InputNumber min={2000} max={2100} style={{ width: '100%' }} />
              </Form.Item>
            </Form>
          </Modal>
        </Content>
      </Layout>
    </Layout>
  );
};

export default MyContractsPage;
