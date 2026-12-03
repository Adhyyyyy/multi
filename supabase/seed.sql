-- EchoMind-AI: Initial Seed Data for Patient Arthur Pendelton
-- Run this in your Supabase SQL Editor after running schema.sql

-- 1. Insert Arthur Pendelton's Patient Profile
INSERT INTO public.patient_profiles (
    id, first_name, last_name, preferred_name, date_of_birth, diagnosis_stage, notes, room_number, kiosk_device_token, avatar_url
) VALUES (
    'a1111111-1111-1111-1111-111111111111',
    'Arthur',
    'Pendelton',
    'Artie',
    '1948-03-14',
    'Mild Alzheimer''s Stage 3',
    'Enjoys vintage classical jazz, gardening in Vermont, and 1960s road trips. Responds warmly to daughter Sarah''s voice.',
    'Room 204-B',
    'kiosk-device-artie-2026',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80'
) ON CONFLICT (id) DO NOTHING;

-- 2. Insert Timelines (Life Chapters)
INSERT INTO public.timelines (id, patient_id, title, description, era_start_year, era_end_year, display_order)
VALUES
    ('b1111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'Childhood in Vermont', 'Growing up on the family apple orchard in Burlington, Vermont.', 1948, 1966, 1),
    ('b2222222-2222-2222-2222-222222222222', 'a1111111-1111-1111-1111-111111111111', 'University & Early Architecture', 'Studying architecture in Boston and working on early historic restoration projects.', 1966, 1978, 2),
    ('b3333333-3333-3333-3333-333333333333', 'a1111111-1111-1111-1111-111111111111', 'Family Years & Fatherhood', 'Raising Sarah and family trips across New England and Lake Tahoe.', 1978, 2005, 3),
    ('b4444444-4444-4444-4444-444444444444', 'a1111111-1111-1111-1111-111111111111', 'Grandchildren & Quiet Days', 'Retirement years with granddaughter Maya and cottage gardening.', 2005, 2026, 4)
ON CONFLICT (id) DO NOTHING;

-- 3. Insert Entities (Loved Ones & Heirloom Objects)
INSERT INTO public.entities (id, patient_id, entity_type, name, relationship_label, biographical_summary, preferred_prompt_text)
VALUES
    ('c1111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'person_face', 'Sarah Jenkins', 'Daughter', 'Your daughter Sarah is an architect living in Boston. She visits you every Sunday with lemon loaf.', 'This is your loving daughter Sarah. She visits you every Sunday with your favorite warm lemon cake.'),
    ('c2222222-2222-2222-2222-222222222222', 'a1111111-1111-1111-1111-111111111111', 'person_face', 'Maya Jenkins', 'Granddaughter (Age 14)', 'Maya is Sarah''s daughter. She plays the cello and loves showing you her watercolor paintings.', 'Here is Maya, your 14-year-old granddaughter. She loves playing the cello for you.'),
    ('c3333333-3333-3333-3333-333333333333', 'a1111111-1111-1111-1111-111111111111', 'photograph_heirloom', '1954 Vintage Omega Seamaster', 'Heirloom Watch', 'A stainless steel vintage watch gifted to Arthur by his father on his 18th birthday.', 'This is your father''s 1954 Omega watch. He gave it to you when you were 18.')
ON CONFLICT (id) DO NOTHING;

-- Reference Images for Entities
INSERT INTO public.reference_images (id, entity_id, image_url, storage_path, is_primary_thumbnail)
VALUES
    ('d1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=600&q=80', 'entities/sarah_face.jpg', true),
    ('d2222222-2222-2222-2222-222222222222', 'c2222222-2222-2222-2222-222222222222', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=600&q=80', 'entities/maya_face.jpg', true),
    ('d3333333-3333-3333-3333-333333333333', 'c3333333-3333-3333-3333-333333333333', 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=600&q=80', 'entities/omega_watch.jpg', true)
ON CONFLICT (id) DO NOTHING;

-- 4. Insert Autobiographical Memories
INSERT INTO public.memory_items (
    id, patient_id, timeline_id, title, description, media_type, media_url, storage_path, audio_narration_url,
    narrative_caption, event_date, event_location, sentiment, is_featured, priority_weight, is_distressing, view_count
) VALUES
    (
        'e1111111-1111-1111-1111-111111111111',
        'a1111111-1111-1111-1111-111111111111',
        'b3333333-3333-3333-3333-333333333333',
        'Summer Fishing at Lake Tahoe',
        'Arthur and 6-year-old Sarah caught their first rainbow trout on the wooden dock under clear blue skies.',
        'photo',
        'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
        'memories/lake_tahoe_1974.jpg',
        'https://actions.google.com/sounds/v1/water/lake_waves_gentle.ogg',
        'Do you remember this warm morning at Lake Tahoe? Sarah was six years old and so proud of catching her first fish with you.',
        '1974-07-18',
        'Lake Tahoe, California',
        'joyful',
        true,
        9,
        false,
        14
    ),
    (
        'e2222222-2222-2222-2222-222222222222',
        'a1111111-1111-1111-1111-111111111111',
        'b3333333-3333-3333-3333-333333333333',
        'Sarah''s High School Graduation',
        'Sarah in her dark green graduation gown, smiling with Arthur outside the Burlington High auditorium.',
        'photo',
        'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1200&q=80',
        'memories/graduation_1982.jpg',
        'https://actions.google.com/sounds/v1/crowds/applause_medium.ogg',
        'Arthur, you were so radiant with pride at Sarah''s graduation day. She always says how much your support meant to her.',
        '1982-06-12',
        'Burlington, Vermont',
        'proud',
        true,
        8,
        false,
        9
    ),
    (
        'e3333333-3333-3333-3333-333333333333',
        'a1111111-1111-1111-1111-111111111111',
        'b1111111-1111-1111-1111-111111111111',
        'Autumn Harvest at the Orchard',
        'Vintage photo of Arthur picking McIntosh apples with his grandfather in the Vermont autumn sun.',
        'photo',
        'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80',
        'memories/apple_orchard_1962.jpg',
        null,
        'The sweet crisp smell of Vermont autumn apples. You climbed the wooden ladder to get the highest red apples.',
        '1962-10-04',
        'Grand Isle, Vermont',
        'nostalgic',
        false,
        5,
        false,
        6
    ),
    (
        'e4444444-4444-4444-4444-444444444444',
        'a1111111-1111-1111-1111-111111111111',
        'b4444444-4444-4444-4444-444444444444',
        'Maya Learning Cello in the Garden',
        'Maya practicing Bach suites on the cedar porch while Arthur listens with his afternoon cup of chamomile tea.',
        'photo',
        'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
        'memories/maya_cello_2018.jpg',
        'https://actions.google.com/sounds/v1/instruments/cello_solo_gentle.ogg',
        'Listen to this gentle cello melody. Maya loved practicing on the warm cedar porch just for you.',
        '2018-05-22',
        'Burlington Cottage Garden',
        'comforting',
        true,
        10,
        false,
        21
    )
ON CONFLICT (id) DO NOTHING;

-- 5. Link Entities to Memories
INSERT INTO public.entity_memories (entity_id, memory_id, significance_notes)
VALUES
    ('c1111111-1111-1111-1111-111111111111', 'e1111111-1111-1111-1111-111111111111', 'Sarah caught her first fish with her father Arthur.'),
    ('c1111111-1111-1111-1111-111111111111', 'e2222222-2222-2222-2222-222222222222', 'Sarah''s high school graduation.'),
    ('c2222222-2222-2222-2222-222222222222', 'e4444444-4444-4444-4444-444444444444', 'Granddaughter Maya performing on cello.')
ON CONFLICT (entity_id, memory_id) DO NOTHING;

-- 6. Insert Reminders (Daily Routines)
INSERT INTO public.reminders (id, patient_id, associated_memory_id, title, prompt_message, scheduled_time, recurrence_days, is_active)
VALUES
    ('f1111111-1111-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'e3333333-3333-3333-3333-333333333333', 'Morning Tea & Gentle Stroll', 'Good morning Arthur. Let''s enjoy a warm cup of Earl Grey and see what beautiful memories we have today.', '09:00:00', '{0,1,2,3,4,5,6}', true),
    ('f2222222-2222-2222-2222-222222222222', 'a1111111-1111-1111-1111-111111111111', 'e1111111-1111-1111-1111-111111111111', 'Afternoon Recall & Music Time', 'Good afternoon Artie. Would you like to hear Maya''s cello or look back at our trip to Lake Tahoe?', '14:30:00', '{0,1,2,3,4,5,6}', true),
    ('f3333333-3333-3333-3333-333333333333', 'a1111111-1111-1111-1111-111111111111', null, 'Evening Wind Down & Sarah Check-in', 'Time to relax in your favorite armchair. Sarah called earlier and sends all her love.', '19:00:00', '{0,1,2,3,4,5,6}', true)
ON CONFLICT (id) DO NOTHING;

-- 7. Insert Notifications (Unrecognized scans & check-ins)
INSERT INTO public.notifications (id, patient_id, title, message, priority, is_read, unrecognized_image_url)
VALUES
    ('11111111-aaaa-1111-1111-111111111111', 'a1111111-1111-1111-1111-111111111111', 'Unrecognized Visitor Detected', 'Kiosk camera detected a visitor not yet enrolled in the care circle. Would you like to tag this person?', 'normal', false, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80'),
    ('22222222-aaaa-2222-2222-222222222222', 'a1111111-1111-1111-1111-111111111111', 'High Engagement Alert', 'Arthur spent 12 calm minutes listening to Sarah''s graduation voice note with a positive engagement score.', 'low', true, null)
ON CONFLICT (id) DO NOTHING;

