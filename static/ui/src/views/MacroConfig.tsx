import { useState } from 'react';
import type { FormEvent } from 'react';
import { view } from '../bridge';

export function MacroConfig({ initial, inserting }: { initial: { repoUrl?: string; ref?: string }; inserting: boolean }) {
  const [repoUrl, setRepoUrl] = useState(initial.repoUrl ?? '');
  const [ref, setRef] = useState(initial.ref ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(false);
    try {
      await view.submit({ config: { repoUrl: repoUrl.trim(), ref: ref.trim() } });
    } catch {
      setError(true);
      setSaving(false);
    }
  }

  return (
    <section aria-label="Runbook check configuration" className="view settings">
      <p className="notice">
        {inserting
          ? 'Insert the macro, then put your runbook text inside it. The overrides below are optional.'
          : 'Set optional overrides for this macro. Leave them blank to use the app settings.'}
      </p>
      <form onSubmit={(event) => void submit(event)}>
        <label className="field">Repository URL override
          <input type="url" value={repoUrl} onChange={(event) => setRepoUrl(event.target.value)} />
        </label>
        <label className="field">Branch or ref override
          <input type="text" value={ref} onChange={(event) => setRef(event.target.value)} />
        </label>
        {error && <p className="notice notice-error" role="alert">Could not save the macro configuration. Try again.</p>}
        <button type="submit" className="btn btn-primary" disabled={saving}>{inserting ? 'Insert' : 'Save'}</button>
      </form>
    </section>
  );
}
