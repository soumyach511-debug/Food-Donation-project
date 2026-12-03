-- Demo records require matching auth.users UUIDs and should be inserted after authentication setup.
insert into public.profiles (id, full_name, phone, role, organization_name, city, status)
values
  ('10000000-0000-0000-0000-000000000001','Green Spoon','+91 98765 43210','donor','Green Spoon Restaurant','Bangalore','active'),
  ('10000000-0000-0000-0000-000000000002','Hope Foundation','+91 98765 43211','ngo','Hope Foundation','Bangalore','active'),
  ('10000000-0000-0000-0000-000000000003','Arjun Kumar','+91 98765 43212','volunteer',null,'Bangalore','active'),
  ('10000000-0000-0000-0000-000000000004','FoodBridge Admin','+91 98765 43213','admin','FoodBridge','Bangalore','active')
on conflict (id) do nothing;
