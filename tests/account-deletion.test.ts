import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { TOTP, Secret } from 'otpauth';
import { POST } from '../src/app/api/account/delete/route';
import { authenticate, createSession, digest, login, register, sessionCookie } from '../src/lib/auth';
import { beginMfa, enableMfa, requestPasswordReset, resetPassword } from '../src/lib/account-security';
import { closeDatabase, getWorkspace, mutateWorkspace, readDocument, storeDocument, transaction } from '../src/lib/db';
import { acceptInvitation, ensurePlatform, inviteMember } from '../src/lib/platform';
import {
  acceptGrant,
  createGrant,
  createRoom,
  getRoom,
  listGrants,
  roomAudit,
  uploadRoomDocument,
} from '../src/lib/rooms';
import type { Actor } from '../src/lib/types';

const dir = mkdtempSync(join(tmpdir(), 'ascent-synthetic-'));
const origin = 'http://localhost:3040';
const password = 'only synthetic credentials';
delete process.env.DATABASE_URL;
Object.assign(process.env, {
  SQLITE_PATH: join(dir, 'test.sqlite'),
  ACCOUNT_DELETION_ENABLED: 'true',
  PLAN_FREE_SEATS: '4',
  APP_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  APP_ORIGIN: origin,
  RESEND_API_KEY: 'mock-only',
  AUTH_MAIL_FROM: 'synthetic@example.invalid',
});
after(async () => {
  await closeDatabase();
  rmSync(dir, { recursive: true, force: true });
});
const email = () => randomUUID() + '@example.test';
const account = () => register({ name: 'Synthetic owner', email: email(), password });
type Session = Awaited<ReturnType<typeof account>>;
const request = (session: Session, fields: Record<string, unknown> = {}, headers: Record<string, string> = {}) =>
  new Request(origin + '/api/account/delete', {
    method: 'POST',
    headers: { origin, 'content-type': 'application/json', cookie: sessionCookie(session.token), ...headers },
    body: JSON.stringify({
      password,
      confirmation: 'DELETE ' + session.user.email,
      scope: session.user.role === 'owner' ? 'workspace' : 'account',
      ...fields,
    }),
  });
const rows = (sql: string, ...args: string[]) => transaction(null, tx => tx.query(sql, args));
async function room(actor: Actor) {
  const { id } = await createRoom(actor, { propertyKey: 'dc:1234', address: '1 Synthetic St' });
  const { document } = await uploadRoomDocument(
    actor,
    id,
    { name: 'file.txt', type: 'text/plain', bytes: Buffer.from('private test') },
    'documents',
  );
  return { id, file: document.id };
}
async function share(owner: Actor, id: string, recipient: Actor) {
  const { token } = await createGrant(owner, id, {
    email: recipient.email,
    role: 'agent',
    permissions: { sections: ['documents'], documents: 'all', download: true, addNotes: false },
    accessDays: 30,
  });
  await acceptGrant(recipient, { token });
  return token;
}

test('a pre-006 SQLite queue upgrades in place without opening or attributing old ciphertext', async () => {
  const legacy = new DatabaseSync(process.env.SQLITE_PATH!);
  legacy.exec(`CREATE TABLE tenants(id TEXT PRIMARY KEY,created_at TEXT NOT NULL);
  CREATE TABLE auth_mail_outbox(id TEXT PRIMARY KEY,payload TEXT NOT NULL,created_at TEXT NOT NULL,expires_at TEXT NOT NULL);
  INSERT INTO auth_mail_outbox VALUES('legacy','opaque','2020','2999');`);
  legacy.close();
  for (let i = 0; i < 2; i++) {
    assert.equal((await rows("SELECT id FROM auth_mail_outbox WHERE id='legacy' AND user_id IS NULL")).length, 1);
    await closeDatabase();
  }
});

test('disabled deletion keeps password recovery working before migration 006', async () => {
  const a = await account();
  delete process.env.ACCOUNT_DELETION_ENABLED;
  try {
    await rows('DROP INDEX auth_mail_by_user');
    await rows('ALTER TABLE auth_mail_outbox DROP COLUMN user_id');
    const before = await rows('SELECT id FROM auth_mail_outbox');
    await requestPasswordReset(a.user.email);
    assert.equal((await rows('SELECT id FROM auth_mail_outbox')).length, before.length + 1);
    assert.equal((await POST(request(a))).status, 403);
  } finally {
    process.env.ACCOUNT_DELETION_ENABLED = 'true';
    await closeDatabase();
  }
});

test('only a live same-origin cookie with exact self confirmation, scope and password is accepted', async () => {
  const a = await account();
  for (const [headers, status] of [
    [{ origin: 'https://other.example' }, 403],
    [{ origin: '' }, 403],
    [{ 'sec-fetch-site': 'cross-site' }, 403],
    [{ cookie: '' }, 401],
    [{ 'content-type': 'text/plain' }, 415],
  ] as const)
    assert.equal((await POST(request(a, {}, headers))).status, status);
  for (const fields of [{ userId: randomUUID() }, { confirmation: 'DELETE' }, { scope: 'account' }])
    assert.equal((await POST(request(a, fields))).status, 400);
  assert.equal((await POST(request(a, { password: 'wrong' }))).status, 401);
  process.env.ACCOUNT_DELETION_ENABLED = 'false';
  try {
    assert.equal((await POST(request(a))).status, 403);
  } finally {
    process.env.ACCOUNT_DELETION_ENABLED = 'true';
  }
  assert.equal((await POST(request(a))).status, 429);
  assert.equal((await authenticate(request(a))).id, a.user.id);
  await rows("UPDATE sessions SET expires_at='2001-01-01' WHERE user_id=$1", a.user.id);
  assert.equal((await POST(request(a))).status, 401);
});

test('holds, unresolved billing and demo accounts block deletion', async () => {
  const a = await account();
  await rows('UPDATE tenants SET deletion_hold=1 WHERE id=$1', a.user.tenantId);
  assert.equal((await POST(request(a))).status, 409);
  await rows('UPDATE tenants SET deletion_hold=0 WHERE id=$1', a.user.tenantId);
  await mutateWorkspace(a.user, ws => {
    ensurePlatform(ws).billing.status = 'past_due';
  });
  assert.equal((await POST(request(a))).status, 409);
  assert.equal((await authenticate(request(a))).id, a.user.id);
  const demo = await register({ name: 'Synthetic demo', email: email(), password, seed: 'demo' });
  assert.equal((await POST(request(demo))).status, 403);
});

test('the sole owner removes files, shared rooms, credentials and linked mail without affecting another tenant', async () => {
  const a = await account(),
    b = await account();
  const otherSession = await login(a.user.email, password);
  const own = await room(a.user),
    kept = await room(b.user);
  await share(a.user, own.id, b.user);
  const accepted = await share(b.user, kept.id, a.user);
  const pending = await createGrant(b.user, kept.id, {
    email: a.user.email,
    role: 'agent',
    permissions: { sections: ['documents'], documents: 'all', download: false, addNotes: false },
    accessDays: 7,
  });
  const before = await roomAudit(b.user, kept.id);
  const tenant = a.user.tenantId;
  const reset = randomBytes(32).toString('base64url');
  await requestPasswordReset(a.user.email);
  await requestPasswordReset(b.user.email);
  await inviteMember(a.user, { role: 'viewer', email: email() });
  await transaction(tenant, async tx => {
    await storeDocument(tx, tenant, 'workspace-file', Buffer.from('workspace test'));
    await tx.query("INSERT INTO property_locations VALUES($1,'test',1,2)", [tenant]);
    await tx.query("INSERT INTO billing_events VALUES('test',$1,'2020')", [tenant]);
    await tx.query("INSERT INTO password_resets VALUES($1,$2,'2999')", [digest(reset), a.user.id]);
    await tx.query("INSERT INTO api_keys VALUES('test',$1,$2,'mock','opaque','[]','2020','2999',NULL)", [
      tenant,
      a.user.id,
    ]);
  });
  assert.equal((await rows('SELECT id FROM documents WHERE tenant_id=$1 AND encrypted=1', tenant)).length, 2);
  const response = await POST(request(a));
  assert.equal(response.status, 200);
  assert.match(response.headers.get('set-cookie')!, /Max-Age=0/);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  for (const table of [
    'workspaces',
    'users',
    'api_keys',
    'billing_events',
    'team_invitations',
    'property_locations',
    'documents',
    'homeowner_rooms',
    'room_events',
    'room_grants',
    'room_memberships',
  ])
    assert.equal((await rows('SELECT * FROM ' + table + ' WHERE tenant_id=$1', tenant)).length, 0, table);
  for (const table of ['account_security', 'sessions', 'password_resets', 'auth_mail_outbox', 'room_memberships'])
    assert.equal((await rows('SELECT * FROM ' + table + ' WHERE user_id=$1', a.user.id)).length, 0, table);
  assert.equal((await rows('SELECT id FROM tenants WHERE id=$1', tenant)).length, 0);
  assert.equal((await POST(request(a))).status, 401);
  await assert.rejects(authenticate(request(otherSession)), /expired/);
  await assert.rejects(resetPassword(reset, password), /invalid/);
  await assert.rejects(login(a.user.email, password), /incorrect/);
  assert.equal((await authenticate(request(b))).id, b.user.id);
  assert.equal((await rows('SELECT id FROM auth_mail_outbox WHERE user_id=$1', b.user.id)).length, 1);
  assert.equal((await readDocument(b.user.tenantId, kept.file))?.toString(), 'private test');
  assert.deepEqual(await roomAudit(b.user, kept.id), before);
  assert.equal((await listGrants(b.user, kept.id))[0].status, 'revoked');
  await assert.rejects(getRoom(b.user, own.id), /not found/);
  const replacement = await register({ name: 'Synthetic replacement', email: a.user.email, password });
  await assert.rejects(getRoom(replacement.user, kept.id), /not found/);
  await assert.rejects(acceptGrant(replacement.user, { token: accepted }), /already used/);
  await assert.rejects(acceptGrant(replacement.user, { token: pending.token }), /previous account/);
});

test('owner with a team is blocked. A departing agent removes only personal rooms and identity', async () => {
  const owner = await account(),
    peer = await account();
  const token = await inviteMember(owner.user, { email: email(), role: 'agent' });
  const member = await acceptInvitation({ token: token.token, name: 'Synthetic member', password });
  const tenant = owner.user.tenantId;
  const own = await room(member.user),
    kept = await room(owner.user);
  await share(member.user, own.id, peer.user);
  await share(owner.user, kept.id, member.user);
  await transaction(tenant, tx => storeDocument(tx, tenant, 'team', Buffer.from('keep')));
  const before = await getWorkspace(tenant);
  assert.equal((await POST(request(owner))).status, 409);
  assert.equal((await POST(request(member))).status, 200);
  await assert.rejects(authenticate(request(member)), /expired/);
  assert.equal((await authenticate(request(owner))).id, owner.user.id);
  assert.deepEqual(await getWorkspace(tenant), before);
  assert.equal(await readDocument(tenant, own.file), null);
  assert.equal((await readDocument(tenant, kept.file))?.toString(), 'private test');
  assert.equal((await readDocument(tenant, 'team'))?.toString(), 'keep');
  assert.equal((await listGrants(owner.user, kept.id))[0].status, 'revoked');
  assert.equal((await roomAudit(owner.user, kept.id)).verified, true);
  assert.equal((await rows('SELECT * FROM room_memberships WHERE room_id=$1', own.id)).length, 0);
  assert.equal((await rows('SELECT * FROM team_invitations WHERE id=$1', token.id)).length, 0);
});

test('viewer without a security row can leave a team, and a damaged room stops member deletion safely', async () => {
  const owner = await account();
  const invite = await inviteMember(owner.user, { role: 'viewer', email: email() });
  const viewer = await acceptInvitation({ token: invite.token, name: 'Test viewer', password });
  assert.equal((await POST(request(viewer))).status, 200);
  const another = await inviteMember(owner.user, { role: 'agent', email: email() });
  const agent = await acceptInvitation({ token: another.token, name: 'Test agent', password });
  const owned = await room(agent.user);
  await rows("UPDATE homeowner_rooms SET data=X'0000' WHERE id=$1", owned.id);
  assert.equal((await POST(request(agent))).status, 503);
  assert.equal((await authenticate(request(agent))).id, agent.user.id);
  assert.equal((await readDocument(agent.user.tenantId, owned.file))?.toString(), 'private test');
  assert.equal((await authenticate(request(owner))).id, owner.user.id);
});

test('late failure restores files, sessions, MFA assurance and the unused factor. A deliberate retry succeeds once', async () => {
  const a = await account();
  const setup = await beginMfa(a.user, password);
  const otp = new TOTP({ secret: Secret.fromBase32(setup.secret) }).generate();
  const { recoveryCodes } = await enableMfa(a.user, otp);
  const unassured = await createSession(a.user);
  await assert.rejects(authenticate(request(unassured)), /Authenticator verification/);
  assert.equal((await POST(request(unassured, { code: recoveryCodes[1] }))).status, 403);
  const live = await login(a.user.email, password, recoveryCodes[0]);
  const own = await room(a.user);
  for (const code of ['', otp, recoveryCodes[0]]) assert.equal((await POST(request(live, { code }))).status, 401);
  const code = recoveryCodes[1];
  await rows(
    "CREATE TRIGGER synthetic_abort BEFORE DELETE ON tenants BEGIN SELECT RAISE(ABORT,'synthetic failure'); END",
  );
  const response = await POST(request(live, { code }));
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('set-cookie'), null);
  assert.doesNotMatch(await response.text(), /synthetic failure/);
  assert.equal((await authenticate(request(live))).id, a.user.id);
  assert.equal((await readDocument(a.user.tenantId, own.file))?.toString(), 'private test');
  assert.equal((await roomAudit(a.user, own.id)).verified, true);
  await rows('DROP TRIGGER synthetic_abort');
  assert.equal((await POST(request(live, { code }))).status, 200);
  assert.equal((await rows('SELECT * FROM session_assurance WHERE hash=$1', digest(live.token))).length, 0);
});

test('public disclosures agree about permanent deletion and retained copies', () => {
  for (const page of ['terms', 'privacy']) {
    const text = readFileSync('src/app/' + page + '/page.tsx', 'utf8');
    assert.match(text, /permanently delete your account/);
    assert.doesNotMatch(text, /not yet a button|does not yet have a button/);
  }
});
