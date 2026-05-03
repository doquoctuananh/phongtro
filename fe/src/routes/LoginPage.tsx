import React, { useState } from 'react';
import { Form, Input, Button, Card, message, Spin } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../callApi/auth.api';
import { JWT_TOKEN_KEY } from '../configs/constants';
import '../assets/login.css';

const LoginPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const [form] = Form.useForm();

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      const response = await authApi.login(values.email, values.password);
      const { token, user } = response.data;

      // Save token and user info
      localStorage.setItem(JWT_TOKEN_KEY, token);
      localStorage.setItem('user', JSON.stringify(user));

      message.success('Đăng nhập thành công!');

      // Redirect based on role
      if (user.role === 'Admin') {
        navigate('/admin/dashboard');
      } else if (user.role === 'Staff') {
        navigate('/staff/dashboard');
      } else {
        navigate('/profile');
      }
    } catch (error: any) {
      message.error(error.response?.data?.message || 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <Card style={{ width: 400 }} className="login-card">
        <h1 style={{ textAlign: 'center', marginBottom: 30 }}>
          Kí túc xá Đại Học Nha Trang
        </h1>
        <Form
          form={form}
          name="login"
          layout="vertical"
          onFinish={onFinish}
          autoComplete="off"
        >
          <Form.Item
            name="email"
            label="Email"
            rules={[
              { required: true, message: 'Vui lòng nhập email!' },
              { type: 'email', message: 'Email không hợp lệ!' },
            ]}
          >
            <Input
              prefix={<UserOutlined />}
              placeholder="Nhập email"
              disabled={loading}
            />
          </Form.Item>

          <Form.Item
            name="password"
            label="Mật khẩu"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu!' },
            ]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="Nhập mật khẩu"
              disabled={loading}
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              block
              loading={loading}
            >
              Đăng nhập
            </Button>
          </Form.Item>
        </Form>

        <div style={{ marginTop: 20, textAlign: 'center', fontSize: 12 }}>
          <p>Tài khoản demo:</p>
          <p>Admin: admin@dormitory.com / admin123</p>
        </div>
      </Card>
    </div>
  );
};

export default LoginPage;
