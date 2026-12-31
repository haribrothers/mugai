-- What belongs to this device. Never synced.
CREATE TABLE workspaces (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('personal', 'team')),
  style TEXT NOT NULL CHECK (style IN ('quiet', 'night', 'studio')),
  storage_kind TEXT NOT NULL CHECK (storage_kind IN ('local', 'icloud', 'drive', 'folder', 'server', 'cloud')),
  storage_address TEXT,
  path TEXT NOT NULL,
  position TEXT NOT NULL,
  opened_at INTEGER
) STRICT;

CREATE TABLE device_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL CHECK (json_valid(value))
) STRICT;
