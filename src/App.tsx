import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { RoleGuard } from "@/components/guards/RoleGuard";

// Pages
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import UserWorkspace from "./pages/user/UserWorkspace";
import GenerateDocument from "./pages/documents/GenerateDocument";
import PrintDocument from "./pages/documents/PrintDocument";
import PersonalHistory from "./pages/history/PersonalHistory";
import ChangePassword from "./pages/settings/ChangePassword";
import UserManagement from "./pages/admin/UserManagement";
import DocumentManagement from "./pages/admin/DocumentManagement";
import GlobalHistory from "./pages/admin/GlobalHistory";
import ActionLogs from "./pages/admin/ActionLogs";
import ConnectionLogs from "./pages/admin/ConnectionLogs";
import SystemReset from "./pages/admin/SystemReset";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<Navigate to="/login" replace />} />

            {/* Authenticated routes - Both roles */}
            <Route
              path="/dashboard"
              element={
                <RoleGuard allowedRoles={['USER', 'ADMIN']}>
                  <Dashboard />
                </RoleGuard>
              }
            />
            <Route
              path="/user/workspace"
              element={
                <RoleGuard allowedRoles={['USER']}>
                  <UserWorkspace />
                </RoleGuard>
              }
            />

            {/* User routes */}
            <Route
              path="/documents/print"
              element={
                <RoleGuard allowedRoles={['USER']}>
                  <PrintDocument />
                </RoleGuard>
              }
            />
            <Route
              path="/history/personal"
              element={
                <RoleGuard allowedRoles={['USER']}>
                  <PersonalHistory />
                </RoleGuard>
              }
            />
            <Route
              path="/settings/password"
              element={
                <RoleGuard allowedRoles={['USER']}>
                  <ChangePassword />
                </RoleGuard>
              }
            />

            {/* Admin routes */}
            <Route
              path="/admin/documents"
              element={
                <RoleGuard allowedRoles={['ADMIN']}>
                  <DocumentManagement />
                </RoleGuard>
              }
            />
            <Route
              path="/admin/users"
              element={
                <RoleGuard allowedRoles={['ADMIN']}>
                  <UserManagement />
                </RoleGuard>
              }
            />
            <Route
              path="/admin/history"
              element={
                <RoleGuard allowedRoles={['ADMIN']}>
                  <GlobalHistory />
                </RoleGuard>
              }
            />
            <Route
              path="/admin/actions"
              element={
                <RoleGuard allowedRoles={['ADMIN']}>
                  <ActionLogs />
                </RoleGuard>
              }
            />
            <Route
              path="/admin/connections"
              element={
                <RoleGuard allowedRoles={['ADMIN']}>
                  <ConnectionLogs />
                </RoleGuard>
              }
            />
            <Route
              path="/admin/reset"
              element={
                <RoleGuard allowedRoles={['ADMIN']}>
                  <SystemReset />
                </RoleGuard>
              }
            />

            {/* Catch-all */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
