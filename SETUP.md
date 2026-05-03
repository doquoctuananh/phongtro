# 🚀 Quick Start Guide - Hướng dẫn Cài đặt Nhanh

## 📝 Các bước cài đặt và chạy dự án

### 1️⃣ Backend Setup (.NET)

#### Bước 1: Cài đặt SDK
- Tải .NET 10 SDK từ [dotnet.microsoft.com](https://dotnet.microsoft.com/)
- Cài đặt SQL Server hoặc sử dụng SQL Server Express

#### Bước 2: Cấu hình Database
1. Mở **SQL Server Management Studio**
2. Chạy file `DatabaseSetup.sql` để tạo database

Hoặc chạy lệnh từ PowerShell:
```powershell
sqlcmd -S . -i "C:\path\to\DatabaseSetup.sql"
```

#### Bước 3: Cấu hình Connection String
Mở file `be\appsettings.json`:
```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=YOUR_SERVER;Database=DormitoryManagement;Trusted_Connection=True;Encrypt=false"
  }
}
```

#### Bước 4: Chạy Backend
```bash
cd be
dotnet restore
dotnet run
```

✅ Backend sẽ chạy trên: `https://localhost:5001` hoặc `http://localhost:5000`

### 2️⃣ Frontend Setup (React)

#### Bước 1: Cài đặt Node.js
- Tải Node.js từ [nodejs.org](https://nodejs.org/) (version 18+)

#### Bước 2: Cài đặt Dependencies
```bash
cd fe
npm install
```

#### Bước 3: Cấu hình Environment
File `.env` đã được cấu hình sẵn:
```
VITE_API_URL=http://localhost:5000/api
VITE_JWT_TOKEN_KEY=dormitory_token
```

#### Bước 4: Chạy Frontend
```bash
npm run dev
```

✅ Frontend sẽ chạy trên: `http://localhost:5173`

### 3️⃣ Đăng nhập và Kiểm tra

#### Tài khoản Default:
- **Email**: admin@dormitory.com
- **Password**: admin123

#### Truy cập:
- Mở browser: `http://localhost:5173/login`
- Nhập thông tin đăng nhập
- Bạn sẽ được redirect đến dashboard

## 📊 Tính năng chính

### Admin Dashboard
- Quản lý tất cả Users (Thêm/Sửa/Xóa)
- Quản lý Departments (Phòng)
- Quản lý Contracts (Hợp đồng)
- Quản lý Invoices (Hóa đơn)
- Xem Activity Logs
- Quản lý Trash (Thùng rác)

### Staff Dashboard
- Quản lý Students
- Quản lý Departments
- Quản lý Contracts
- Quản lý Invoices
- Xử lý Support Requests

### Student Dashboard
- Xem thông tin cá nhân
- Xem hợp đồng của mình
- Xem hóa đơn của mình
- Gửi Support Requests
- Đổi mật khẩu

## 🔧 Cấu trúc Thư mục

```
project/
├── be/
│   ├── model/              # Database Models
│   ├── controller/         # API Endpoints
│   ├── services/           # Business Logic
│   ├── config/             # Database Configuration
│   ├── Program.cs          # Main Configuration
│   └── appsettings.json    # Settings
├── fe/
│   ├── src/
│   │   ├── components/     # Reusable Components
│   │   ├── routes/         # Page Components
│   │   ├── callApi/        # API Service Layer
│   │   ├── configs/        # Configuration
│   │   └── App.tsx         # Main App
│   ├── .env                # Environment Variables
│   └── package.json
├── DatabaseSetup.sql       # SQL Script
└── README.md               # Documentation
```

## 🛠️ Troubleshooting

### ❌ Backend Error: Cannot connect to SQL Server
```
✅ Kiểm tra:
1. SQL Server đang chạy không?
   - Windows: Services → SQL Server (SQLEXPRESS)
2. Connection String có đúng không?
3. Database đã được tạo chưa?
   - Chạy lại DatabaseSetup.sql
```

### ❌ Frontend Error: CORS Error
```
✅ Kiểm tra:
1. Backend có đang chạy trên http://localhost:5000?
2. .env file có đúng API URL?
3. Backend Program.cs có AddCors policy?
```

### ❌ Frontend Error: Cannot load page
```
✅ Kiểm tra:
1. npm install đã chạy xong chưa?
2. Port 5173 có bị sử dụng không?
3. Xoá node_modules và npm install lại
```

## 📱 API Endpoints

### Authentication
```
POST /api/auth/login
```

### Users Management
```
GET    /api/user              # Get all (Admin)
POST   /api/user              # Create (Admin)
PUT    /api/user/{id}         # Update (Admin/Staff)
DELETE /api/user/{id}         # Delete (Admin)
```

### Departments
```
GET    /api/department         # Get all
POST   /api/department         # Create (Admin/Staff)
PUT    /api/department/{id}    # Update (Admin/Staff)
DELETE /api/department/{id}    # Delete (Admin)
```

### Contracts
```
GET    /api/contract           # Get all (filtered by role)
POST   /api/contract           # Create (Admin/Staff)
PUT    /api/contract/{id}      # Update (Admin/Staff)
DELETE /api/contract/{id}      # Delete (Admin)
```

### Invoices
```
GET    /api/invoice            # Get all
POST   /api/invoice            # Create (Admin/Staff)
PUT    /api/invoice/{id}       # Update (Admin/Staff)
DELETE /api/invoice/{id}       # Delete (Admin)
```

### Support Requests
```
GET    /api/notification       # Get all
POST   /api/notification       # Create (Student/Staff)
PUT    /api/notification/{id}  # Update (Admin/Staff)
DELETE /api/notification/{id}  # Delete (Admin)
```

## 💡 Thêm tài khoản mới

### Tạo Staff Account
1. Đăng nhập với Admin
2. Vào **Users** → **Create User**
3. Nhập thông tin:
   - Name: Cán bộ 1
   - Email: staff@dormitory.com
   - Password: staff123
   - Role: Staff
4. Click Create

### Tạo Student Account
1. Làm tương tự như trên
2. Chọn Role: **Student**

## 🎨 Customization

### Thay đổi màu sắc
- Sửa file CSS trong `fe/src/assets/`
- Hoặc thay đổi theme Ant Design

### Thay đổi Connection String
- Backend: `be/appsettings.json`
- Frontend: `fe/.env`

### Thêm tính năng mới
1. Backend: Tạo Model → Controller → Service
2. Frontend: Tạo API Service → Component/Page → Route

## 📚 Tài liệu Thêm

- [Ant Design Components](https://ant.design/components/overview/)
- [Entity Framework Core](https://learn.microsoft.com/en-us/ef/core/)
- [React Hooks](https://react.dev/reference/react)
- [TypeScript](https://www.typescriptlang.org/docs/)

## 🤝 Support

Nếu gặp vấn đề, vui lòng:
1. Kiểm tra README.md
2. Xem lại Connection Strings
3. Đảm bảo tất cả services đang chạy
4. Xoá cache browser (Ctrl+Shift+Delete)

---

**Chúc bạn thành công! 🎉**
