import React from 'react';
import { Layout, Menu } from 'antd';
import {
  HomeOutlined,
  UserOutlined,
  FileOutlined,
  BankOutlined,
  ShopOutlined,
  NotificationOutlined,
  HistoryOutlined,
  DeleteOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';

const { Sider } = Layout;

interface SidebarComponentProps {
  userRole?: string;
}

const SidebarComponent: React.FC<SidebarComponentProps> = ({ userRole }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const getMenuItems = () => {
    if (userRole === 'Admin') {
      return [
        {
          key: '/dashboard',
          icon: <HomeOutlined />,
          label: 'Bảng điều khiển',
          onClick: () => navigate('/dashboard'),
        },
        {
          key: 'users',
          icon: <UserOutlined />,
          label: 'Người dùng',
          children: [
            { key: '/users', label: 'Tất cả người dùng', onClick: () => navigate('/users') },
          ],
        },
        {
          key: 'departments',
          icon: <BankOutlined />,
          label: 'Phòng',
          children: [
            { key: '/departments', label: 'Tất cả phòng', onClick: () => navigate('/departments') },
          ],
        },
        {
          key: 'contracts',
          icon: <FileOutlined />,
          label: 'Hợp đồng',
          children: [
            { key: '/contracts', label: 'Tất cả hợp đồng', onClick: () => navigate('/contracts') },
          ],
        },
        {
          key: 'invoices',
          icon: <ShopOutlined />,
          label: 'Hóa đơn',
          children: [
            { key: '/invoices', label: 'Tất cả hóa đơn', onClick: () => navigate('/invoices') },
          ],
        },
        {
          key: 'notifications',
          icon: <NotificationOutlined />,
          label: 'Yêu cầu hỗ trợ',
          onClick: () => navigate('/notifications'),
        },
        {
          key: 'logs',
          icon: <HistoryOutlined />,
          label: 'Nhật ký hoạt động',
          onClick: () => navigate('/logs'),
        },
        // {
        //   key: 'trash',
        //   icon: <DeleteOutlined />,
        //   label: 'Thùng rác',
        //   onClick: () => navigate('/trash'),
        // },
      ];
    } else if (userRole === 'Staff') {
      return [
        {
          key: '/dashboard',
          icon: <HomeOutlined />,
          label: 'Bảng điều khiển',
          onClick: () => navigate('/dashboard'),
        },
        {
          key: 'students',
          icon: <UserOutlined />,
          label: 'Sinh viên',
          children: [
            { key: '/students', label: 'Tất cả sinh viên', onClick: () => navigate('/students') },
          ],
        },
        {
          key: 'departments',
          icon: <BankOutlined />,
          label: 'Phòng',
          children: [
            { key: '/departments', label: 'Xem phòng', onClick: () => navigate('/departments') },
          ],
        },
        {
          key: 'contracts',
          icon: <FileOutlined />,
          label: 'Hợp đồng',
          children: [
            { key: '/contracts', label: 'Tất cả hợp đồng', onClick: () => navigate('/contracts') },
          ],
        },
        {
          key: 'invoices',
          icon: <ShopOutlined />,
          label: 'Hóa đơn',
          children: [
            { key: '/invoices', label: 'Tất cả hóa đơn', onClick: () => navigate('/invoices') },
          ],
        },
        {
          key: 'notifications',
          icon: <NotificationOutlined />,
          label: 'Yêu cầu hỗ trợ',
          onClick: () => navigate('/notifications'),
        },
        {
          key: 'logs',
          icon: <HistoryOutlined />,
          label: 'Nhật ký hoạt động',
          onClick: () => navigate('/logs'),
        },
      ];
    } else {
      return [
        {
          key: '/profile',
          icon: <UserOutlined />,
          label: 'Hồ sơ cá nhân',
          onClick: () => navigate('/profile'),
        },
        {
          key: 'my-contracts',
          icon: <FileOutlined />,
          label: 'Hợp đồng của tôi',
          onClick: () => navigate('/my-contracts'),
        },
        {
          key: 'my-invoices',
          icon: <ShopOutlined />,
          label: 'Hóa đơn của tôi',
          onClick: () => navigate('/my-invoices'),
        },
        {
          key: 'support-requests',
          icon: <NotificationOutlined />,
          label: 'Yêu cầu hỗ trợ',
          children: [
            { key: '/support-requests', label: 'Xem yêu cầu', onClick: () => navigate('/support-requests') },
          ],
        },
      ];
    }
  };

  return (
    <Sider width={200} className="site-layout-background">
      <Menu
        mode="inline"
        defaultSelectedKeys={[location.pathname]}
        style={{ height: '100%', borderRight: 0 }}
        items={getMenuItems()}
      />
    </Sider>
  );
};

export default SidebarComponent;
