/**
 * Hand the player a file. A plain download link everywhere, except on the hosted page with the live AI, where links to
 * files do nothing and the host has its own way (which it may not offer to every visitor).
 */
type Saver = { save(f: { filename: string; data: Blob | string }): Promise<unknown> };
type Host = { use(name: string): Promise<unknown> };
/** 'no' when the player declined or the page cannot give out files */
export async function saveFile(data: Blob, filename: string): Promise<'saved' | 'no'> {
  const host = (globalThis as { claude?: Host }).claude;
  if (host?.use) {
    try {
      const d = (await host.use('downloads')) as Saver | null;
      if (!d) return 'no';
      await d.save({ filename, data });
      return 'saved';
    } catch { return 'no'; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'saved';
}
