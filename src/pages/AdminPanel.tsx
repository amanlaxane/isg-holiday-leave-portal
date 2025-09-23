import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';
import { Header } from '@/components/layout/Header';
import AdminDashboard from '@/components/admin/AdminDashboard';
import CountriesManagement from '@/components/admin/CountriesManagement';
import HolidaysManagement from '@/components/admin/HolidaysManagement';
import EmployeesManagement from '@/components/admin/EmployeesManagement';
import EmployeeLeavesManagement from '@/components/admin/EmployeeLeavesManagement';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { SidebarProvider } from '@/components/ui/sidebar';

export default function AdminPanel() {
  const { isAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/auth" replace />;
  }

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <Header />
      
      <SidebarProvider>
        <div className="flex w-full">
          <AdminSidebar />
          
          <main className="flex-1 p-6">
            <Routes>
              <Route index element={<AdminDashboard />} />
              <Route path="countries" element={<CountriesManagement />} />
              <Route path="holidays" element={<HolidaysManagement />} />
              <Route path="employees" element={<EmployeesManagement />} />
              <Route path="leaves" element={<EmployeeLeavesManagement />} />
              <Route path="*" element={<Navigate to="/admin" replace />} />
            </Routes>
          </main>
        </div>
      </SidebarProvider>
    </div>
  );
}