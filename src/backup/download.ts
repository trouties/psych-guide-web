/** Triggers a browser download of a pre-built Blob via an object URL (classic <a download>), then revokes the URL.
    Shared utility: downloadJson and the report image-card export both use the same logic,
    so any download behaviour fix (e.g. delaying revokeObjectURL on iOS to prevent premature reclamation) only needs to be made here. */
export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Downloads a JSON string as a file. Default filename follows the data page convention. */
export function downloadJson(
  json: string,
  filename = `psych-guide-export-${new Date().toISOString().slice(0, 10)}.json`,
): void {
  triggerDownload(new Blob([json], { type: 'application/json' }), filename);
}
