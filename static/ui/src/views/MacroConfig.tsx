import { useState } from 'react';
import type { FormEvent } from 'react';
import { view } from '../bridge';

export function MacroConfig({ inserting }: { inserting: boolean }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(false);
    try {
      await view.submit({ config: {} });
    } catch {
      setError(true);
      setSaving(false);
    }
  }

  return (
    <section aria-label="Runbook check configuration" className="view settings">
      <p className="notice">
        {inserting
          ? 'Insert the macro, then put your runbook text inside it.'
          : 'This macro checks against the repository and branch saved in the app settings.'}
      </p>
      <form onSubmit={(event) => void submit(event)}>
        {error && <p className="notice notice-error" role="alert">Could not save the macro configuration. Try again.</p>}
        <button type="submit" className="btn btn-primary" disabled={saving}>{inserting ? 'Insert' : 'Save'}</button>
      </form>
    </section>
  );
}
