-- Archived original optional media metadata migration from the inspected repository.
CREATE TABLE IF NOT EXISTS media_assets (id INTEGER PRIMARY KEY AUTOINCREMENT,public_id TEXT NOT NULL UNIQUE,secure_url TEXT NOT NULL,resource_type TEXT NOT NULL,format TEXT,bytes INTEGER,title TEXT,description TEXT,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
