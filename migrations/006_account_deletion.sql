-- Additive. Existing encrypted mail has no trustworthy account ID. Do not
-- decrypt the queue or guess from an email address during migration.
ALTER TABLE tenants ADD COLUMN deletion_hold integer NOT NULL DEFAULT 0 CHECK (deletion_hold IN (0,1));
ALTER TABLE auth_mail_outbox ADD COLUMN user_id text REFERENCES users(id) ON DELETE CASCADE;
CREATE INDEX auth_mail_by_user ON auth_mail_outbox(user_id);
CREATE INDEX memberships_by_room ON room_memberships(tenant_id,room_id);
CREATE INDEX sessions_by_user ON sessions(user_id);
CREATE INDEX resets_by_user ON password_resets(user_id);
