'use client';
import { useState } from 'react';
import { snapshot, restore, validate } from '@/lib/backup';
import type { Cloud } from '@/hooks/use-cloud';
export function Backups({ watch, cloud }: { watch: string[]; cloud: Cloud }) {
  const remote = cloud.remote;
  const [message, status] = useState(''),
    [busy, lock] = useState(false);
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    lock(true);
    status('');
    try {
      await fn();
    } catch {
      status('Action failed. Check your backup file, browser storage or cloud login.');
    } finally {
      lock(false);
    }
  }
  function apply(data: any) {
    validate(data);
    if (
      confirm(
        'Replace this browser’s watchlist, paper portfolio, forecasts and alerts from this backup? Save your current copy first.',
      )
    ) {
      restore(data);
      if (cloud.id) cloud.pause();
      location.reload();
    }
  }
  return (
    <div className="space-y-2">
      <b>Workspace backup</b>
      <p className="hint">
        Includes your watchlist, paper account, alerts and forecast history. Keep your file private.
      </p>
      <div className="filters">
        <button
          disabled={busy}
          className="action"
          onClick={() =>
            run(async () => {
              const blob = new Blob([JSON.stringify(snapshot(watch))], { type: 'application/json' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = 'StockProphet-backup.json';
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 2000);
            })
          }
        >
          Save backup
        </button>
        <label className="cursor-pointer rounded-lg border py-2 px-3">
          Restore file
          <input
            type="file"
            className="sr-only"
            accept=".json"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.currentTarget.value = '';
              if (file)
                run(async () => {
                  if (file.size > 3000000) throw Error();
                  apply(JSON.parse(await file.text()));
                });
            }}
          />
        </label>
      </div>
      {cloud.id && (
        <details>
          <summary className="cursor-pointer py-2">Manual account backup</summary>
          <p className="hint">
            A full snapshot includes local trading history and alert notes. Restoring switches to the local
            list.
          </p>
          <div className="filters mt-2">
            <button
              disabled={busy}
              className="action"
              onClick={() =>
                run(async () => {
                  if (
                    !confirm(
                      'Upload and replace the backup for this signed-in account, including paper trades and alert notes?',
                    )
                  )
                    return;
                  await remote('/rest/v1/sp_backups?on_conflict=owner_id', 'POST', {
                    owner_id: cloud.id,
                    payload: snapshot(watch),
                    updated_at: new Date().toISOString(),
                  });
                  status('Cloud copy saved.');
                })
              }
            >
              Upload
            </button>
            <button
              disabled={busy}
              onClick={() =>
                run(async () => {
                  const list = await (
                    await remote(
                      '/rest/v1/sp_backups?select=payload&owner_id=eq.' + encodeURIComponent(cloud.id),
                      'GET',
                    )
                  ).json();
                  if (!list.length) {
                    status('No cloud copy found.');
                    return;
                  }
                  apply(list[0].payload);
                })
              }
            >
              Restore cloud copy
            </button>
          </div>
        </details>
      )}
      {message && (
        <p role="status" className="hint">
          {message}
        </p>
      )}
    </div>
  );
}
