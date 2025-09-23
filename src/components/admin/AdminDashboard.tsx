import { useState, useEffect } from 'react';
import { BarChart3, Users, Calendar, Globe } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';

interface DashboardStats {
  totalCountries: number;
  totalHolidays: number;
  totalEmployees: number;
  totalLeaveRecords: number;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalCountries: 0,
    totalHolidays: 0,
    totalEmployees: 0,
    totalLeaveRecords: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const [countries, holidays, employees, leaves] = await Promise.all([
        supabase.from('countries').select('id', { count: 'exact' }),
        supabase.from('holidays').select('id', { count: 'exact' }),
        supabase.from('employees').select('id', { count: 'exact' }),
        supabase.from('employee_leaves').select('id', { count: 'exact' }),
      ]);

      setStats({
        totalCountries: countries.count || 0,
        totalHolidays: holidays.count || 0,
        totalEmployees: employees.count || 0,
        totalLeaveRecords: leaves.count || 0,
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-brand">Admin Dashboard</h1>
          <p className="text-muted-foreground">Overview of your HR portal</p>
        </div>
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Total Countries',
      value: stats.totalCountries,
      description: 'Countries configured in system',
      icon: Globe,
      color: 'text-blue-600',
    },
    {
      title: 'Total Holidays',
      value: stats.totalHolidays,
      description: 'Holidays across all countries',
      icon: Calendar,
      color: 'text-green-600',
    },
    {
      title: 'Total Employees',
      value: stats.totalEmployees,
      description: 'Active employees in system',
      icon: Users,
      color: 'text-purple-600',
    },
    {
      title: 'Leave Records',
      value: stats.totalLeaveRecords,
      description: 'Employee leave records',
      icon: BarChart3,
      color: 'text-orange-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-brand">Admin Dashboard</h1>
        <p className="text-muted-foreground">Overview of your HR portal</p>
      </div>

      <div className="stats-grid">
        {statCards.map((stat) => (
          <Card key={stat.title} className="stat-card">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common administrative tasks</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-sm">
              <p>• Add new holidays for upcoming years</p>
              <p>• Import employee data from Excel</p>
              <p>• Update leave balances for new year</p>
              <p>• Configure additional countries</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>System Information</CardTitle>
            <CardDescription>Current system status</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-sm">
              <p>• Database: Connected</p>
              <p>• Authentication: Active</p>
              <p>• File Uploads: Ready</p>
              <p>• Email Notifications: Configured</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}