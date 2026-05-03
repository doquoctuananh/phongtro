-- Database Setup Script for Dormitory Management System

-- Create Database
CREATE DATABASE DormitoryManagement;
GO

USE DormitoryManagement;
GO

-- Table: Users
CREATE TABLE Users (
    Id INT PRIMARY KEY IDENTITY(1,1),
    Name NVARCHAR(50) NOT NULL,
    Password NVARCHAR(50) NOT NULL,
    Email NVARCHAR(50) NOT NULL,
    Role NVARCHAR(20) NOT NULL DEFAULT 'Student',
    Phone NVARCHAR(50),
    Code NVARCHAR(50),
    CreatedAt DATETIME NOT NULL DEFAULT GETDATE(),
    UpdatedAt DATETIME NOT NULL DEFAULT GETDATE(),
    IsDeleted BIT NOT NULL DEFAULT 0
);

-- Table: Departments
CREATE TABLE Departments (
    Id INT PRIMARY KEY IDENTITY(1,1),
    Name NVARCHAR(50) NOT NULL,
    Capacity FLOAT NOT NULL,
    Price FLOAT NOT NULL,
    Description NVARCHAR(50),
    IsDeleted BIT NOT NULL DEFAULT 0
);

-- Table: Contracts
CREATE TABLE Contracts (
    Id INT PRIMARY KEY IDENTITY(1,1),
    UserId INT NOT NULL,
    DepartmentId INT NOT NULL,
    Name NVARCHAR(50) NOT NULL,
    PriceWater FLOAT NOT NULL,
    PriceElectric FLOAT NOT NULL,
    PriceOtherServices FLOAT NOT NULL,
    StartDate DATETIME NOT NULL,
    TimeExpire DATETIME NOT NULL,
    Status NVARCHAR(50) NOT NULL DEFAULT 'Active',
    Deposit FLOAT NOT NULL,
    CreatedAt DATETIME NOT NULL DEFAULT GETDATE(),
    UpdatedAt DATETIME NOT NULL DEFAULT GETDATE(),
    IsDeleted BIT NOT NULL DEFAULT 0,
    FOREIGN KEY (UserId) REFERENCES Users(Id),
    FOREIGN KEY (DepartmentId) REFERENCES Departments(Id)
);

-- Table: Invoices
CREATE TABLE Invoices (
    Id INT PRIMARY KEY IDENTITY(1,1),
    ContractId INT NOT NULL,
    Month INT NOT NULL,
    Year INT NOT NULL,
    MoneyWater FLOAT NOT NULL,
    MoneyElectric FLOAT NOT NULL,
    Total FLOAT NOT NULL,
    CreatedAt DATETIME NOT NULL DEFAULT GETDATE(),
    UpdatedAt DATETIME NOT NULL DEFAULT GETDATE(),
    IsDeleted BIT NOT NULL DEFAULT 0,
    FOREIGN KEY (ContractId) REFERENCES Contracts(Id)
);

-- Table: Logs
CREATE TABLE Logs (
    Id INT PRIMARY KEY IDENTITY(1,1),
    TableName NVARCHAR(50) NOT NULL,
    Action NVARCHAR(50) NOT NULL,
    ActionTime NVARCHAR(50) NOT NULL,
    UserId INT NOT NULL,
    FOREIGN KEY (UserId) REFERENCES Users(Id)
);

-- Table: Notifications
CREATE TABLE Notifications (
    Id INT PRIMARY KEY IDENTITY(1,1),
    UserId INT NOT NULL,
    Title NVARCHAR(50) NOT NULL,
    Description NVARCHAR(50) NOT NULL,
    Status NVARCHAR(50) NOT NULL DEFAULT 'Pending',
    IsDeleted BIT NOT NULL DEFAULT 0,
    FOREIGN KEY (UserId) REFERENCES Users(Id)
);

-- Insert Default Admin User
INSERT INTO Users (Name, Password, Email, Role, Phone, Code, CreatedAt, UpdatedAt)
VALUES ('Admin', 'admin123', 'admin@dormitory.com', 'Admin', '0123456789', 'ADMIN001', GETDATE(), GETDATE());

-- Insert Sample Departments
INSERT INTO Departments (Name, Capacity, Price, Description)
VALUES 
    (N'Phòng A1', 12, 2000000, N'Phòng tiêu chuẩn'),
    (N'Phòng A2', 10, 1800000, N'Phòng nhỏ'),
    (N'Phòng B1', 15, 2500000, N'Phòng rộng');

-- Insert Sample Staff User
INSERT INTO Users (Name, Password, Email, Role, Phone, Code, CreatedAt, UpdatedAt)
VALUES (N'Cán bộ 1', 'staff123', 'staff@dormitory.com', 'Staff', '0987654321', 'STAFF001', GETDATE(), GETDATE());

-- Insert Sample Student Users
INSERT INTO Users (Name, Password, Email, Role, Phone, Code, CreatedAt, UpdatedAt)
VALUES 
    (N'Sinh viên 1', 'student123', 'student1@university.edu', 'Student', '0912345678', 'SV001', GETDATE(), GETDATE()),
    (N'Sinh viên 2', 'student123', 'student2@university.edu', 'Student', '0912345679', 'SV002', GETDATE(), GETDATE());

-- Create Indexes for better performance
CREATE INDEX IX_Users_Email ON Users(Email);
CREATE INDEX IX_Contracts_UserId ON Contracts(UserId);
CREATE INDEX IX_Contracts_DepartmentId ON Contracts(DepartmentId);
CREATE INDEX IX_Invoices_ContractId ON Invoices(ContractId);
CREATE INDEX IX_Notifications_UserId ON Notifications(UserId);
CREATE INDEX IX_Logs_UserId ON Logs(UserId);
