import BackupParserWorker from '@/workers/backupParser.worker?worker';

export interface ParsedBackupResult {
  parsed: Record<string, unknown[]>;
  counts: Array<{ table: string; count: number }>;
}

/**
 * Parses and summarizes large JSON backups inside a dedicated Web Worker so the
 * UI thread never freezes on multi-megabyte exports. Falls back cleanly to
 * main-thread parsing if Workers are unavailable (e.g., unit tests).
 */
export function parseBackupJson(text: string, tableNames: string[]): Promise<ParsedBackupResult> {
  if (typeof Worker === 'undefined') {
    return Promise.resolve().then(() => {
      const parsed = JSON.parse(text) as Record<string, unknown[]>;
      const counts = tableNames
        .map((table) => ({
          table,
          count: Array.isArray(parsed[table]) ? parsed[table].length : 0,
        }))
        .filter((c) => c.count > 0);
      return { parsed, counts };
    });
  }

  return new Promise((resolve, reject) => {
    const worker = new BackupParserWorker();
    worker.onmessage = (
      ev: MessageEvent<
        | { ok: true; parsed: Record<string, unknown[]>; counts: Array<{ table: string; count: number }> }
        | { ok: false; error: string }
      >,
    ) => {
      worker.terminate();
      if (ev.data.ok) {
        resolve({ parsed: ev.data.parsed, counts: ev.data.counts });
      } else {
        reject(new Error(ev.data.error));
      }
    };
    worker.onerror = (err) => {
      worker.terminate();
      reject(new Error(err.message || 'Worker failed while parsing backup JSON.'));
    };
    worker.postMessage({ text, tableNames });
  });
}
