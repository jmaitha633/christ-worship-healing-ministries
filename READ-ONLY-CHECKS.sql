-- SAFE, READ-ONLY D1 INSPECTION ONLY. These statements do not modify data.
SELECT name, type, sql
FROM sqlite_master
WHERE type IN ('table', 'index')
  AND name NOT LIKE 'sqlite_%'
ORDER BY type, name;

PRAGMA table_info(cw_events);
PRAGMA table_info(cw_announcements);
PRAGMA table_info(cw_media);
PRAGMA table_info(cw_settings);
PRAGMA table_info(cw_verses);
PRAGMA table_info(cw_prayer_requests);
PRAGMA table_info(cw_members);
PRAGMA table_info(cw_admin_sessions);

SELECT 'cw_events' AS table_name, COUNT(*) AS row_count FROM cw_events
UNION ALL SELECT 'cw_announcements', COUNT(*) FROM cw_announcements
UNION ALL SELECT 'cw_media', COUNT(*) FROM cw_media
UNION ALL SELECT 'cw_settings', COUNT(*) FROM cw_settings
UNION ALL SELECT 'cw_verses', COUNT(*) FROM cw_verses
UNION ALL SELECT 'cw_prayer_requests', COUNT(*) FROM cw_prayer_requests
UNION ALL SELECT 'cw_members', COUNT(*) FROM cw_members
UNION ALL SELECT 'cw_admin_sessions', COUNT(*) FROM cw_admin_sessions;
