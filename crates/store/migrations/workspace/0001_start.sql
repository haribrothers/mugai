-- Synced tables are written together with a row in `changes`, in one transaction.
CREATE TABLE people (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT NOT NULL,
  picture_hash TEXT,
  email TEXT,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'editor', 'viewer', 'guest')),
  joined_at INTEGER NOT NULL,
  seen_at INTEGER,
  left_at INTEGER,
  deleted_at INTEGER
) STRICT;

CREATE TABLE workspace_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL CHECK (json_valid(value)),
  deleted_at INTEGER
) STRICT;

CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT,
  summary TEXT NOT NULL DEFAULT '',
  cover TEXT CHECK (cover IS NULL OR json_valid(cover)),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('planned', 'active', 'paused', 'done')),
  start_on TEXT,
  target_on TEXT,
  lead_id TEXT,
  goal TEXT NOT NULL DEFAULT '',
  position TEXT NOT NULL,
  trashed_at INTEGER,
  trashed_by TEXT,
  deleted_at INTEGER
) STRICT;

CREATE TABLE folders (
  id TEXT PRIMARY KEY,
  project_id TEXT,
  parent_id TEXT,
  name TEXT NOT NULL,
  color TEXT,
  icon TEXT,
  position TEXT NOT NULL,
  deleted_at INTEGER
) STRICT;
CREATE INDEX folders_in ON folders (project_id, parent_id, position);

CREATE TABLE items (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('page', 'canvas', 'pad', 'table', 'issue', 'secret', 'runbook', 'voice', 'file', 'cards')),
  title TEXT NOT NULL DEFAULT '',
  icon TEXT,
  cover TEXT CHECK (cover IS NULL OR json_valid(cover)),
  project_id TEXT,
  folder_id TEXT,
  parent_id TEXT,
  position TEXT NOT NULL,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  updated_by TEXT NOT NULL,
  trashed_at INTEGER,
  trashed_by TEXT,
  deleted_at INTEGER
) STRICT;
CREATE INDEX items_in ON items (project_id, folder_id, parent_id, position);
CREATE INDEX items_of_type ON items (type, updated_at);
CREATE INDEX items_under ON items (parent_id) WHERE parent_id IS NOT NULL;

-- Long content. `id` is the item, the row or the shared text it belongs to.
CREATE TABLE docs (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('item', 'row', 'shared')),
  state BLOB NOT NULL,
  vector BLOB NOT NULL,
  epoch INTEGER NOT NULL DEFAULT 0,
  text TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL
) STRICT;

CREATE TABLE changes (
  device_id TEXT NOT NULL,
  seq INTEGER NOT NULL,
  clock TEXT NOT NULL,
  seen TEXT CHECK (seen IS NULL OR json_valid(seen)),
  person_id TEXT NOT NULL,
  "table" TEXT,
  row_id TEXT,
  field TEXT,
  value TEXT CHECK (value IS NULL OR json_valid(value)),
  doc_update BLOB,
  item_id TEXT,
  sent_at INTEGER,
  refused_at INTEGER,
  PRIMARY KEY (device_id, seq)
) STRICT, WITHOUT ROWID;
CREATE INDEX changes_by_clock ON changes (clock);

CREATE TABLE field_clocks (
  "table" TEXT NOT NULL,
  row_id TEXT NOT NULL,
  field TEXT NOT NULL,
  clock TEXT NOT NULL,
  device_id TEXT NOT NULL,
  PRIMARY KEY ("table", row_id, field)
) STRICT, WITHOUT ROWID;
