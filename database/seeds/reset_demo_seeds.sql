-- =============================================================================
-- MOJIJI ANIMELIST - Reset Terfokus Data Demo Seed (MJ-176)
-- =============================================================================
-- Menghapus HANYA baris data yang berasal dari 3 akun demo pada
-- 001_development_seeds.sql tanpa menyentuh data pengguna atau QA lain.
-- Setelah menjalankan file ini, jalankan kembali 001_development_seeds.sql
-- untuk mengembalikan state demo bersih.
-- =============================================================================

BEGIN;

-- 1. Notification Service (reminders & push_subscriptions milik akun demo)
DELETE FROM notification_service.reminders
WHERE user_id IN (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'::uuid,
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22'::uuid,
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a03'::uuid
);

DELETE FROM notification_service.push_subscriptions
WHERE user_id IN (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'::uuid,
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22'::uuid,
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a03'::uuid
);

-- 2. Interaction Service (balasan dulu lalu komentar akar milik akun demo)
DELETE FROM interaction_service.comments
WHERE user_id IN (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'::uuid,
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22'::uuid,
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a03'::uuid
)
AND parent_id IS NOT NULL;

DELETE FROM interaction_service.comments
WHERE user_id IN (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'::uuid,
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22'::uuid,
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a03'::uuid
);

-- 3. Tracker Service (riwayat aktivitas lalu watchlist milik akun demo)
DELETE FROM tracker_service.tracker_activities
WHERE user_id IN (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'::uuid,
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22'::uuid,
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a03'::uuid
);

DELETE FROM tracker_service.trackers
WHERE user_id IN (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'::uuid,
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22'::uuid,
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a03'::uuid
);

-- 4. User Service (user_media ikut terhapus via ON DELETE CASCADE)
DELETE FROM user_service.users
WHERE id IN (
    'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11'::uuid,
    'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22'::uuid,
    'c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a03'::uuid
);

COMMIT;
