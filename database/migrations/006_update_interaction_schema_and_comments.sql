-- migrate:up

-- 1. Seragamkan schema interaction_svc -> interaction_service secara aman
CREATE SCHEMA IF NOT EXISTS interaction_service;

DO $$
BEGIN
    IF to_regclass('interaction_svc.comments') IS NOT NULL
       AND to_regclass('interaction_service.comments') IS NULL THEN
        ALTER TABLE interaction_svc.comments SET SCHEMA interaction_service;
    ELSIF to_regclass('interaction_svc.comments') IS NOT NULL
       AND to_regclass('interaction_service.comments') IS NOT NULL THEN
        INSERT INTO interaction_service.comments (id, user_id, username, media_type, mal_id, content, created_at)
        SELECT id, user_id, username, media_type, mal_id, content, created_at
        FROM interaction_svc.comments
        ON CONFLICT (id) DO NOTHING;
        DROP TABLE interaction_svc.comments;
    END IF;
END
$$;

DROP SCHEMA IF EXISTS interaction_svc;

-- Pastikan indeks utama daftar komentar per judul tetap ada di kedua skenario migrasi (IF maupun ELSIF)
CREATE INDEX IF NOT EXISTS idx_comments_media_mal_created
ON interaction_service.comments (media_type, mal_id, created_at DESC);

-- 2. Tambahkan kolom updated_at berstandar TIMESTAMPTZ pada tabel comments
ALTER TABLE interaction_service.comments
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- 3. Tambahkan index user_id untuk optimalisasi pencarian riwayat ulasan per pengguna
CREATE INDEX IF NOT EXISTS idx_comments_user_id
ON interaction_service.comments (user_id);

-- 4. Fungsi & Trigger otomatis untuk memperbarui nilai updated_at saat terjadi modifikasi komentar
CREATE OR REPLACE FUNCTION interaction_service.set_comments_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_comments_set_updated_at ON interaction_service.comments;

CREATE TRIGGER trg_comments_set_updated_at
BEFORE UPDATE ON interaction_service.comments
FOR EACH ROW
EXECUTE FUNCTION interaction_service.set_comments_updated_at();

-- migrate:down

-- Prosedur Rollback
DROP TRIGGER IF EXISTS trg_comments_set_updated_at ON interaction_service.comments;
DROP FUNCTION IF EXISTS interaction_service.set_comments_updated_at();

DROP INDEX IF EXISTS interaction_service.idx_comments_user_id;

ALTER TABLE interaction_service.comments
DROP COLUMN IF EXISTS updated_at;

CREATE SCHEMA IF NOT EXISTS interaction_svc;

DO $$
BEGIN
    IF to_regclass('interaction_service.comments') IS NOT NULL
       AND to_regclass('interaction_svc.comments') IS NULL THEN
        ALTER TABLE interaction_service.comments SET SCHEMA interaction_svc;
    END IF;
END
$$;

DROP SCHEMA IF EXISTS interaction_service;
