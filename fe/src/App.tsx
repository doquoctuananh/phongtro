import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import LoginPage from './routes/LoginPage';
import DashboardPage from './routes/DashboardPage';
import UsersPage from './routes/UsersPage';
import DepartmentsPage from './routes/DepartmentsPage';
import ContractsPage from './routes/ContractsPage';
import InvoicesPage from './routes/InvoicesPage';
import NotificationsPage from './routes/NotificationsPage';
import LogsPage from './routes/LogsPage';
import MyContractsPage from './routes/MyContractsPage';
import MyInvoicesPage from './routes/MyInvoicesPage';
import ChangePasswordPage from './routes/ChangePasswordPage';
import StudentProfilePage from './routes/StudentProfilePage';
import { JWT_TOKEN_KEY } from './configs/constants';
import './App.css';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem(JWT_TOKEN_KEY);
  return token ? <>{children}</> : <Navigate to="/login" />;
}

function App() {
  return (
    <ConfigProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          
          {/* Dashboard Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/dashboard"
            element={
              <ProtectedRoute>
                <Navigate to="/profile" />
              </ProtectedRoute>
            }
          />
          
          {/* User Management */}
          <Route
            path="/users/*"
            element={
              <ProtectedRoute>
                <UsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/students/*"
            element={
              <ProtectedRoute>
                <UsersPage />
              </ProtectedRoute>
            }
          />
          
          {/* Department Management */}
          <Route
            path="/departments/*"
            element={
              <ProtectedRoute>
                <DepartmentsPage />
              </ProtectedRoute>
            }
          />
          
          {/* Contract Management */}
          <Route
            path="/contracts/*"
            element={
              <ProtectedRoute>
                <ContractsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-contracts"
            element={
              <ProtectedRoute>
                <MyContractsPage />
              </ProtectedRoute>
            }
          />
          
          {/* Invoice Management */}
          <Route
            path="/invoices/*"
            element={
              <ProtectedRoute>
                <InvoicesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-invoices"
            element={
              <ProtectedRoute>
                <MyInvoicesPage />
              </ProtectedRoute>
            }
          />
          
          {/* Notification/Support Requests */}
          <Route
            path="/notifications/*"
            element={
              <ProtectedRoute>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/logs"
            element={
              <ProtectedRoute>
                <LogsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/support-requests*"
            element={
              <ProtectedRoute>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          
          {/* User Account */}
          <Route
            path="/change-password"
            element={
              <ProtectedRoute>
                <ChangePasswordPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <StudentProfilePage />
              </ProtectedRoute>
            }
          />
          
          {/* Default Route */}
          <Route path="/" element={<Navigate to="/login" />} />
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  );
}

export default App;
