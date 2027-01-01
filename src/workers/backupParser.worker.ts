interface ParseRequest {
  text: string;
  tableNames: string[];
}

self.onmessage = (ev: MessageEvent<ParseRequest>) => {
  try {
    const { text, tableNames } = ev.data;
    const parsed = JSON.parse(text) as Record<string, unknown[]>;
    const counts = tableNames
      .map((table) => ({
        table,
        count: Array.isArray(parsed[table]) ? parsed[table].length : 0,
      }))
      .filter((c) => c.count > 0);
    self.postMessage({ ok: true, parsed, counts });
  } catch (err) {
    self.postMessage({
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid JSON backup file.',
    });
  }
};
