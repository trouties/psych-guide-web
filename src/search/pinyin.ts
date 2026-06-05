/** Converts text to an array of pinyin forms (full pinyin, initial letters). Non-Chinese characters are ignored. */
export type PinyinConverter = (text: string) => string[];

/**
 * Lazily loads pinyin-pro and returns the converter function.
 * Dynamic import causes pinyin-pro (including its dictionary, which is large) to be split into
 * a separate chunk by Vite, fetched only after the library page mounts, not in the initial bundle;
 * the PWA still pre-caches the chunk in the background for offline use.
 */
export async function loadPinyin(): Promise<PinyinConverter> {
  const { pinyin } = await import('pinyin-pro');
  return (text) => [
    // Full pinyin: xinjingzhangai
    pinyin(text, { toneType: 'none', type: 'array', nonZh: 'removed', v: true }).join(''),
    // Initials: xjza
    pinyin(text, {
      pattern: 'first',
      toneType: 'none',
      type: 'array',
      nonZh: 'removed',
      v: true,
    }).join(''),
  ];
}
