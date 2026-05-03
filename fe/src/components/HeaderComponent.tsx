import React from 'react';
import { Layout, Dropdown, Space, Button } from 'antd';
import { UserOutlined, LogoutOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { JWT_TOKEN_KEY } from '../configs/constants';
import '../assets/layout.css';

const { Header } = Layout;

interface HeaderComponentProps {
  userRole?: string;
  userName?: string;
}

const HeaderComponent: React.FC<HeaderComponentProps> = ({ userRole, userName }) => {
  const navigate = useNavigate();

  const roleLabels: Record<string, string> = {
    Admin: 'Quản trị',
    Staff: 'Cán bộ',
    Student: 'Sinh viên',
  };
  const displayRole = userRole ? roleLabels[userRole] || userRole : '';

  const handleLogout = () => {
    localStorage.removeItem(JWT_TOKEN_KEY);
    navigate('/login');
  };

  const menuItems = [
    {
      key: 'profile',
      label: (
        <span>
          <UserOutlined /> Hồ sơ
        </span>
      ),
      onClick: () => navigate('/profile'),
    },
    {
      key: 'change-password',
      label: 'Đổi mật khẩu',
      onClick: () => navigate('/change-password'),
    },
    {
      type: 'divider' as const,
    },
    {
      key: 'logout',
      label: (
        <span>
          <LogoutOutlined /> Đăng xuất
        </span>
      ),
      danger: true,
      onClick: handleLogout,
    },
  ];

  return (
    <Header className="header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 24px' }}>
      <h2 style={{ color: 'white', margin: 0 }}>Hệ thống quản lý ký túc xá</h2>
      <Space>
        <span style={{ color: 'white' }}>{userName} {displayRole ? `(${displayRole})` : ''}</span>
        <Dropdown menu={{ items: menuItems }} trigger={['click']}>
          <Button type="text" icon={<UserOutlined />} style={{ color: 'white' }} />
        </Dropdown>
      </Space>
    </Header>
  );
};

export default HeaderComponent;
