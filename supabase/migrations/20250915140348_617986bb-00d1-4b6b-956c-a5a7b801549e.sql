-- Create countries table
CREATE TABLE public.countries (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    country_code VARCHAR(3) NOT NULL UNIQUE,
    country_name VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create holidays table
CREATE TABLE public.holidays (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    country_id UUID NOT NULL REFERENCES public.countries(id) ON DELETE CASCADE,
    calendar_year INTEGER NOT NULL,
    holiday_date DATE NOT NULL,
    holiday_name VARCHAR(200) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create employees table
CREATE TABLE public.employees (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    serial_no INTEGER NOT NULL UNIQUE,
    employee_code VARCHAR(50) NOT NULL UNIQUE,
    employee_title VARCHAR(50),
    employee_first_name VARCHAR(100) NOT NULL,
    employee_last_name VARCHAR(100) NOT NULL,
    employee_name VARCHAR(200) GENERATED ALWAYS AS (employee_first_name || ' ' || employee_last_name) STORED,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create employee_leaves table
CREATE TABLE public.employee_leaves (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    employee_code VARCHAR(50) NOT NULL REFERENCES public.employees(employee_code) ON DELETE CASCADE,
    calendar_year INTEGER NOT NULL,
    last_year_carry_forward DECIMAL(5,2) DEFAULT 0,
    this_year_leaves DECIMAL(5,2) DEFAULT 0,
    this_year_availed DECIMAL(5,2) DEFAULT 0,
    leaves_balance DECIMAL(5,2) GENERATED ALWAYS AS (last_year_carry_forward + this_year_leaves - this_year_availed) STORED,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(employee_code, calendar_year)
);

-- Create profiles table for user roles
CREATE TABLE public.profiles (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    email VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'public' CHECK (role IN ('admin', 'employee', 'public')),
    employee_code VARCHAR(50) REFERENCES public.employees(employee_code),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.countries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_leaves ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Public read access for holidays and employee leaves summary
CREATE POLICY "Anyone can view countries" ON public.countries FOR SELECT USING (true);
CREATE POLICY "Anyone can view holidays" ON public.holidays FOR SELECT USING (true);
CREATE POLICY "Anyone can view employees" ON public.employees FOR SELECT USING (true);
CREATE POLICY "Anyone can view employee leaves" ON public.employee_leaves FOR SELECT USING (true);

-- Admin policies
CREATE POLICY "Admins can manage countries" ON public.countries FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin')
);
CREATE POLICY "Admins can manage holidays" ON public.holidays FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin')
);
CREATE POLICY "Admins can manage employees" ON public.employees FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin')
);
CREATE POLICY "Admins can manage employee leaves" ON public.employee_leaves FOR ALL USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin')
);

-- Profile policies
CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (user_id = auth.uid());
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.uid() AND role = 'admin')
);

-- Create indexes
CREATE INDEX idx_holidays_country_year ON public.holidays(country_id, calendar_year);
CREATE INDEX idx_holidays_date ON public.holidays(holiday_date);
CREATE INDEX idx_employee_leaves_year ON public.employee_leaves(calendar_year);
CREATE INDEX idx_employee_leaves_code ON public.employee_leaves(employee_code);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_countries_updated_at BEFORE UPDATE ON public.countries FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_holidays_updated_at BEFORE UPDATE ON public.holidays FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_employees_updated_at BEFORE UPDATE ON public.employees FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_employee_leaves_updated_at BEFORE UPDATE ON public.employee_leaves FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY definer SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (user_id, email, role)
    VALUES (new.id, new.email, 'public');
    RETURN new;
END;
$$;

-- Trigger for new user signup
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Insert default countries
INSERT INTO public.countries (country_code, country_name) VALUES 
('IND', 'India'),
('USA', 'United States'),
('GBR', 'United Kingdom');

-- Insert sample holidays for 2024
INSERT INTO public.holidays (country_id, calendar_year, holiday_date, holiday_name) VALUES
((SELECT id FROM public.countries WHERE country_code = 'IND'), 2024, '2024-01-26'::date, 'Republic Day'),
((SELECT id FROM public.countries WHERE country_code = 'IND'), 2024, '2024-08-15'::date, 'Independence Day'),
((SELECT id FROM public.countries WHERE country_code = 'IND'), 2024, '2024-10-02'::date, 'Gandhi Jayanti'),
((SELECT id FROM public.countries WHERE country_code = 'IND'), 2024, '2024-12-25'::date, 'Christmas'),
((SELECT id FROM public.countries WHERE country_code = 'USA'), 2024, '2024-07-04'::date, 'Independence Day'),
((SELECT id FROM public.countries WHERE country_code = 'USA'), 2024, '2024-11-28'::date, 'Thanksgiving'),
((SELECT id FROM public.countries WHERE country_code = 'USA'), 2024, '2024-12-25'::date, 'Christmas'),
((SELECT id FROM public.countries WHERE country_code = 'GBR'), 2024, '2024-12-25'::date, 'Christmas Day'),
((SELECT id FROM public.countries WHERE country_code = 'GBR'), 2024, '2024-12-26'::date, 'Boxing Day');