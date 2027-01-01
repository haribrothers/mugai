CREATE TABLE table_columns (
  id TEXT PRIMARY KEY,
  table_id TEXT NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('text', 'number', 'select', 'date', 'checkbox', 'person', 'url', 'formula', 'ai', 'relation', 'rollup')),
  config TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(config)),
  position TEXT NOT NULL,
  width INTEGER,
  deleted_at INTEGER
) STRICT;
CREATE INDEX table_columns_of ON table_columns (table_id, position);

CREATE TABLE table_rows (
  id TEXT PRIMARY KEY,
  table_id TEXT NOT NULL,
  position TEXT NOT NULL,
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  trashed_at INTEGER,
  trashed_by TEXT,
  deleted_at INTEGER
) STRICT;
CREATE INDEX table_rows_of ON table_rows (table_id, position);

CREATE TABLE table_cells (
  row_id TEXT NOT NULL,
  column_id TEXT NOT NULL,
  value TEXT CHECK (value IS NULL OR json_valid(value)),
  by_hand INTEGER NOT NULL DEFAULT 1,
  deleted_at INTEGER,
  PRIMARY KEY (row_id, column_id)
) STRICT, WITHOUT ROWID;

CREATE TABLE project_statuses (
  id TEXT PRIMARY KEY,
  project_id TEXT,
  name TEXT NOT NULL,
  "group" TEXT NOT NULL CHECK ("group" IN ('triage', 'backlog', 'unstarted', 'started', 'completed', 'cancelled')),
  color TEXT NOT NULL,
  position TEXT NOT NULL,
  moved_to TEXT,
  deleted_at INTEGER
) STRICT;

CREATE TABLE issues (
  item_id TEXT PRIMARY KEY,
  number INTEGER NOT NULL,
  old_keys TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(old_keys)),
  status_id TEXT NOT NULL,
  priority INTEGER NOT NULL DEFAULT 0 CHECK (priority BETWEEN 0 AND 4),
  assignee_id TEXT,
  start_on TEXT,
  due_on TEXT,
  estimate INTEGER,
  cycle_id TEXT,
  milestone_id TEXT,
  parent_issue_id TEXT,
  same_as_id TEXT,
  later_on TEXT,
  repeat TEXT CHECK (repeat IS NULL OR json_valid(repeat)),
  repeat_of_id TEXT,
  finished_at INTEGER,
  deleted_at INTEGER
) STRICT;
CREATE INDEX issues_with_status ON issues (status_id);

-- The bytes are in files/<hash>.
CREATE TABLE files (
  id TEXT PRIMARY KEY,
  item_id TEXT,
  name TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  hash TEXT NOT NULL,
  seconds REAL,
  peaks TEXT CHECK (peaks IS NULL OR json_valid(peaks)),
  deleted_at INTEGER
) STRICT;
