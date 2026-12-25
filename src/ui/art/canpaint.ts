import { useSyncExternalStore } from 'react';

/**
 * The play file carries its painted faces as AVIF (a quarter smaller). A browser from before 2023 or so cannot read that: it
 * gets the drawn faces instead, the same as on the phone. A picture of one point tells which it is.
 */
const PROBE = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAJQAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAAAQAAAAEAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAALW1kYXQSAAoIGAAGiAhoNCAyFxlHh4Yhh5555oAAAJBAyRxhRL7jUBRg';
let ok = true;
const heard = new Set<() => void>();
if (typeof window !== 'undefined' && (window as { WO_AVIF?: boolean }).WO_AVIF) {
  const img = new Image();
  img.onerror = () => { ok = false; heard.forEach((f) => f()); };
  img.src = PROBE;
}
export const useCanPaint = () => useSyncExternalStore((f) => { heard.add(f); return () => { heard.delete(f); }; }, () => ok, () => ok);
