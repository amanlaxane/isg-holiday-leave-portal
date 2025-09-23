import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Upload, FileSpreadsheet, Info } from 'lucide-react';
import * as XLSX from 'xlsx';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
  employee_code: string;
  employee_name: string;
}

interface EmployeeLeave {
  id: string;
  employee_code: string;
  calendar_year: number;
  last_year_carry_forward: number;
  this_year_leaves: number;
  this_year_availed: number;
  leaves_balance: number;
  employees: Employee;
}

export default function EmployeeLeavesManagement() {
  const [employeeLeaves, setEmployeeLeaves] = useState<EmployeeLeave[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLeave, setEditingLeave] = useState<EmployeeLeave | null>(null);
  const [selectedYear, setSelectedYear] = useState<string>('2024');
  const [formData, setFormData] = useState({
    employee_code: '',
    calendar_year: new Date().getFullYear(),
    last_year_carry_forward: 0,
    this_year_leaves: 0,
    this_year_availed: 0,
  });
  const { toast } = useToast();

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

  useEffect(() => {
    fetchEmployees();
  }, []);

  useEffect(() => {
    fetchEmployeeLeaves();
  }, [selectedYear]);

  const fetchEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('id, employee_code, employee_name')
        .order('employee_name');

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  const fetchEmployeeLeaves = async () => {
    try {
      const { data, error } = await supabase
        .from('employee_leaves')
        .select('*, employees(id, employee_code, employee_name)')
        .eq('calendar_year', parseInt(selectedYear))
        .order('employees(employee_name)');

      if (error) throw error;
      setEmployeeLeaves(data || []);
    } catch (error) {
      console.error('Error fetching employee leaves:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch employee leaves',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingLeave) {
        const { error } = await supabase
          .from('employee_leaves')
          .update(formData)
          .eq('id', editingLeave.id);

        if (error) throw error;
        toast({
          title: 'Success',
          description: 'Employee leave updated successfully',
        });
      } else {
        const { error } = await supabase
          .from('employee_leaves')
          .insert([formData]);

        if (error) throw error;
        toast({
          title: 'Success',
          description: 'Employee leave added successfully',
        });
      }

      setIsDialogOpen(false);
      setEditingLeave(null);
      resetForm();
      fetchEmployeeLeaves();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save employee leave',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (leave: EmployeeLeave) => {
    setEditingLeave(leave);
    setFormData({
      employee_code: leave.employee_code,
      calendar_year: leave.calendar_year,
      last_year_carry_forward: leave.last_year_carry_forward,
      this_year_leaves: leave.this_year_leaves,
      this_year_availed: leave.this_year_availed,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase
        .from('employee_leaves')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      toast({
        title: 'Success',
        description: 'Employee leave deleted successfully',
      });
      fetchEmployeeLeaves();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete employee leave',
        variant: 'destructive',
      });
    }
  };

  const resetForm = () => {
    setFormData({
      employee_code: '',
      calendar_year: new Date().getFullYear(),
      last_year_carry_forward: 0,
      this_year_leaves: 0,
      this_year_availed: 0,
    });
    setEditingLeave(null);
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

      const requiredColumns = ['Employee Code', 'Calendar Year', 'Last Year Carry Forward', 'This Year Leaves', 'This Year Availed'];
      const firstRow = jsonData[0] as any;
      const missingColumns = requiredColumns.filter(col => !(col in firstRow));
      
      if (missingColumns.length > 0) {
        throw new Error(`Missing required columns: ${missingColumns.join(', ')}`);
      }

      const leavesToInsert = jsonData.map((row: any) => {
        return {
          employee_code: row['Employee Code']?.toString() || '',
          calendar_year: parseInt(row['Calendar Year']) || new Date().getFullYear(),
          last_year_carry_forward: parseFloat(row['Last Year Carry Forward']) || 0,
          this_year_leaves: parseFloat(row['This Year Leaves']) || 0,
          this_year_availed: parseFloat(row['This Year Availed']) || 0,
          // leaves_balance is auto-calculated by database - don't include it
        };
      });

      const { error } = await supabase
        .from('employee_leaves')
        .insert(leavesToInsert);

      if (error) throw error;

      toast({
        title: 'Success',
        description: `Successfully imported ${leavesToInsert.length} employee leave records`,
      });

      fetchEmployeeLeaves();
      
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

  const calculateBalance = (carryForward: number, thisYear: number, availed: number) => {
    return carryForward + thisYear - availed;
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-brand">Employee Leaves Management</h1>
          <p className="text-muted-foreground">Manage employee leave balances and records</p>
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
                  <li>• Employee Code</li>
                  <li>• Calendar Year</li>
                  <li>• Last Year Carry Forward</li>
                  <li>• This Year Leaves</li>
                  <li>• This Year Availed</li>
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
                Add Leave Record
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>{editingLeave ? 'Edit Leave Record' : 'Add New Leave Record'}</DialogTitle>
                <DialogDescription>
                  {editingLeave ? 'Update employee leave information' : 'Add a new employee leave record'}
                </DialogDescription>
              </DialogHeader>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="employee_code">Employee</Label>
                  <Select
                    value={formData.employee_code}
                    onValueChange={(value) => setFormData({ ...formData, employee_code: value })}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select employee" />
                    </SelectTrigger>
                    <SelectContent>
                      {employees.map((employee) => (
                        <SelectItem key={employee.employee_code} value={employee.employee_code}>
                          {employee.employee_name} ({employee.employee_code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="calendar_year">Year</Label>
                  <Select
                    value={formData.calendar_year.toString()}
                    onValueChange={(value) => setFormData({ ...formData, calendar_year: parseInt(value) })}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {years.map((year) => (
                        <SelectItem key={year} value={year.toString()}>
                          {year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="last_year_carry_forward">Carry Forward (days)</Label>
                  <Input
                    id="last_year_carry_forward"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.last_year_carry_forward}
                    onChange={(e) => setFormData({ ...formData, last_year_carry_forward: parseFloat(e.target.value) || 0 })}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="this_year_leaves">This Year Quota (days)</Label>
                  <Input
                    id="this_year_leaves"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.this_year_leaves}
                    onChange={(e) => setFormData({ ...formData, this_year_leaves: parseFloat(e.target.value) || 0 })}
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="this_year_availed">Availed (days)</Label>
                  <Input
                    id="this_year_availed"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.this_year_availed}
                    onChange={(e) => setFormData({ ...formData, this_year_availed: parseFloat(e.target.value) || 0 })}
                    required
                  />
                </div>

                <div className="p-3 bg-muted/30 rounded-lg">
                  <Label className="text-sm font-medium">Calculated Balance</Label>
                  <p className="text-lg font-semibold text-brand">
                    {calculateBalance(formData.last_year_carry_forward, formData.this_year_leaves, formData.this_year_availed).toFixed(2)} days
                  </p>
                </div>
                
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={resetForm}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={loading}>
                    {loading ? 'Saving...' : editingLeave ? 'Update' : 'Add'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Year Filter */}
      <Card>
        <CardHeader>
          <CardTitle>Filter</CardTitle>
          <CardDescription>Filter leave records by year</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-2 w-fit">
            <Label>Year</Label>
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {years.map((year) => (
                  <SelectItem key={year} value={year.toString()}>
                    {year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Employee Leaves List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            Employee Leaves {selectedYear}
          </CardTitle>
          <CardDescription>Leave records for all employees in {selectedYear}</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
              <p className="mt-2 text-sm text-muted-foreground">Loading leave records...</p>
            </div>
          ) : employeeLeaves.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No leave records found for {selectedYear}</p>
              <p className="text-sm text-muted-foreground">Add leave records to get started</p>
            </div>
          ) : (
            <div className="space-y-4">
              {employeeLeaves.map((leave) => (
                <div key={leave.id} className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h4 className="font-semibold">{leave.employees.employee_name}</h4>
                      <p className="text-sm text-muted-foreground">Code: {leave.employee_code}</p>
                    </div>
                    
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(leave)}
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
                            <AlertDialogTitle>Delete Leave Record</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete the leave record for "{leave.employees.employee_name}"?
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(leave.id)}>
                              Delete
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Carry Forward</p>
                      <p className="font-medium">{leave.last_year_carry_forward} days</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">This Year Quota</p>
                      <p className="font-medium">{leave.this_year_leaves} days</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Availed</p>
                      <p className="font-medium">{leave.this_year_availed} days</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Balance</p>
                      <p className={`font-medium ${leave.leaves_balance < 5 ? 'text-warning' : 'text-success'}`}>
                        {leave.leaves_balance} days
                      </p>
                    </div>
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