# Dormitory Management System - Hệ thống Quản lý Phòng Trọ

## 📋 Mô tả dự án

Hệ thống quản lý phòng trọ toàn diện với ba roles khác nhau:
- **Admin**: Quản trị viên - Quyền cao nhất
- **Staff**: Cán bộ quản lý - Quyền vận hành
- **Student**: Sinh viên - Quyền người dùng

## 🏗️ Kiến trúc dự án

```
project/
├── be/                          # Backend (.NET 10)
│   ├── model/                   # Database Models
│   ├── controller/              # API Controllers
│   ├── config/                  # Database Configuration
│   ├── services/                # Business Logic & Authentication
│   ├── Program.cs               # Main Configuration
│   ├── appsettings.json         # Settings
│   └── be.csproj                # Project File
├── fe/                          # Frontend (React + TypeScript)
│   ├── src/
│   │   ├── callApi/             # API Services
│   │   ├── components/          # Reusable Components
│   │   ├── routes/              # Page Components
│   │   ├── configs/             # Configuration
│   │   ├── assets/              # Styles & Images
│   │   ├── App.tsx              # Main App
│   │   └── main.tsx             # Entry Point
│   ├── package.json
│   └── .env files               # Environment Variables
```

## 🚀 Cách chạy dự án

### Backend (.NET)

#### 1. Thiết lập Database (SQL Server)

```sql
-- Tạo database
CREATE DATABASE DormitoryManagement;
```

#### 2. Cấu hình Connection String

Sửa `appsettings.json`:
```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=YOUR_SERVER;Database=DormitoryManagement;Trusted_Connection=True;Encrypt=false"
  }
}
```

#### 3. Chạy migrations (nếu dùng EF Core)

```bash
cd be
dotnet ef database update
# hoặc
dotnet ef database create
```

#### 4. Chạy Backend

```bash
cd be
dotnet run
```

Backend sẽ chạy trên: `https://localhost:5001` hoặc `http://localhost:5000`

### Frontend (React)

#### 1. Cài đặt Dependencies

```bash
cd fe
npm install
```

#### 2. Cấu hình Environment

File `.env`:
```
VITE_API_URL=http://localhost:5000/api
VITE_JWT_TOKEN_KEY=dormitory_token
```

#### 3. Chạy Development Server

```bash
npm run dev
```

Frontend sẽ chạy trên: `http://localhost:5173`

#### 4. Build for Production

```bash
npm run build
```

## 🔐 Thông tin Đăng nhập

### Admin Account
- **Email**: admin@dormitory.com
- **Password**: admin123
- **Role**: Admin

### Tạo tài khoản khác
- Đăng nhập với Admin
- Vào **Users** → **Create User**
- Chọn Role (Admin, Staff, hoặc Student)

## 📊 Tính năng theo Role

### Admin (Quản trị viên)

**Quản lý Hệ thống:**
- ✅ Quản lý Users (Thêm, Sửa, Xóa mềm, Xem, Khôi phục)
- ✅ Quản lý Departments/Phòng
- ✅ Quản lý Contracts (Hợp đồng)
- ✅ Quản lý Invoices (Hóa đơn)
- ✅ Quản lý Support Requests (Yêu cầu hỗ trợ)

**Chức năng Đặc biệt:**
- ✅ Xem Activity Logs (Lịch sử hoạt động)
- ✅ Quản lý Trash (Thùng rác - Khôi phục hoặc xóa vĩnh viễn)
- ✅ Quản lý tất cả hóa đơn điện nước
- ✅ Đổi mật khẩu cho user khác

### Staff (Cán bộ quản lý)

**Thao tác (Thêm, Sửa, Xem):**
- ✅ Quản lý Students (Sinh viên)
- ✅ Quản lý Departments
- ✅ Quản lý Contracts
- ✅ Quản lý Invoices
- ✅ Xử lý Support Requests

**Tài khoản:**
- ✅ Xem thông tin cá nhân
- ✅ Đổi mật khẩu riêng
- ✅ Reset mật khẩu cho Sinh viên
- ✅ Xem Activity Logs

### Student (Sinh viên)

**Tương tác Hệ thống:**
- ✅ Gửi Support Requests (Yêu cầu hỗ trợ/Báo hỏng)
- ✅ Xem thông tin cá nhân
- ✅ Xem hợp đồng của mình
- ✅ Xem hóa đơn của mình
- ✅ Đổi mật khẩu cá nhân

## 📱 API Endpoints

### Authentication
```
POST /api/auth/login
- Body: { email: string, password: string }
- Response: { token: string, user: User }
```

### Users
```
GET    /api/user                    # Get all users (Admin)
GET    /api/user/{id}               # Get user by ID
POST   /api/user                    # Create user (Admin)
PUT    /api/user/{id}               # Update user (Admin/Staff)
DELETE /api/user/{id}               # Delete user (Admin)
POST   /api/user/change-password    # Change own password
```

### Departments
```
GET    /api/department              # Get all departments
GET    /api/department/{id}         # Get department by ID
POST   /api/department              # Create (Admin/Staff)
PUT    /api/department/{id}         # Update (Admin/Staff)
DELETE /api/department/{id}         # Delete (Admin)
```

### Contracts
```
GET    /api/contract                # Get contracts (filtered by role)
GET    /api/contract/{id}           # Get contract by ID
POST   /api/contract                # Create (Admin/Staff)
PUT    /api/contract/{id}           # Update (Admin/Staff)
DELETE /api/contract/{id}           # Delete (Admin)
```

### Invoices
```
GET    /api/invoice                 # Get invoices
GET    /api/invoice/{id}            # Get invoice by ID
POST   /api/invoice                 # Create (Admin/Staff)
PUT    /api/invoice/{id}            # Update (Admin/Staff)
DELETE /api/invoice/{id}            # Delete (Admin)
```

### Notifications/Support Requests
```
GET    /api/notification            # Get notifications
GET    /api/notification/{id}       # Get notification by ID
POST   /api/notification            # Create (Student/Staff)
PUT    /api/notification/{id}       # Update (Admin/Staff)
DELETE /api/notification/{id}       # Delete (Admin)
```

## 🔑 Biến Môi trường

### Backend (.env/appsettings.json)
```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=.;Database=DormitoryManagement;Trusted_Connection=True;Encrypt=false"
  },
  "JwtSettings": {
    "SecretKey": "your_super_secret_key_minimum_32_characters_long!!!",
    "ExpirationMinutes": 60,
    "Issuer": "DormitoryAPI",
    "Audience": "DormitoryClient"
  }
}
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:5000/api
VITE_JWT_TOKEN_KEY=dormitory_token
```

## 🛠️ Công nghệ sử dụng

### Backend
- **.NET 10** - Framework
- **Entity Framework Core** - ORM
- **SQL Server** - Database
- **JWT** - Authentication
- **ASP.NET Core** - Web API

### Frontend
- **React 19** - UI Framework
- **TypeScript** - Type Safety
- **Vite** - Build Tool
- **Ant Design** - UI Components
- **Axios** - HTTP Client
- **React Router** - Navigation

## 📝 Hướng dẫn Sử dụng

### Đăng nhập
1. Truy cập `http://localhost:5173/login`
2. Nhập email và password
3. Chọn "Login"

### Quản lý Users (Admin)
1. Vào menu **Users**
2. Xem danh sách tất cả users
3. Click **Create User** để thêm mới
4. Click icon **Edit** để sửa
5. Click **Delete** và xác nhận để xóa (soft delete)

### Quản lý Departments (Admin/Staff)
1. Vào menu **Departments**
2. Thêm/Sửa/Xóa phòng
3. Xem thông tin chi tiết phòng

### Quản lý Contracts (Admin/Staff)
1. Vào menu **Contracts**
2. Tạo hợp đồng cho sinh viên
3. Chỉ định phòng và giá tiền
4. Cập nhật trạng thái hợp đồng

### Quản lý Invoices (Admin/Staff)
1. Vào menu **Invoices**
2. Tạo hóa đơn hàng tháng
3. Nhập chi phí điện/nước
4. Sửa/xoá hóa đơn

### Support Requests (Sinh viên)
1. Vào **Support Requests** → **Create Request**
2. Nhập tiêu đề và mô tả vấn đề
3. Staff/Admin xem và cập nhật trạng thái

### Activity Logs (Admin/Staff)
1. Vào **Activity Logs**
2. Xem lịch sử hoạt động của hệ thống
3. Theo dõi ai thực hiện hành động nào

### Trash (Admin)
1. Vào **Trash**
2. Xem các item đã bị xóa mềm
3. Khôi phục hoặc xóa vĩnh viễn

## 🐛 Troubleshooting

### Backend Connection Error
```
❌ Problem: Cannot connect to SQL Server
✅ Solution: 
  1. Kiểm tra SQL Server đang chạy
  2. Kiểm tra connection string trong appsettings.json
  3. Chạy: dotnet ef database create
```

### Frontend API Error
```
❌ Problem: 404 Not Found from API
✅ Solution:
  1. Kiểm tra backend đang chạy
  2. Kiểm tra .env có đúng API URL
  3. Kiểm tra CORS settings
```

### Authentication Error
```
❌ Problem: Token expired or invalid
✅ Solution:
  1. Đăng xuất (Logout)
  2. Đăng nhập lại (Login)
  3. Token sẽ tự động lưu vào localStorage
```

## 📚 Tài liệu Thêm

- [Entity Framework Core Docs](https://learn.microsoft.com/en-us/ef/core/)
- [Ant Design Documentation](https://ant.design/components/overview/)
- [React Documentation](https://react.dev/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)

## 🤝 Support

Để báo cáo lỗi hoặc yêu cầu tính năng, vui lòng tạo một issue.

## 📄 License

MIT License
