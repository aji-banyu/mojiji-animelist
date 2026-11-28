-- migrate:up
CREATE SCHEMA IF NOT EXISTS notification_service;

CREATE TABLE IF NOT EXISTS notification_service.reminders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    media_type TEXT NOT NULL CHECK (media_type IN ('anime', 'manga')),
    mal_id INT NOT NULL CHECK (mal_id > 0),
    title TEXT NOT NULL CHECK (char_length(btrim(title)) > 0),
    message TEXT NOT NULL CHECK (char_length(btrim(message)) > 0),
    remind_at TIMESTAMPTZ NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (
        status IN ('pending', 'sent', 'cancelled', 'failed')
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS notification_service.push_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    endpoint TEXT NOT NULL UNIQUE CHECK (char_length(btrim(endpoint)) > 0),
    p256dh TEXT NOT NULL CHECK (char_length(btrim(p256dh)) > 0),
    auth TEXT NOT NULL CHECK (char_length(btrim(auth)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reminders_status_remind_at
    ON notification_service.reminders (status, remind_at);

CREATE INDEX IF NOT EXISTS idx_reminders_user_id
    ON notification_service.reminders (user_id);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user_id
    ON notification_service.push_subscriptions (user_id);

-- migrate:down
DROP INDEX IF EXISTS notification_service.idx_push_subscriptions_user_id;
DROP INDEX IF EXISTS notification_service.idx_reminders_user_id;
DROP INDEX IF EXISTS notification_service.idx_reminders_status_remind_at;
DROP TABLE IF EXISTS notification_service.push_subscriptions;
DROP TABLE IF EXISTS notification_service.reminders;
DROP SCHEMA IF EXISTS notification_service;