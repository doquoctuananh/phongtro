import React, { useEffect, useState } from 'react';
import { Layout, Table, message, Statistic, Row, Col, Card, Modal, Button } from 'antd';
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
  if (!Number.isFinite(numericValue)) {
    return String(value);
  }

  return `${moneyFormatter.format(numericValue)} đ`;
};

const normalizeStatus = (status?: string | number | boolean | null) =>
  String(status ?? '').trim().toLowerCase();

const isPaidStatus = (status?: string | number | boolean | null) => {
  const normalized = normalizeStatus(status);
  return normalized === 'paid'
    || normalized === 'đã trả'
    || normalized === 'da tra'
    || normalized === 'true'
    || normalized === '1';
};

const formatInvoiceStatus = (status?: string | number | boolean | null) => {
  if (isPaidStatus(status)) {
    return 'Đã trả';
  }
  const normalized = normalizeStatus(status);
  if (
    normalized === 'unpaid'
    || normalized === 'unpiad'
    || normalized === 'chưa trả'
    || normalized === 'chua tra'
    || normalized === 'false'
    || normalized === '0'
  ) {
    return 'Chưa trả';
  }
  return 'Chưa trả';
};

const MyInvoicesPage: React.FC = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(false);
  const [user] = useState<{ role?: string; name?: string } | null>(() => {
    const userData = localStorage.getItem('user');
    return userData ? JSON.parse(userData) : null;
  });
  const [totalAmount, setTotalAmount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [contractNameById, setContractNameById] = useState<Record<number, string>>({});
  const [qrVisible, setQrVisible] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const fetchMyContracts = async () => {
    try {
      const response = await contractApi.getMyContracts();
      const contractItems = Array.isArray(response.data) ? response.data : [response.data];
      const nextMap = contractItems.reduce<Record<number, string>>((acc, item: Contract) => {
        if (item?.id && item?.name) {
          acc[item.id] = item.name;
        }
        return acc;
      }, {});
      setContractNameById(nextMap);
    } catch {
      setContractNameById({});
    }
  };

  const fetchMyInvoices = async (page: number) => {
    try {
      setLoading(true);
      const response = await invoiceApi.getAllInvoices(page);
      const invoiceItems = response.data.data || [];
      const pagination = response.data.pagination;

      setInvoices(invoiceItems);
      setCurrentPage(pagination?.currentPage || page);
      setTotalCount(pagination?.totalCount || 0);
      setTotalPages(pagination?.totalPages || 1);

      // Total payable should include only invoices not marked as paid on the current page.
      const total = invoiceItems.reduce((sum, inv) => {
        if (isPaidStatus(inv.status)) {
          return sum;
        }
        return sum + Number(inv.total || 0);
      }, 0);
      setTotalAmount(total);
    } catch {
      message.error('Không thể tải hóa đơn');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchMyContracts();
    fetchMyInvoices(1);
  }, []);

  const columns = [
    {
      title: 'Hợp đồng',
      dataIndex: 'contractId',
      key: 'contractId',
      render: (contractId: number) => contractNameById[contractId] || 'Không có tên hợp đồng',
    },
    { title: 'Tháng', dataIndex: 'month', key: 'month' },
    { title: 'Năm', dataIndex: 'year', key: 'year' },
    {
      title: 'Tiền nước',
      dataIndex: 'totalWater',
      key: 'totalWater',
      render: (_value: number, record: Invoice) => formatMoney(record.totalWater ?? record.moneyWater ?? 0),
    },
    {
      title: 'Tiền điện',
      dataIndex: 'totalElectric',
      key: 'totalElectric',
      render: (_value: number, record: Invoice) => formatMoney(record.totalElectric ?? record.moneyElectric ?? 0),
    },
    {
      title: 'Tổng',
      dataIndex: 'total',
      key: 'total',
      render: (value: number) => formatMoney(value),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (value: string | undefined) => formatInvoiceStatus(value),
    },
    {
      title: 'Thanh toán',
      key: 'payment',
      render: (_: any, record: Invoice) => {
        if (!isPaidStatus(record.status)) {
          return (
            <Button
              type="primary"
              onClick={() => {
                setSelectedInvoice(record);
                setQrVisible(true);
              }}
            >
              Thanh toán
            </Button>
          );
        }
        return null;
      },
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <HeaderComponent userRole={user?.role} userName={user?.name} />
      <Layout>
        <SidebarComponent userRole={user?.role} />
        <Content style={{ padding: '24px' }}>
          <h2>Hóa đơn của tôi</h2>
          
          <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
            <Col xs={24} md={24}>
              <Card>
                <Statistic
                  title="Tổng cần thanh toán (chưa trả, trang hiện tại)"
                  value={totalAmount}
                  formatter={(value) => formatMoney(Number(value))}
                />
              </Card>
            </Col>
            {/* <Col xs={24} md={12}>
              <Card>
                <Statistic title="Số trang" value={totalPages} />
              </Card>
            </Col> */}
          </Row>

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
                fetchMyInvoices(page);
              },
              showTotal: (total) => `Tổng ${total} hóa đơn • Trang hiện tại: ${currentPage}/${totalPages}`,
            }}
          />

          <Modal
            open={qrVisible}
            onCancel={() => {
              setQrVisible(false);
              setSelectedInvoice(null);
            }}
            footer={null}
            centered
            title="Thanh toán bằng QR"
          >
            <div style={{ textAlign: 'center' }}>
              <img src="/images/qr.png" alt="QR" style={{ maxWidth: '100%', height: 'auto' }} />
              {selectedInvoice && (
                <div style={{ marginTop: 12 }}>
                  <div>Hóa đơn: {selectedInvoice.id}</div>
                  <div>Số tiền: {formatMoney(selectedInvoice.total)}</div>
                </div>
              )}
            </div>
          </Modal>
        </Content>
      </Layout>
    </Layout>
  );
};

export default MyInvoicesPage;
