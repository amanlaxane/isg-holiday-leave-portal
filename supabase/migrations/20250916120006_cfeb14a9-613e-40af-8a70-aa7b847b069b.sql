-- Update the user role to admin for hr@isgesolutions.com
UPDATE public.profiles 
SET role = 'admin', updated_at = now() 
WHERE email = 'hr@isgesolutions.com';