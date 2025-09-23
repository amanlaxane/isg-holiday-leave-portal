import { useState, useEffect } from 'react';
import { Calendar, Users, Filter, ChevronDown, Settings } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

interface Country {
  id: string;
  country_code: string;
  country_name: string;
}

interface Holiday {
  id: string;
  holiday_name: string;
  holiday_date: string;
  calendar_year: number;
  countries: Country;
}

interface EmployeeLeave {
  id: string;
  employee_code: string;
  calendar_year: number;
  last_year_carry_forward: number;
  this_year_leaves: number;
  this_year_availed: number;
  leaves_balance: number;
  employees: {
    employee_name: string;
  };
}

const Index = () => {
  const { isAdmin, user } = useAuth();
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [employeeLeaves, setEmployeeLeaves] = useState<EmployeeLeave[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [selectedCountry, setSelectedCountry] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('2024');
  const [loading, setLoading] = useState(true);
  const [showLeavesSummary, setShowLeavesSummary] = useState(false);
  const [selectedViewType, setSelectedViewType] = useState<'holidays' | 'leaves'>('holidays');

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

  useEffect(() => {
    fetchData();
  }, [selectedCountry, selectedYear]);

  const fetchData = async () => {
    setLoading(true);
    
    try {
      // Fetch countries
      const { data: countriesData } = await supabase
        .from('countries')
        .select('*')
        .order('country_name');
      
      if (countriesData) setCountries(countriesData);

      // Fetch holidays
      let holidayQuery = supabase
        .from('holidays')
        .select('*, countries(*)')
        .eq('calendar_year', parseInt(selectedYear))
        .order('holiday_date');

      if (selectedCountry !== 'all') {
        holidayQuery = holidayQuery.eq('country_id', selectedCountry);
      }

      const { data: holidaysData } = await holidayQuery;
      if (holidaysData) setHolidays(holidaysData);

      // Fetch employee leaves only if user is authenticated
      if (user) {
        const { data: employeeLeavesData } = await supabase
          .from('employee_leaves')
          .select('*, employees(employee_name)')
          .eq('calendar_year', parseInt(selectedYear))
          .order('employees(employee_name)');

        if (employeeLeavesData) setEmployeeLeaves(employeeLeavesData);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const groupHolidaysByCountry = () => {
    const grouped = holidays.reduce((acc, holiday) => {
      const countryName = holiday.countries.country_name;
      if (!acc[countryName]) acc[countryName] = [];
      acc[countryName].push(holiday);
      return acc;
    }, {} as Record<string, Holiday[]>);
    
    return grouped;
  };

  const groupedHolidays = groupHolidaysByCountry();

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <Header />
      
      {/* Hero Section */}
      <section className="bg-gradient-hero text-white py-12">
        <div className="container-fluid">
          <div className="text-center">
            <h1 className="text-4xl font-bold mb-4">Holiday & Employee Leaves Portal</h1>
            {isAdmin && (
              <div className="flex justify-center gap-4 mt-8">
                <Button asChild variant="secondary" size="lg">
                  <Link to="/admin">
                    <Settings className="mr-2 h-5 w-5" />
                    Admin Dashboard
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="container-fluid py-8">
        {/* View Toggle and Filters Combined for Authenticated Users */}
        {user && (
          <div className="mb-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Filter className="h-5 w-5 text-primary" />
                    View Options & Filters
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant={selectedViewType === 'holidays' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setSelectedViewType('holidays')}
                    >
                      <Calendar className="mr-2 h-4 w-4" />
                      Holidays
                    </Button>
                    <Button 
                      variant={selectedViewType === 'leaves' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setSelectedViewType('leaves')}
                    >
                      <Users className="mr-2 h-4 w-4" />
                      Leave Summary
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-4">
                  {selectedViewType === 'holidays' && (
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Country</label>
                      <Select value={selectedCountry} onValueChange={setSelectedCountry}>
                        <SelectTrigger className="w-[200px]">
                          <SelectValue placeholder="Select country" />
                        </SelectTrigger>
                        <SelectContent className="bg-popover border border-border shadow-lg z-50">
                          <SelectItem value="all">All Countries</SelectItem>
                          {countries.map((country) => (
                            <SelectItem key={country.id} value={country.id}>
                              {country.country_name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">Year</label>
                    <Select value={selectedYear} onValueChange={setSelectedYear}>
                      <SelectTrigger className="w-[150px]">
                        <SelectValue placeholder="Select year" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border border-border shadow-lg z-50">
                        {years.map((year) => (
                          <SelectItem key={year} value={year.toString()}>
                            {year}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters for Non-Authenticated Users */}
        {!user && (
          <div className="mb-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Filter className="h-5 w-5 text-primary" />
                  Filters
                </CardTitle>
                <CardDescription>Filter holidays by country and year</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-4">
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">Country</label>
                    <Select value={selectedCountry} onValueChange={setSelectedCountry}>
                      <SelectTrigger className="w-[200px]">
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border border-border shadow-lg z-50">
                        <SelectItem value="all">All Countries</SelectItem>
                        {countries.map((country) => (
                          <SelectItem key={country.id} value={country.id}>
                            {country.country_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="flex flex-col gap-2">
                    <label className="text-sm font-medium">Year</label>
                    <Select value={selectedYear} onValueChange={setSelectedYear}>
                      <SelectTrigger className="w-[150px]">
                        <SelectValue placeholder="Select year" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border border-border shadow-lg z-50">
                        {years.map((year) => (
                          <SelectItem key={year} value={year.toString()}>
                            {year}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading data...</p>
          </div>
        ) : (
          <div className="max-w-6xl mx-auto">
            {/* Show Holidays View */}
            {(selectedViewType === 'holidays' || !user) && (
              <Card className="h-fit">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-primary" />
                    Holidays {selectedYear}
                  </CardTitle>
                  <CardDescription>
                    {selectedCountry === 'all' 
                      ? 'Holidays across all countries' 
                      : `Holidays for ${countries.find(c => c.id === selectedCountry)?.country_name}`}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {Object.keys(groupedHolidays).length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">
                      No holidays found for the selected filters.
                    </p>
                  ) : (
                    <div className="space-y-6">
                      {Object.entries(groupedHolidays).map(([countryName, countryHolidays]) => (
                        <div key={countryName}>
                          <h4 className="font-semibold text-lg mb-3 text-brand">{countryName}</h4>
                          <div className="space-y-2">
                            {countryHolidays.map((holiday) => (
                              <div key={holiday.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                                <div>
                                  <p className="font-medium">{holiday.holiday_name}</p>
                                  <p className="text-sm text-muted-foreground">
                                    {format(new Date(holiday.holiday_date), 'EEEE, MMMM d, yyyy')}
                                  </p>
                                </div>
                                <Badge variant="outline">{holiday.calendar_year}</Badge>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Show Employee Leaves View - Only for authenticated users */}
            {user && selectedViewType === 'leaves' && (
              <Card className="h-fit">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-primary" />
                    Employee Leave Summary {selectedYear}
                  </CardTitle>
                  <CardDescription>
                    Complete overview of employee leave balances and utilization
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {employeeLeaves.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">
                      No employee leave data found for {selectedYear}.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="border-b border-border">
                            <th className="text-left py-3 px-4 font-semibold">Employee Name</th>
                            <th className="text-left py-3 px-4 font-semibold">Employee Code</th>
                            <th className="text-right py-3 px-4 font-semibold">Carry Forward</th>
                            <th className="text-right py-3 px-4 font-semibold">This Year Quota</th>
                            <th className="text-right py-3 px-4 font-semibold">Availed</th>
                            <th className="text-right py-3 px-4 font-semibold">Balance</th>
                          </tr>
                        </thead>
                        <tbody>
                          {employeeLeaves.map((leave) => (
                            <tr key={leave.id} className="border-b border-border/50 hover:bg-muted/30">
                              <td className="py-3 px-4 font-medium text-brand">{leave.employees.employee_name}</td>
                              <td className="py-3 px-4">
                                <Badge variant="secondary">{leave.employee_code}</Badge>
                              </td>
                              <td className="py-3 px-4 text-right font-medium">{leave.last_year_carry_forward} days</td>
                              <td className="py-3 px-4 text-right font-medium">{leave.this_year_leaves} days</td>
                              <td className="py-3 px-4 text-right font-medium">{leave.this_year_availed} days</td>
                              <td className="py-3 px-4 text-right">
                                <span className={`font-medium ${leave.leaves_balance < 5 ? 'text-warning' : 'text-success'}`}>
                                  {leave.leaves_balance} days
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Index;
