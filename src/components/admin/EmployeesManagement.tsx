import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Upload, Users, Info } from 'lucide-react';
import * as XLSX from 'xlsx';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

interface Employee {
  id: string;
  serial_no: number;
  employee_code: string;
  employee_title: string;
  employee_first_name: string;
  employee_last_name: string;
  employee_name: string;
  created_at: string;
}

export default function EmployeesManagement() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [formData, setFormData] = useState({
    serial_no: 0,
    employee_code: '',
    employee_title: '',
    employee_first_name: '',
    employee_last_name: '',
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .order('employee_name');

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
      console.error('Error fetching employees:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch employees',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getNextSerialNo = () => {
    if (employees.length === 0) return 1;
    return Math.max(...employees.map(emp => emp.serial_no)) + 1;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const submitData = {
        ...formData,
        serial_no: editingEmployee ? formData.serial_no : getNextSerialNo(),
      };

      if (editingEmployee) {
        const { error } = await supabase
          .from('employees')
          .update(submitData)
          .eq('id', editingEmployee.id);

        if (error) throw error;
        toast({
          title: 'Success',
          description: 'Employee updated successfully',
        });
      } else {
        const { error } = await supabase
          .from('employees')
          .insert([submitData]);

        if (error) throw error;
        toast({
          title: 'Success',
          description: 'Employee added successfully',
        });
      }

      setIsDialogOpen(false);
      setEditingEmployee(null);
      resetForm();
      fetchEmployees();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save employee',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (employee: Employee) => {
    setEditingEmployee(employee);
    setFormData({
      serial_no: employee.serial_no,
      employee_code: employee.employee_code,
      employee_title: employee.employee_title || '',
      employee_first_name: employee.employee_first_name,
      employee_last_name: employee.employee_last_name,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('employees')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      toast({
        title: 'Success',
        description: 'Employee deleted successfully',
      });
      fetchEmployees();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete employee',
        variant: 'destructive',
      });
    }
  };

  const resetForm = () => {
    setFormData({
      serial_no: 0,
      employee_code: '',
      employee_title: '',
      employee_first_name: '',
      employee_last_name: '',
    });
    setEditingEmployee(null);
    setIsDialogOpen(false);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      if (jsonData.length === 0) {
        throw new Error('Excel file is empty');
      }

      const requiredColumns = ['Serial No', 'Employee Code', 'Employee First Name', 'Employee Last Name'];
      const firstRow = jsonData[0] as any;
      const missingColumns = requiredColumns.filter(col => !(col in firstRow));
      
      if (missingColumns.length > 0) {
        throw new Error(`Missing required columns: ${missingColumns.join(', ')}`);
      }

      const employeesToInsert = jsonData.map((row: any) => ({
        serial_no: parseInt(row['Serial No']) || 0,
        employee_code: row['Employee Code']?.toString() || '',
        employee_first_name: row['Employee First Name']?.toString() || '',
        employee_last_name: row['Employee Last Name']?.toString() || '',
        employee_title: row['Employee Title']?.toString() || '',
      }));

      const { error } = await supabase
        .from('employees')
        .insert(employeesToInsert);

      if (error) throw error;

      toast({
        title: 'Success',
        description: `Successfully imported ${employeesToInsert.length} employees`,
      });

      fetchEmployees();
      
    } catch (error: any) {
      toast({
        title: 'Import Error',
        description: error.message || 'Failed to import Excel file',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      event.target.value = ''; // Reset file input
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-brand">Employees Management</h1>
          <p className="text-muted-foreground">Manage employee records and information</p>
        </div>
        
        <div className="flex space-x-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" onClick={() => document.getElementById('file-upload')?.click()}>
                  <Upload className="mr-2 h-4 w-4" />
                  Import Excel
                  <Info className="ml-2 h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <p className="font-semibold">Required Excel Columns:</p>
                <ul className="text-sm mt-1 space-y-1">
                  <li>• Serial No</li>
                  <li>• Employee Code</li>
                  <li>• Employee First Name</li>
                  <li>• Employee Last Name</li>
                  <li>• Employee Title (optional)</li>
                </ul>
                <p className="text-sm mt-2 text-muted-foreground">Include header row in your Excel file</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <input
            id="file-upload"
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileUpload}
            className="hidden"
          />
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}>
                <Plus className="mr-2 h-4 w-4" />
                Add Employee
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>{editingEmployee ? 'Edit Employee' : 'Add New Employee'}</DialogTitle>
                <DialogDescription>
                  {editingEmployee ? 'Update employee information' : 'Add a new employee to the system'}
                </DialogDescription>
              </DialogHeader>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="employee_code">Employee Code</Label>
                  <Input
                    id="employee_code"
                    placeholder="e.g., EMP001"
                    value={formData.employee_code}
                    onChange={(e) => setFormData({ ...formData, employee_code: e.target.value })}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="employee_title">Title (Optional)</Label>
                  <Input
                    id="employee_title"
                    placeholder="e.g., Mr., Ms., Dr."
                    value={formData.employee_title}
                    onChange={(e) => setFormData({ ...formData, employee_title: e.target.value })}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="employee_first_name">First Name</Label>
                  <Input
                    id="employee_first_name"
                    placeholder="Enter first name"
                    value={formData.employee_first_name}
                    onChange={(e) => setFormData({ ...formData, employee_first_name: e.target.value })}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="employee_last_name">Last Name</Label>
                  <Input
                    id="employee_last_name"
                    placeholder="Enter last name"
                    value={formData.employee_last_name}
                    onChange={(e) => setFormData({ ...formData, employee_last_name: e.target.value })}
                    required
                  />
                </div>
                
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={resetForm}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={loading}>
                    {loading ? 'Saving...' : editingEmployee ? 'Update' : 'Add'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Employees List
          </CardTitle>
          <CardDescription>All employees in the system</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
              <p className="mt-2 text-sm text-muted-foreground">Loading employees...</p>
            </div>
          ) : employees.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No employees found</p>
              <p className="text-sm text-muted-foreground">Add employees to get started</p>
            </div>
          ) : (
            <div className="space-y-4">
              {employees.map((employee) => (
                <div key={employee.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-semibold">{employee.employee_name}</h4>
                    <p className="text-sm text-muted-foreground">
                      Code: {employee.employee_code} • Serial: {employee.serial_no}
                      {employee.employee_title && ` • ${employee.employee_title}`}
                    </p>
                  </div>
                  
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(employee)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Employee</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{employee.employee_name}"? 
                            This will also delete all associated leave records.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(employee.id)}>
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}