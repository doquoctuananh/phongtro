import React, { useEffect, useState } from 'react';
import { Alert, Avatar, Button, Card, Descriptions, Layout, Spin, Typography, Upload, message } from 'antd';
import type { UploadProps } from 'antd';
import HeaderComponent from '../components/HeaderComponent';
import SidebarComponent from '../components/SidebarComponent';
import { userApi } from '../callApi/auth.api';
import type { User } from '../callApi/types';
import { API_URL } from '../configs/constants';

const { Content } = Layout;

const formatDateTime = (value?: string) => (value ? new Date(value).toLocaleString('vi-VN') : '');
const apiBase = API_URL.replace(/\/api\/?$/i, '');

const getImageSrc = (image?: string | null) => {
  if (!image) {
    return '';
  }

  if (/^https?:\/\//i.test(image)) {
    return image;
  }

  return `${apiBase}${image}`;
};

const StudentProfilePage: React.FC = () => {
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [messageApi, contextHolder] = message.useMessage();

  const storedUser = JSON.parse(localStorage.getItem('user') || 'null');

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);
        const response = await userApi.getMe();
        setProfile(response.data);
      } catch (error: unknown) {
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status === 403) {
          messageApi.error('Chỉ tài khoản sinh viên mới xem được hồ sơ cá nhân');
        } else {
          messageApi.error('Không thể tải hồ sơ cá nhân');
        }
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [messageApi]);

  const user = profile || storedUser;

  const handleAvatarUpload: UploadProps['beforeUpload'] = async (file) => {
    if (!profile) {
      messageApi.error('Chưa tải được thông tin sinh viên');
      return Upload.LIST_IGNORE;
    }

    const isImage = file.type.startsWith('image/');
    if (!isImage) {
      messageApi.error('Vui lòng chọn file ảnh hợp lệ');
      return Upload.LIST_IGNORE;
    }

    try {
      setUploadingAvatar(true);
      const response = await userApi.updateMeImage(file);
      setProfile((current) =>
        current
          ? {
              ...current,
              image: response.data.image,
            }
          : current,
      );
      messageApi.success('Cập nhật ảnh đại diện thành công');
    } catch (error: unknown) {
      const respMessage = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      messageApi.error(respMessage || 'Không thể cập nhật ảnh đại diện');
    } finally {
      setUploadingAvatar(false);
    }

    return Upload.LIST_IGNORE;
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {contextHolder}
      <HeaderComponent userRole={user?.role} userName={user?.name} />
      <Layout>
        <SidebarComponent userRole={user?.role} />
        <Content style={{ padding: 24 }}>
          <Typography.Title level={2} style={{ marginTop: 0 }}>Hồ sơ cá nhân</Typography.Title>
          <Card>
            {loading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '48px 0' }}>
                <Spin size="large" />
              </div>
            ) : profile ? (
              <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                  <Avatar size={96} src={getImageSrc(profile.image)}>
                    {(profile.name || '').charAt(0).toUpperCase()}
                  </Avatar>
                  <Upload
                    accept="image/*"
                    showUploadList={false}
                    beforeUpload={handleAvatarUpload}
                    disabled={uploadingAvatar}
                  >
                    <Button loading={uploadingAvatar}>Cập nhật ảnh đại diện</Button>
                  </Upload>
                </div>
                <Descriptions column={1} bordered style={{ flex: 1, minWidth: 320 }}>
                  <Descriptions.Item label="Họ và tên">{profile.name}</Descriptions.Item>
                  <Descriptions.Item label="Mã sinh viên">{profile.code}</Descriptions.Item>
                  <Descriptions.Item label="Email">{profile.email}</Descriptions.Item>
                  <Descriptions.Item label="Số điện thoại">{profile.phone || ''}</Descriptions.Item>
                  <Descriptions.Item label="Ngày tạo">{formatDateTime(profile.createdAt)}</Descriptions.Item>
                </Descriptions>
              </div>
            ) : (
              <Alert
                type="info"
                showIcon
                message="Chưa tải được hồ sơ cá nhân"
                description="Nếu bạn đăng nhập bằng tài khoản sinh viên, hệ thống sẽ gọi API /api/User/me để lấy thông tin của bạn."
              />
            )}
          </Card>
        </Content>
      </Layout>
    </Layout>
  );
};

export default StudentProfilePage;