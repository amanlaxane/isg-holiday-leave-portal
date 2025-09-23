-- Create admin user
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data, is_super_admin, role)
VALUES (
  gen_random_uuid(),
  'admin@isgesolutions.com',
  crypt('Admin@2024', gen_salt('bf')),
  now(),
  now(),
  now(),
  '{"provider": "email", "providers": ["email"]}',
  '{}',
  false,
  'authenticated'
);

-- Update profile to admin role for the admin user
UPDATE public.profiles 
SET role = 'admin' 
WHERE email = 'admin@isgesolutions.com';