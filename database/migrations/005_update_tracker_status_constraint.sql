-- migrate:up

-- 1. Lepas constraint validasi status lama (format UPPERCASE)
ALTER TABLE tracker_service.trackers
DROP CONSTRAINT IF EXISTS chk_trackers_status_valid;

-- 2. Normalisasi menyeluruh data lama ke Canonical Lowercase (Sesuai Evaluasi Sprint 2 - Opsi 1)
UPDATE tracker_service.trackers
SET status = CASE
    -- Paused lama menjadi on_hold
    WHEN UPPER(status) IN ('PAUSED', 'ON_HOLD') THEN 'on_hold'
    -- Plan to watch / planned lama menjadi plan
    WHEN UPPER(status) IN ('PLAN_TO_WATCH', 'PLAN', 'PLANNED') THEN 'plan'
    -- Data manga yang sebelumnya terpaksa berstatus WATCHING kini dinormalisasi menjadi reading
    WHEN UPPER(status) = 'WATCHING' AND media_type = 'manga' THEN 'reading'
    -- Data anime watching tetap watching
    WHEN UPPER(status) = 'WATCHING' AND media_type = 'anime' THEN 'watching'
    -- Fallback aman untuk status lain (completed, dropped) ke lowercase murni
    ELSE LOWER(status)
END;

-- 3. Pasang check constraint baru: Full Canonical Lowercase
-- Menerima 6 status kanonikal ('plan', 'watching', 'reading', 'completed', 'on_hold', 'dropped')
-- serta 'plan_to_watch' sebagai toleransi aman backward-compatibility masa transisi
ALTER TABLE tracker_service.trackers
ADD CONSTRAINT chk_trackers_status_valid CHECK (
    status IN ('plan', 'watching', 'reading', 'completed', 'on_hold', 'dropped', 'plan_to_watch')
);

-- migrate:down

-- Prosedur Rollback: Kembalikan ke format UPPERCASE dan constraint awal (003)
ALTER TABLE tracker_service.trackers
DROP CONSTRAINT IF EXISTS chk_trackers_status_valid;

UPDATE tracker_service.trackers
SET status = CASE
    WHEN LOWER(status) = 'on_hold' THEN 'PAUSED'
    WHEN LOWER(status) = 'reading' THEN 'WATCHING'
    WHEN LOWER(status) IN ('plan', 'plan_to_watch') THEN 'PLAN_TO_WATCH'
    ELSE UPPER(status)
END;

ALTER TABLE tracker_service.trackers
ADD CONSTRAINT chk_trackers_status_valid CHECK (
    status IN ('PLAN_TO_WATCH', 'WATCHING', 'COMPLETED', 'DROPPED', 'PAUSED')
);
