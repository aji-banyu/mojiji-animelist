-- migrate:up

-- 1. Tambah kolom profil kustom pada tabel user_service.users (display_name, bio, avatar_url, banner_url)
-- Gambar disimpan sebagai URL media server (/api/users/media/:id) atau preset grafis, bukan Base64 di localStorage.
ALTER TABLE user_service.users
    ADD COLUMN IF NOT EXISTS display_name VARCHAR(50),
    ADD COLUMN IF NOT EXISTS bio VARCHAR(160),
    ADD COLUMN IF NOT EXISTS avatar_url TEXT,
    ADD COLUMN IF NOT EXISTS banner_url TEXT;

-- 2. Tabel penyimpanan biner gambar profil (avatar & banner) di PostgreSQL
CREATE TABLE IF NOT EXISTS user_service.user_media (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES user_service.users(id) ON DELETE CASCADE,
    kind VARCHAR(20) NOT NULL CHECK (kind IN ('avatar', 'banner')),
    mime_type VARCHAR(50) NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
    data BYTEA NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_user_media_user_kind
    ON user_service.user_media (user_id, kind);

-- 3. Buat tabel log historis aktivitas tracking pada schema tracker_service
CREATE TABLE IF NOT EXISTS tracker_service.tracker_activities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    tracker_id UUID,
    media_type VARCHAR(20) NOT NULL CHECK (media_type IN ('anime', 'manga')),
    mal_id INT NOT NULL,
    title VARCHAR(255) NOT NULL,
    image_url TEXT,
    action_type VARCHAR(40) NOT NULL CHECK (
        action_type IN (
            'added',
            'progress_incremented',
            'progress_updated',
            'status_changed',
            'completed',
            'deleted'
        )
    ),
    status VARCHAR(50) NOT NULL,
    previous_status VARCHAR(50),
    progress INT NOT NULL DEFAULT 0,
    previous_progress INT,
    total INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_tracker_activities_user_created
    ON tracker_service.tracker_activities (user_id, created_at DESC);

-- 4. Tambah dukungan balasan komentar (parent_id) pada interaction_service.comments
ALTER TABLE interaction_service.comments
    ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES interaction_service.comments(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_comments_parent_id
    ON interaction_service.comments (parent_id);

-- migrate:down

DROP INDEX IF EXISTS interaction_service.idx_comments_parent_id;
ALTER TABLE interaction_service.comments
    DROP COLUMN IF EXISTS parent_id;

DROP INDEX IF EXISTS tracker_service.idx_tracker_activities_user_created;
DROP TABLE IF EXISTS tracker_service.tracker_activities;

DROP INDEX IF EXISTS user_service.idx_user_media_user_kind;
DROP TABLE IF EXISTS user_service.user_media;

ALTER TABLE user_service.users
    DROP COLUMN IF EXISTS banner_url,
    DROP COLUMN IF EXISTS avatar_url,
    DROP COLUMN IF EXISTS bio,
    DROP COLUMN IF EXISTS display_name;
