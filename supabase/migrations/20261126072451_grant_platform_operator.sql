INSERT INTO public.platform_operators (user_id)
SELECT u.id FROM auth.users u
WHERE lower(u.email) = 't.h@auraweb-solution.de'
ON CONFLICT DO NOTHING;