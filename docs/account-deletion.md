# Self-service account deletion

Proposed December 31, 2026 against master `9331df989e8e21832ea73a193547d19995d05967`. The original [privacy page](https://github.com/topherchris420/project-ascent/blob/9331df989e8e21832ea73a193547d19995d05967/src/app/privacy/page.tsx) and [terms in PR #30](https://github.com/topherchris420/project-ascent/pull/30) described whole-account deletion as unavailable. This change updates both disclosures. Availability is controlled by the operator and defaults to off.

## What the person confirms

In Account security, choose **Review what will be deleted**. Save any needed exports first. Cancel abandons the form. To proceed, enter the current password, a fresh authenticator or unused recovery code if enrolled, and the exact text `DELETE ` followed by the displayed account email. Choose **Permanently delete my account**. There is no grace period or undo after commit.

The JSON POST to `/api/account/delete` requires an allowed Origin and session cookie. Cross-site requests, unknown fields, an incorrect account or workspace scope and mismatched confirmation are refused. The server derives the target only from the session. The request limit is five attempts per account per minute. Production owners and agents must first enroll in MFA and sign in with it. Viewers may opt in. Enabled MFA applies to all roles, including in development. Demo accounts are excluded.

## Deletion boundary

| Situation | Effect in the active database |
| --- | --- |
| Any eligible user | Remove the user, password hash, MFA secrets, pending setup and recovery hashes, all sessions and assurances, API keys, password reset tokens, linked queued mail and memberships in other rooms. No deletion receipt containing identity data is stored. |
| Room owned by that user | Remove its encrypted content, files, grants, event chain and every collaborator's membership in that room. Collaborator accounts and their other rooms stay intact. |
| Owner with no other users | Also remove the tenant, entire workspace JSON including its private snapshots and audit chain, all tenant file bytes, property locations, pending and used invitations and local billing event IDs. The normal document expiry dates do not postpone this action. |
| Owner with any other user | Refuse the whole request. Resolve ownership with the operator. No automatic transfer, promotion, eviction or team wipe. |
| Agent or viewer leaving a team | Remove only their identity, own rooms and matching team invitations in this tenant. Preserve the team workspace, documents, notes, history, billing, other people and their rooms. Read the sealed room inventories inside the tenant transaction to avoid deleting a shared file by mistake. Unreadable required inventories or conflicting references abort the transaction. |
| Room owned by somebody else | Remove the departing person's membership. Access requires both a membership and its matching grant. Accepted grants lacking membership count as revoked. Preserve the owner's original grant and hash-linked events, which can include email and user ID, and notes which can include author names. No cross-tenant history edits. |
| Invitations from other owners | Already accepted links remain spent. New room invitations to existing accounts bind the current user ID at issuance. A new account with the same address cannot redeem them. Legacy or unbound invitations and independent team invitations may still be accepted under their original rules, including possession of the token. Their normal invitation limit is seven days. |
| Holds and billing | A tenant with deletion_hold set to 1 blocks every self-service account deletion there. An owner may proceed with no platform billing state, a free status without a subscription ID or a canceled status. Other billing states require review. Deletion never contacts Stripe or cancels a subscription. |

Normal retention continues for surviving records. Workspace file purge uses the workspace's upload-age setting (365 days by default, configurable from 1 to 3,650). Room file expiry is set at upload (730 days by default, configurable from 30 to 3,650) and enforced on the next room open. These are expiry rules. A specific obligation to preserve data needs a separate hold. This feature does not edit repository evidence, research datasets, study registrations or frozen validation results. A private workspace snapshot is part of that workspace. Apply a hold before enabling deletion if a workspace must be preserved.

## What can remain

- Browser-local homes, offers and watches, other open tabs, downloaded or forwarded files, provider records, request logs, backups, database logs and physical storage remnants are outside this transaction. Closing sessions stops subsequent authentication. Previously delivered content and requests already in progress cannot be recalled.
- Abuse counters keep their existing expiry and are pruned during rate limiting. The deletion counter lasts one minute and the per-email reset counter lasts an hour. No immediate removal of these counters is promised.
- Reset mail queued before activation or while the feature is disabled has no reliable account key. Unlinked encrypted payloads expire within 30 minutes and are purged on subsequent queue cleanup. Already claimed mail may still arrive. A deleted user's links cannot reset a replacement account. The mail worker checks the password version, and issued tokens belong to the old user ID.
- Owners control the lifetime of surviving team records, room notes, audit histories and invitation records. There is no new automatic purge deadline for these. Existing provider, backup and log retention periods require operator review.

## Failures and recovery

The route rechecks identity, role, live session, password, assurance and factor under locks. Workspace changes and invite redemption serialize on the workspace. A tenant lock protects hold and member checks, and room locks serialize file changes. PostgreSQL uses the existing restricted role and tenant context. SQLite uses BEGIN IMMEDIATE. Factor use, credential revocation and data removal commit together. The attempt counter is deliberately separate.

A pre-commit error rolls back the deletion and leaves a previously valid session and unused recovery code intact. A confirmed success expires the browser cookie. A network or commit error can leave the result unknown. The UI clears the credential fields, gives no success claim and does not automatically retry. Check whether the original session still works or sign in again. If uncertain, seek private operator review. A failed login alone does not establish deletion. Never retry by email address, recreate a user to infer the outcome or send passwords, codes or private documents in a public issue.

## Deployment review

1. Keep ACCOUNT_DELETION_ENABLED unset or false. Review retention obligations, active and historical subscriptions, holds, audit needs and backup policy. No production operation is authorized by this document.
2. After separate approval, apply [migration 006](../migrations/006_account_deletion.sql) after 001–005 with the existing migration identity before enabling deletion. While the feature is off, password recovery uses the original outbox columns, so the code can be deployed ahead of the migration. The migration adds a tenant flag, a nullable outbox user reference with cascade, and four indexes. No rows are deleted or decrypted. Allow for locks while creating indexes. SQLite upgrades equivalent columns and indexes when opening the development database.
3. Verify existing runtime table grants, the four room tables and forced RLS on all nine tenant tables. Restrict changes to hold values to authorized operators. Mark protected workspaces before activation. The hold gates this new route only. It is not a general legal-hold mechanism for administrator actions, ordinary room deletion or retention jobs.
4. Validate a private, access-controlled way to reconcile deletions after a backup restore before activation. Keep restored systems offline, invalidate restored credentials and queued mail, and reconcile all post-backup deletions and holds before admitting traffic. The app supplies no external deletion ledger. Without reliable reconciliation, leave the feature disabled.
5. Test only on disposable synthetic data in isolation. Enable only after explicit release approval. To stop new requests, disable the flag on all instances and drain in-flight work. The additive migration can remain if the application is rolled back. Reverting code does not restore deleted records.

## Reproduction

Use Node 24 and a clean checkout without local production credentials. The deletion tests create a private temporary SQLite database and remove it in teardown. Run `node --import tsx --test tests/account-deletion.test.ts tests/account-security.test.ts tests/rooms.test.ts`. The full suite can run via `node --import tsx --test --test-concurrency=4 tests/*.test.ts`.

Run the account browser specs through the existing Playwright configuration with CI=1, no external base URL or live flags and a local Chromium executable. The test server uses a fresh SQLite path, a random encryption key and disabled mail delivery. The second deletion test discards a real local success response to simulate a lost connection.

The existing [restore drill](../scripts/backup-restore-drill.ts) requires a dedicated loopback-only disposable PostgreSQL/PostGIS instance with local dump and restore tools. It creates random database and restricted role names, runs all migrations, restores synthetic fixtures, tests concurrent deletion and surviving tenant access, and drops only drill resources. Use its existing --local-synthetic guard. Never point any test at a real account or production database.
