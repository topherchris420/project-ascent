import { z } from 'zod';
import { reauthenticateDeletion } from './account-security';
import { HttpError } from './auth';
import { transaction, type DbTransaction } from './db';
import { assertRoomStorage, removeMemberRooms } from './rooms';
import type { Actor, Workspace } from './types';

export const deletionInput = z.strictObject({
  scope: z.enum(['workspace', 'account']),
  confirmation: z.string().max(270),
  password: z.string().min(1).max(1024),
  code: z.string().max(50).optional(),
});

async function revokeIdentity(tx: DbTransaction, actor: Actor) {
  // SQLite's older sessions and API keys do not cascade.
  await tx.query('DELETE FROM session_assurance WHERE hash IN (SELECT hash FROM sessions WHERE user_id=$1)', [
    actor.id,
  ]);
  await tx.query('DELETE FROM sessions WHERE user_id=$1', [actor.id]);
  await tx.query('DELETE FROM api_keys WHERE user_id=$1 AND tenant_id=$2', [actor.id, actor.tenantId]);
  await tx.query('DELETE FROM password_resets WHERE user_id=$1', [actor.id]);
  await tx.query('DELETE FROM auth_mail_outbox WHERE user_id=$1', [actor.id]);
  await tx.query('DELETE FROM account_security WHERE user_id=$1', [actor.id]);
  await tx.query('DELETE FROM room_memberships WHERE user_id=$1', [actor.id]);
  const removed = await tx.query('DELETE FROM users WHERE id=$1 AND tenant_id=$2 RETURNING id', [
    actor.id,
    actor.tenantId,
  ]);
  if (removed.length !== 1) throw new HttpError(409, 'Account changed. Sign in again.');
}

async function removeSoleWorkspace(tx: DbTransaction, actor: Actor, workspace: Workspace) {
  const tenant = actor.tenantId;
  if ((await tx.query('SELECT id FROM users WHERE tenant_id=$1 AND id<>$2', [tenant, actor.id])).length)
    throw new HttpError(409, 'Other members use this workspace. Contact the operator about transferring ownership.');
  const billing = workspace.platform?.billing;
  if (
    workspace.platform &&
    !(billing?.status === 'canceled' || (billing?.status === 'free' && !billing.subscriptionId))
  )
    throw new HttpError(409, 'Resolve your subscription with the operator before deleting this workspace.');
  // The owner lock prevents new rooms. Wait for ongoing uploads and grant
  // acceptance before removing the global reverse index and encrypted bytes.
  const rooms = await tx.query<{ owner_id: string }>(
    'SELECT owner_id FROM homeowner_rooms WHERE tenant_id=$1 ORDER BY id FOR UPDATE',
    [tenant],
  );
  if (rooms.some(room => room.owner_id !== actor.id)) throw new HttpError(409, 'Room ownership needs operator review.');
  await tx.query('DELETE FROM room_memberships WHERE tenant_id=$1', [tenant]);
  await tx.query('DELETE FROM homeowner_rooms WHERE tenant_id=$1 AND owner_id=$2', [tenant, actor.id]);
  await tx.query('DELETE FROM documents WHERE tenant_id=$1', [tenant]);
  await tx.query('DELETE FROM property_locations WHERE tenant_id=$1', [tenant]);
  await tx.query('DELETE FROM team_invitations WHERE tenant_id=$1', [tenant]);
  await tx.query('DELETE FROM billing_events WHERE tenant_id=$1', [tenant]);
  await tx.query('DELETE FROM workspaces WHERE tenant_id=$1', [tenant]);
}

/** Only call with the session-authenticated actor. No client-supplied target. */
export async function deleteOwnAccount(actor: Actor, sessionHash: string, input: z.infer<typeof deletionInput>) {
  if (process.env.ACCOUNT_DELETION_ENABLED !== 'true') throw new HttpError(403, 'Self-service deletion is disabled.');
  const owner = actor.role === 'owner';
  if (input.scope !== (owner ? 'workspace' : 'account') || input.confirmation !== 'DELETE ' + actor.email)
    throw new HttpError(400, 'Check the confirmation text and the signed-in account.');
  await transaction(actor.tenantId, async tx => {
    await assertRoomStorage(tx);
    // Same first lock as team changes, invitation redemption and billing.
    const [row] = await tx.query<{ data: Workspace | string }>(
      'SELECT data FROM workspaces WHERE tenant_id=$1 FOR UPDATE',
      [actor.tenantId],
    );
    if (!row) throw new HttpError(409, 'Workspace unavailable. Check your sign-in.');
    const [tenant] = await tx.query<{ deletion_hold: number }>(
      'SELECT deletion_hold FROM tenants WHERE id=$1 FOR UPDATE',
      [actor.tenantId],
    );
    if (tenant?.deletion_hold !== 0) throw new HttpError(409, 'Deletion is on hold. Contact the operator.');
    const [current] = await tx.query<{ role: string; email: string }>(
      'SELECT role,email FROM users WHERE id=$1 AND tenant_id=$2 FOR UPDATE',
      [actor.id, actor.tenantId],
    );
    if (current?.role !== actor.role || current.email !== actor.email)
      throw new HttpError(401, 'Account changed. Sign in again.');
    await reauthenticateDeletion(tx, actor, sessionHash, input.password, input.code ?? '');
    const workspace: Workspace = typeof row.data === 'string' ? JSON.parse(row.data) : row.data;
    if (owner) await removeSoleWorkspace(tx, actor, workspace);
    else {
      if (!(await tx.query("SELECT id FROM users WHERE tenant_id=$1 AND role='owner'", [actor.tenantId])).length)
        throw new HttpError(409, 'Workspace ownership needs operator review.');
      await removeMemberRooms(tx, actor, workspace);
      await tx.query('DELETE FROM team_invitations WHERE tenant_id=$1 AND email=$2', [actor.tenantId, actor.email]);
    }
    await revokeIdentity(tx, actor);
    if (owner) {
      const removed = await tx.query('DELETE FROM tenants WHERE id=$1 RETURNING id', [actor.tenantId]);
      if (removed.length !== 1) throw new HttpError(409, 'Workspace changed. Check your sign-in.');
    }
  });
}
