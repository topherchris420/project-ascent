'use client';
import { useState } from 'react';

export type DeletionScope = { email: string; scope: 'account' | 'workspace' };

export function DeleteAccount({
  account,
  mfa,
  onDeleted,
}: {
  account: DeletionScope;
  mfa: boolean;
  onDeleted: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const phrase = 'DELETE ' + account.email;
  const uncertain = 'Deletion could not be confirmed. Check whether you can still sign in before trying again.';

  return (
    <section className="account-deletion" aria-labelledby="deletion-title">
      <h2 id="deletion-title">Delete account</h2>
      {!open ? (
        <button type="button" className="button" onClick={() => setOpen(true)}>
          Review what will be deleted
        </button>
      ) : (
        <form
          method="post"
          onSubmit={async event => {
            event.preventDefault();
            if (busy) return;
            const form = event.currentTarget;
            const fields = new FormData(form);
            if (fields.get('confirmation') !== phrase) {
              setError('Enter the confirmation text exactly as shown.');
              return;
            }
            setBusy(true);
            setError('');
            try {
              const response = await fetch('/api/account/delete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                redirect: 'error',
                body: JSON.stringify({
                  scope: account.scope,
                  confirmation: fields.get('confirmation'),
                  password: fields.get('password'),
                  ...(mfa ? { code: fields.get('code') } : {}),
                }),
              });
              const result = await response.json();
              if (response.ok && result.deleted === true) onDeleted();
              else setError(response.status >= 500 ? uncertain : result.error || uncertain);
            } catch {
              setError(uncertain);
            } finally {
              form.reset();
              setBusy(false);
            }
          }}
        >
          <p>
            <strong>This is permanent.</strong> Save any files you need first. All your sessions and API keys will stop
            working.
          </p>
          <p>
            {account.scope === 'workspace'
              ? 'You own this workspace. Deletion removes the entire workspace, including its records, documents, invitations and logs. If other members remain or billing is unresolved, deletion is blocked.'
              : 'Your team keeps its workspace, records, documents and history, including your contributions.'}
          </p>
          <p>
            Everyone loses access to rooms you own. Their files and logs will be deleted. You lose access to rooms
            others own. They keep their rooms, messages, invitations and history.
          </p>
          <p>
            Browser data, downloaded copies, backups and outside services are separate. See{' '}
            <a href="/privacy">Privacy</a> for details.
          </p>
          <label>
            Current password
            <input name="password" type="password" autoComplete="current-password" maxLength={1024} required />
          </label>
          {mfa && (
            <label>
              Fresh authenticator or unused recovery code
              <input name="code" autoComplete="one-time-code" spellCheck={false} maxLength={50} required />
            </label>
          )}
          <label>
            Type <strong>{phrase}</strong> to confirm
            <input
              name="confirmation"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={270}
              required
            />
          </label>
          {error && (
            <p role="alert" className="error-box">
              {error}
            </p>
          )}
          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={() => {
              setOpen(false);
              setError('');
            }}
          >
            Cancel
          </button>
          <button type="submit" className="button delete-confirm" disabled={busy}>
            {busy ? 'Deleting…' : 'Permanently delete my account'}
          </button>
        </form>
      )}
    </section>
  );
}
