ALTER TABLE stops ADD COLUMN deleted_at DATETIME(3) NULL;
CREATE INDEX stops_deleted_idx ON stops (deleted_at);
