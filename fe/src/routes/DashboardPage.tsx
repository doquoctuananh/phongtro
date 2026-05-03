import React, { useEffect, useState } from 'react';
import { Layout, Card, Row, Col, Spin, message } from 'antd';
import { dashboardApi } from '../callApi/dashboard.api';
import type { User } from '../callApi/types';
import HeaderComponent from '../components/HeaderComponent';
import SidebarComponent from '../components/SidebarComponent';

const { Content } = Layout;

const DashboardPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalStaff: 0,
    totalStudents: 0,
    totalDepartments: 0,
    totalContracts: 0,
    totalInvoices: 0,
    totalAmount: 0,
  });
  const [user] = useState<User | null>(() => {
    const userData = localStorage.getItem('user');
    if (!userData) return null;
    try {
      return JSON.parse(userData) as User;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const [usersRes, deptRes, contractsRes, invoicesRes] = await Promise.all([
          dashboardApi.getUsers(),
          dashboardApi.getDepartments(),
          dashboardApi.getContracts(),
          dashboardApi.getInvoices(),
        ]);

        const usersData = usersRes?.data || {};
        const deptData = deptRes?.data || {};
        const contractsData = contractsRes?.data || {};
        const invoicesData = invoicesRes?.data || {};

        setStats({
          totalUsers: typeof usersData.totalUsers === 'number' ? usersData.totalUsers : 0,
          totalStaff: typeof usersData.totalStaff === 'number' ? usersData.totalStaff : 0,
          totalStudents: typeof usersData.totalStudents === 'number' ? usersData.totalStudents : 0,
          totalDepartments: typeof deptData.totalDepartments === 'number' ? deptData.totalDepartments : 0,
          totalContracts: typeof contractsData.totalContracts === 'number' ? contractsData.totalContracts : 0,
          totalInvoices: typeof invoicesData.totalInvoices === 'number' ? invoicesData.totalInvoices : 0,
          totalAmount: typeof invoicesData.totalAmount === 'number' ? invoicesData.totalAmount : 0,
        });
      } catch {
        message.error('Không thể tải thống kê');
      } finally {
        setLoading(false);
      }
    };

    void fetchStats();
  }, []);

  if (loading) {
    return <Spin />;
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <HeaderComponent userRole={user?.role} userName={user?.name} />
      <Layout>
        <SidebarComponent userRole={user?.role} />
        <Content style={{ padding: '24px' }}>
          <h2>Bảng điều khiển</h2>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12} md={8} lg={8}>
              <Card title="Tổng người dùng">
                <h1>{stats.totalUsers}</h1>
              </Card>
            </Col>
            <Col xs={24} sm={12} md={8} lg={8}>
              <Card title="Tổng cán bộ">
                <h1>{stats.totalStaff}</h1>
              </Card>
            </Col>
            <Col xs={24} sm={12} md={8} lg={8}>
              <Card title="Tổng sinh viên">
                <h1>{stats.totalStudents}</h1>
              </Card>
            </Col>

            <Col xs={24} sm={12} md={8} lg={8}>
              <Card title="Tổng phòng">
                <h1>{stats.totalDepartments}</h1>
              </Card>
            </Col>
            <Col xs={24} sm={12} md={8} lg={8}>
              <Card title="Tổng hợp đồng">
                <h1>{stats.totalContracts}</h1>
              </Card>
            </Col>
            <Col xs={24} sm={12} md={8} lg={8}>
              <Card title="Tổng hoá đơn">
                <h1>{stats.totalInvoices}</h1>
                <div>Tiền: {stats.totalAmount?.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' })}</div>
              </Card>
            </Col>
          </Row>
        </Content>
      </Layout>
    </Layout>
  );
};

export default DashboardPage;
