-- Seed Data Development

INSERT INTO user_service.users (id, username, email, password_hash)
VALUES 
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'otaku_user', 'otaku@example.com', '$2a$10$7R.E.e11A2Z2z0R5vM9lUOaE9F2C7/E/0nJ3M9h3Y0Wk2h2M9O2G2'),
    ('b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'manga_reader', 'reader@example.com', '$2a$10$7R.E.e11A2Z2z0R5vM9lUOaE9F2C7/E/0nJ3M9h3Y0Wk2h2M9O2G2')
ON CONFLICT (email) DO NOTHING;

INSERT INTO tracker_service.trackers (user_id, media_type, mal_id, title, image_url, total, status, progress)
VALUES 
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'anime', 20, 'Naruto', 'https://cdn.myanimelist.net/images/anime/13/11403.jpg', 220, 'watching', 45),
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'anime', 5114, 'Fullmetal Alchemist: Brotherhood', 'https://cdn.myanimelist.net/images/anime/1221/91661.jpg', 64, 'completed', 64),
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'manga', 13, 'One Piece', 'https://cdn.myanimelist.net/images/manga/2/253146.jpg', 0, 'reading', 1080)
ON CONFLICT (user_id, media_type, mal_id) DO NOTHING;

INSERT INTO interaction_service.comments (id, user_id, username, media_type, mal_id, content, created_at, updated_at)
VALUES 
    ('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'otaku_user', 'anime', 20, 'Pertarungan Naruto vs Sasuke sangat legendaris!', NOW(), NOW()),
    ('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'manga_reader', 'manga', 13, 'Arc Wano adalah salah satu arc terbaik di One Piece!', NOW(), NOW())
ON CONFLICT (id) DO NOTHING;
