-- Local/demo seed. Requires the migrations to have run first.
-- Demo login password for all seeded accounts: DemoPass123!
-- Run with: supabase db reset  (or paste into the SQL editor on a fresh project).

do $$
declare
  demo_password text := crypt('DemoPass123!', gen_salt('bf'));
begin
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  )
  values
    ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'aarohi@photoshoto.demo', demo_password, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Aarohi Sen"}'::jsonb, now(), now(), '', '', '', ''),
    ('22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'meera@photoshoto.demo', demo_password, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Meera Iyer"}'::jsonb, now(), now(), '', '', '', ''),
    ('33333333-3333-3333-3333-333333333333', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rohan@photoshoto.demo', demo_password, now(), '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Rohan Dutta"}'::jsonb, now(), now(), '', '', '', '')
  on conflict (id) do nothing;
end $$;

update public.profiles set role = 'photographer' where email in ('aarohi@photoshoto.demo', 'meera@photoshoto.demo', 'rohan@photoshoto.demo');

insert into public.photographer_studios (
  id, owner_id, slug, name, tagline, bio, owner_name, email, phone, whatsapp,
  city, state, country, service_areas, genres, languages, years_experience,
  team_size, status, verification, verified_at, response_minutes, instant_book,
  travel_worldwide, featured_until, plan_code, cover_url
)
values
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    '11111111-1111-1111-1111-111111111111',
    'aarohi-sen',
    'Aarohi Sen',
    'Quiet, cinematic wedding stories from Mumbai to the world.',
    'I photograph weddings the way they actually feel — the lull before the ceremony, a grandmother''s hands, the last song of the night.',
    'Aarohi Sen',
    'hello@aarohisen.com',
    '+91 98200 11223',
    '+91 98200 11223',
    'Mumbai', 'Maharashtra', 'India',
    array['Mumbai', 'Pune', 'Udaipur', 'Goa', 'Destination'],
    array['wedding', 'documentary'],
    array['English', 'Hindi', 'Marathi'],
    9, 4, 'active', 'verified', now(), 18, false, true, now() + interval '30 days', 'pro',
    'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=2000&q=80'
  ),
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2',
    '22222222-2222-2222-2222-222222222222',
    'meera-iyer-portraits',
    'Meera Iyer Portraits',
    'Soft, honest portraits of people becoming themselves.',
    'I photograph families, newborns and women in transition. Sessions are slow, unhurried and led by the person in front of the lens.',
    'Meera Iyer',
    'hello@meeraiyer.studio',
    '+91 98450 77889',
    '+91 98450 77889',
    'Bengaluru', 'Karnataka', 'India',
    array['Bengaluru', 'Mysuru', 'Coorg'],
    array['portrait', 'newborn'],
    array['English', 'Kannada', 'Tamil'],
    6, 2, 'active', 'verified', now(), 30, true, false, null, 'verified',
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=2000&q=80'
  ),
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3',
    '33333333-3333-3333-3333-333333333333',
    'studio-rohan',
    'Studio Rohan',
    'Commercial imagery with a point of view.',
    'A commercial studio for brands that care how they are seen. We build sets, direct talent and shoot campaigns for fashion, product and hospitality clients.',
    'Rohan Dutta',
    'produce@studiorohan.in',
    '+91 98300 22110',
    null,
    'Kolkata', 'West Bengal', 'India',
    array['Kolkata', 'Mumbai', 'Bengaluru', 'Pan-India'],
    array['commercial', 'product', 'fashion'],
    array['English', 'Bengali', 'Hindi'],
    11, 6, 'active', 'verified', now(), 90, false, true, null, 'pro',
    'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=2000&q=80'
  )
on conflict (id) do nothing;

insert into public.service_packages (
  id, studio_id, name, slug, genre, description, base_price, currency,
  duration_hours, deliverables, includes_second_shooter, travel_included, status, sort_order
)
values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'The Wedding Story', 'the-wedding-story', 'wedding', 'A full-day documentary coverage with two photographers, a pre-wedding consultation and a hand-edited online gallery.', 185000, 'INR', 12, '["2 photographers · 12 hours","500+ hand-edited images","Private online gallery","30-day delivery"]'::jsonb, true, false, 'active', 1),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'Destination Celebration', 'destination-celebration', 'wedding', 'Three days of coverage for a destination wedding, including welcome dinner, ceremony and reception.', 320000, 'INR', 36, '["3-day coverage · 2 photographers","800+ hand-edited images","Travel within India included","45-day delivery"]'::jsonb, true, true, 'active', 2),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'Intimate Vows', 'intimate-vows', 'wedding', 'For registry weddings, elopements and small celebrations of up to 30 guests.', 95000, 'INR', 6, '["6 hours · 1 photographer","250+ hand-edited images","Private online gallery"]'::jsonb, false, false, 'active', 3),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb4', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'The Portrait Session', 'the-portrait-session', 'portrait', 'A 90-minute session with styling guidance and 25 edited images.', 12000, 'INR', 1.5, '["90-minute session","25 edited images","Online gallery","Print release"]'::jsonb, false, true, 'active', 1),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb5', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'Newborn Story', 'newborn-story', 'newborn', 'A gentle three-hour newborn session at home, with family portraits.', 22000, 'INR', 3, '["3-hour home session","40 edited images","Family portraits","Keepsake box"]'::jsonb, false, true, 'active', 2),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb6', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', 'Brand Campaign', 'brand-campaign', 'commercial', 'A full production day with lighting, set styling and 20 retouched images.', 85000, 'INR', 10, '["10-hour production","20 retouched images","Usage licence","BTS selects"]'::jsonb, true, false, 'active', 1),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb7', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', 'Product Pack', 'product-pack', 'product', 'Studio packshots for up to 15 SKUs, ready for e-commerce.', 45000, 'INR', 6, '["15 SKUs","3 angles each","White background","Web-ready files"]'::jsonb, false, true, 'active', 2)
on conflict (id) do nothing;

insert into public.portfolio_assets (studio_id, url, thumb_url, alt_text, caption, sort_order, is_public)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1600&q=80', 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80', 'Bride and groom under a floral canopy', 'Udaipur', 1, true),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=1600&q=80', 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=900&q=80', 'Indian wedding portrait', 'Mumbai', 2, true),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1600&q=80', 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=900&q=80', 'Couple walking at golden hour', 'Goa', 3, true),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'https://images.unsplash.com/photo-1591604466107-ec97de577aff?auto=format&fit=crop&w=1600&q=80', 'https://images.unsplash.com/photo-1591604466107-ec97de577aff?auto=format&fit=crop&w=900&q=80', 'Bridal portrait in soft light', 'Udaipur', 4, true),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=1600&q=80', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=80', 'Natural light portrait', 'Portraits', 1, true),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=1600&q=80', 'https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=900&q=80', 'Newborn asleep', 'Newborn', 2, true),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'https://images.unsplash.com/photo-1511895426328-dc8714191300?auto=format&fit=crop&w=1600&q=80', 'https://images.unsplash.com/photo-1511895426328-dc8714191300?auto=format&fit=crop&w=900&q=80', 'Family in the park', 'Family', 3, true),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1600&q=80', 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80', 'Fashion campaign', 'Fashion', 1, true),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1600&q=80', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=80', 'Product still life', 'Product', 2, true)
on conflict do nothing;

insert into public.reviews (studio_id, client_name, rating, title, body, event, status, verified)
values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'Naina & Arjun', 5, 'She disappeared into the wedding and came back with our whole hearts', 'Aarohi was never in the way, yet somehow she caught every single thing that mattered.', 'Wedding · Udaipur', 'approved', true),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'Priya Shah', 5, 'The most thoughtful photographer we met', 'From the first call she asked better questions than anyone else.', 'Wedding · Mumbai', 'approved', true),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'Anjali Rao', 5, 'She made me feel like myself again', 'Meera was so patient and the photographs are the first ones in years where I recognise myself.', 'Portrait · Bengaluru', 'approved', true),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', 'Tanya Bose, House of Kora', 5, 'Our campaign outperformed everything we had shot before', 'Rohan''s team handled a difficult location and a 12-person crew without a single delay.', 'Commercial · Kolkata', 'approved', true)
on conflict do nothing;

insert into public.website_configs (studio_id, template_id, config, seo, status)
values
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1',
    'editorial-wedding',
    jsonb_build_object(
      'templateId', 'editorial-wedding',
      'brand', jsonb_build_object('name', 'Aarohi Sen', 'tagline', 'Quiet, cinematic wedding stories.'),
      'hero', jsonb_build_object(
        'imageUrl', 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=2000&q=80',
        'eyebrow', 'Mumbai · Destination',
        'headline', 'The quiet moments are the ones you keep.',
        'subheadline', 'Documentary wedding photography for people who want to remember how it felt.'
      )
    ),
    '{"title":"Aarohi Sen — Wedding Photographer","description":"Documentary wedding photography in Mumbai and beyond."}'::jsonb,
    'draft'
  )
on conflict (studio_id) do nothing;
