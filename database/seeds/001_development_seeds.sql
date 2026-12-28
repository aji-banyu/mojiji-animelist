-- =============================================================================
-- MOJIJI ANIMELIST - Seed Data Demo Lengkap & Idempoten (MJ-176)
-- =============================================================================
-- Cakupan:
--   1. user_service.users (akun demo non-pribadi + profil Sprint 2)
--   2. tracker_service.trackers (seluruh status kanonikal anime & manga)
--   3. tracker_service.tracker_activities (log historis aktivitas tracking)
--   4. interaction_service.comments (komentar akar & balasan berulir parent_id)
--   5. notification_service.reminders (status pending, sent, & cancelled)
--
-- Catatan:
--   - Seluruh akun memakai domain dummy @example.com (bebas data pribadi).
--   - Password demo tidak ditulis dalam bentuk plaintext; hanya hash bcrypt cost 10.
--   - Script bersifat idempoten dan aman dijalankan ulang tanpa menimbulkan duplikasi.
--   - Untuk mereset bersih data demo sebelum mengulang, jalankan reset_demo_seeds.sql.
-- =============================================================================

BEGIN;

-- 1. USER SERVICE: Akun demo & pembaruan profil aman (jika masih NULL)
INSERT INTO user_service.users (
    id,
    username,
    email,
    password_hash,
    display_name,
    bio,
    avatar_url,
    banner_url
)
SELECT
    v.id::uuid,
    v.username,
    v.email,
    v.password_hash,
    v.display_name,
    v.bio,
    v.avatar_url,
    v.banner_url
FROM (
    VALUES
        (
            'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
            'otaku_user',
            'otaku@example.com',
            '$2b$10$HXXg7v9KeSF4jN1IoBqkIevPZfqe9FUqLJAn6k6Scb4OL8IGrq73y',
            'Otaku Demo',
            'Akun demo utama untuk eksplorasi watchlist anime, komentar, dan pengingat rilis.',
            NULL::text,
            'preset:seigaiha'
        ),
        (
            'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
            'manga_reader',
            'reader@example.com',
            '$2b$10$HXXg7v9KeSF4jN1IoBqkIevPZfqe9FUqLJAn6k6Scb4OL8IGrq73y',
            'Manga Reader Demo',
            'Kolektor manga seinen & shonen dengan progres bacaan harian.',
            NULL::text,
            'preset:asanoha'
        ),
        (
            'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a03',
            'anime_critic',
            'critic@example.com',
            '$2b$10$HXXg7v9KeSF4jN1IoBqkIevPZfqe9FUqLJAn6k6Scb4OL8IGrq73y',
            'Anime Reviewer Demo',
            'Berbagi ulasan singkat dan diskusi episode mingguan di Mojiji.',
            NULL::text,
            'preset:cinema'
        )
) AS v(id, username, email, password_hash, display_name, bio, avatar_url, banner_url)
WHERE NOT EXISTS (
    SELECT 1
    FROM user_service.users u
    WHERE u.id = v.id::uuid
       OR LOWER(u.email) = LOWER(v.email)
       OR u.username = v.username
);

-- Lengkapi kolom profil untuk akun demo lama yang terlanjur dibuat sebelum migrasi 008
UPDATE user_service.users AS u
SET
    display_name = COALESCE(u.display_name, v.display_name),
    bio = COALESCE(u.bio, v.bio),
    banner_url = COALESCE(u.banner_url, v.banner_url)
FROM (
    VALUES
        (
            'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'::uuid,
            'Otaku Demo',
            'Akun demo utama untuk eksplorasi watchlist anime, komentar, dan pengingat rilis.',
            'preset:seigaiha'
        ),
        (
            'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22'::uuid,
            'Manga Reader Demo',
            'Kolektor manga seinen & shonen dengan progres bacaan harian.',
            'preset:asanoha'
        ),
        (
            'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a03'::uuid,
            'Anime Reviewer Demo',
            'Berbagi ulasan singkat dan diskusi episode mingguan di Mojiji.',
            'preset:cinema'
        )
) AS v(id, display_name, bio, banner_url)
WHERE u.id = v.id
  AND (u.display_name IS NULL OR u.bio IS NULL OR u.banner_url IS NULL);

-- 2. TRACKER SERVICE: Watchlist contoh (seluruh 6 status kanonikal lowercase)
INSERT INTO tracker_service.trackers (id, user_id, media_type, mal_id, title, image_url, total, status, progress)
SELECT
    v.id::uuid,
    v.user_id::uuid,
    v.media_type,
    v.mal_id,
    v.title,
    v.image_url,
    v.total,
    v.status,
    v.progress
FROM (
    VALUES
        ('e1000000-0000-4000-8000-000000000001', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'anime', 20, 'Naruto', 'https://cdn.myanimelist.net/images/anime/13/11403.jpg', 220, 'watching', 45),
        ('e1000000-0000-4000-8000-000000000002', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'anime', 5114, 'Fullmetal Alchemist: Brotherhood', 'https://cdn.myanimelist.net/images/anime/1221/91661.jpg', 64, 'completed', 64),
        ('e1000000-0000-4000-8000-000000000003', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'manga', 13, 'One Piece', 'https://cdn.myanimelist.net/images/manga/2/253146.jpg', 0, 'reading', 1080),
        ('e1000000-0000-4000-8000-000000000004', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'anime', 52991, 'Sousou no Frieren', 'https://cdn.myanimelist.net/images/anime/1015/138006.jpg', 28, 'plan', 0),
        ('e1000000-0000-4000-8000-000000000005', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'anime', 21, 'One Piece', 'https://cdn.myanimelist.net/images/anime/1244/138851.jpg', 0, 'on_hold', 1071),
        ('e1000000-0000-4000-8000-000000000006', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'anime', 1535, 'Death Note', 'https://cdn.myanimelist.net/images/anime/9/9453.jpg', 37, 'dropped', 12),
        ('e1000000-0000-4000-8000-000000000007', 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'manga', 2, 'Berserk', 'https://cdn.myanimelist.net/images/manga/1/157897.jpg', 0, 'reading', 364),
        ('e1000000-0000-4000-8000-000000000008', 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a03', 'anime', 52991, 'Sousou no Frieren', 'https://cdn.myanimelist.net/images/anime/1015/138006.jpg', 28, 'completed', 28)
) AS v(id, user_id, media_type, mal_id, title, image_url, total, status, progress)
WHERE EXISTS (
    SELECT 1 FROM user_service.users u WHERE u.id = v.user_id::uuid
)
AND NOT EXISTS (
    SELECT 1
    FROM tracker_service.trackers t
    WHERE t.id = v.id::uuid
       OR (t.user_id = v.user_id::uuid AND t.media_type = v.media_type AND t.mal_id = v.mal_id)
);

-- 3. TRACKER SERVICE: Riwayat aktivitas tracking contoh (migrasi 008)
INSERT INTO tracker_service.tracker_activities (
    id,
    user_id,
    tracker_id,
    media_type,
    mal_id,
    title,
    image_url,
    action_type,
    status,
    previous_status,
    progress,
    previous_progress,
    total,
    created_at
)
SELECT
    v.id::uuid,
    t.user_id,
    t.id,
    t.media_type,
    t.mal_id,
    t.title,
    t.image_url,
    v.action_type,
    v.status,
    v.previous_status,
    v.progress,
    v.previous_progress,
    t.total,
    v.created_at
FROM (
    VALUES
        ('f1000000-0000-4000-8000-000000000001', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'anime', 20, 'progress_incremented', 'watching', 'watching', 45, 44, NOW() - INTERVAL '3 hours'),
        ('f1000000-0000-4000-8000-000000000002', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'anime', 5114, 'completed', 'completed', 'watching', 64, 63, NOW() - INTERVAL '1 day'),
        ('f1000000-0000-4000-8000-000000000003', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'anime', 52991, 'added', 'plan', NULL, 0, NULL, NOW() - INTERVAL '2 days'),
        ('f1000000-0000-4000-8000-000000000004', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'anime', 21, 'status_changed', 'on_hold', 'watching', 1071, 1071, NOW() - INTERVAL '4 days'),
        ('f1000000-0000-4000-8000-000000000005', 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'manga', 2, 'progress_incremented', 'reading', 'reading', 364, 363, NOW() - INTERVAL '6 hours')
) AS v(id, user_id, media_type, mal_id, action_type, status, previous_status, progress, previous_progress, created_at)
INNER JOIN tracker_service.trackers t
    ON t.user_id = v.user_id::uuid
   AND t.media_type = v.media_type
   AND t.mal_id = v.mal_id
ON CONFLICT (id) DO NOTHING;

-- 4. INTERACTION SERVICE: Komentar akar (parent_id NULL)
INSERT INTO interaction_service.comments (id, user_id, username, media_type, mal_id, parent_id, content, created_at, updated_at)
VALUES
    ('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'otaku_user', 'anime', 20, NULL, 'Pertarungan Naruto vs Sasuke sangat legendaris!', NOW() - INTERVAL '3 days', NOW() - INTERVAL '3 days'),
    ('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'manga_reader', 'manga', 13, NULL, 'Arc Wano adalah salah satu arc terbaik di One Piece!', NOW() - INTERVAL '2 days', NOW() - INTERVAL '2 days'),
    ('e3000000-0000-4000-8000-000000000001', 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a03', 'anime_critic', 'anime', 5114, NULL, 'Pacing cerita dan akhir Fullmetal Alchemist: Brotherhood sangat solid dari awal sampai tamat.', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
    ('e3000000-0000-4000-8000-000000000002', 'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a03', 'anime_critic', 'anime', 52991, NULL, 'Visual dan scoring musik Frieren terasa sangat tenang sekaligus emosional.', NOW() - INTERVAL '12 hours', NOW() - INTERVAL '12 hours')
ON CONFLICT (id) DO NOTHING;

-- 5. INTERACTION SERVICE: Balasan komentar (parent_id terhubung ke komentar akar)
INSERT INTO interaction_service.comments (id, user_id, username, media_type, mal_id, parent_id, content, created_at, updated_at)
SELECT
    v.id::uuid,
    v.user_id::uuid,
    v.username,
    v.media_type,
    v.mal_id,
    v.parent_id::uuid,
    v.content,
    v.created_at,
    v.updated_at
FROM (
    VALUES
        (
            'e3000000-0000-4000-8000-000000000003',
            'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a03',
            'anime_critic',
            'anime',
            20,
            'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33',
            'Setuju, koreografi pertarungan di Valley of the End tetap ikonik sampai sekarang.',
            NOW() - INTERVAL '2 days',
            NOW() - INTERVAL '2 days'
        ),
        (
            'e3000000-0000-4000-8000-000000000004',
            'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
            'otaku_user',
            'manga',
            13,
            'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44',
            'Pertarungan di atap Onigashima benar-benar memuncak di bagian akhir arc.',
            NOW() - INTERVAL '1 day',
            NOW() - INTERVAL '1 day'
        )
) AS v(id, user_id, username, media_type, mal_id, parent_id, content, created_at, updated_at)
WHERE EXISTS (
    SELECT 1 FROM interaction_service.comments p WHERE p.id = v.parent_id::uuid
)
ON CONFLICT (id) DO NOTHING;

-- 6. NOTIFICATION SERVICE: Jadwal pengingat manual contoh (pending, sent, cancelled)
INSERT INTO notification_service.reminders (id, user_id, media_type, mal_id, title, message, remind_at, status, sent_at, created_at, updated_at)
VALUES
    ('a2000000-0000-4000-8000-000000000001', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'anime', 52991, 'Sousou no Frieren', 'Mulai tonton episode 1 akhir pekan ini', NOW() + INTERVAL '3 days', 'pending', NULL, NOW(), NOW()),
    ('a2000000-0000-4000-8000-000000000002', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'anime', 20, 'Naruto', 'Lanjutkan episode 46 di tracker', NOW() + INTERVAL '7 days', 'pending', NULL, NOW(), NOW()),
    ('a2000000-0000-4000-8000-000000000003', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'anime', 5114, 'Fullmetal Alchemist: Brotherhood', 'Marathon episode terakhir sampai tamat', NOW() - INTERVAL '2 days', 'sent', NOW() - INTERVAL '2 days', NOW() - INTERVAL '3 days', NOW() - INTERVAL '2 days'),
    ('a2000000-0000-4000-8000-000000000004', 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'manga', 13, 'One Piece', 'Cek chapter terbaru minggu ini', NOW() + INTERVAL '1 day', 'cancelled', NULL, NOW() - INTERVAL '1 day', NOW())
ON CONFLICT (id) DO NOTHING;

COMMIT;
