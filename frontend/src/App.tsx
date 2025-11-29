// src/App.tsx
import { Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "@/components/ProtectedRoute";
import Login from "@/pages/auth/Login";
import DashboardLayout from "@/layouts/DashboardLayout";

// Basic dashboard
import Dashboard from "@/pages/dashboard/Dashboard";

// SaaS Super Admin pages
import CompaniesPage from "@/pages/platform/CompaniesPage";
import BranchesPage from "@/pages/platform/BranchesPage";
import UsersPage from "@/pages/platform/UsersPage";
import SubscriptionsPage from "@/pages/platform/SubscriptionsPage";
import CompanySubscriptionsPage from "./pages/platform/CompanySubscriptionsPage";
import SuperAdminDashboardPage from "./pages/platform/SuperAdminDashboardPage";

export default function App() {
  return (
    <Routes>
      {/* ---------- Public routes ---------- */}
      <Route path="/login" element={<Login />} />

      {/* ---------- Protected area ---------- */}
      <Route element={<ProtectedRoute />}>
        {/* Layout wraps ALL private pages */}
        <Route element={<DashboardLayout />}>
          {/* Default redirect */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* Dashboard */}
          <Route path="/dashboard" element={<Dashboard />} />

          {/* SUPER_ADMIN SaaS platform routes */}
          <Route path="/platform/companies" element={<CompaniesPage />} />
          <Route path="/platform/branches" element={<BranchesPage />} />
          <Route path="/platform/users" element={<UsersPage />} />
          <Route
            path="/platform/subscriptions"
            element={<SubscriptionsPage />}
          />
          <Route
            path="/platform/companies/:companyId/subscriptions"
            element={<CompanySubscriptionsPage />}
          />
          <Route
            path="/platform/super-admin-dashboard"
            element={<SuperAdminDashboardPage />}
          />
          {/* এখানেই পরে HR / Attendance / Payroll এর সব পুরোনো routes add করব */}
        </Route>
      </Route>

      {/* ---------- Fallback ---------- */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
