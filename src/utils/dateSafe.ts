import { format as dfFormat } from 'date-fns/format';
import { parseISO } from 'date-fns/parseISO';

// Firestore Timestamp minimal shape
type FirestoreTimestampLike = { toDate?: () => Date } | any;

export function toDateSafe(input: any): Date | null {
  try {
    if (!input) return null;
    if (input instanceof Date) return isNaN(input.getTime()) ? null : input;
    if (typeof input?.toDate === 'function') {
      const d = (input as FirestoreTimestampLike).toDate?.();
      return d && !isNaN(d.getTime()) ? d : null;
    }
    if (typeof input === 'number') {
      const d = new Date(input);
      return isNaN(d.getTime()) ? null : d;
    }
    if (typeof input === 'string') {
      const d1 = new Date(input);
      if (!isNaN(d1.getTime())) return d1;
      const d2 = parseISO(input);
      return isNaN(d2.getTime()) ? null : d2;
    }
    return null;
  } catch {
    return null;
  }
}

export function formatSafe(input: any, pattern: string, fallback: string = '—'): string {
  const d = toDateSafe(input);
  if (!d) return fallback;
  try {
    return dfFormat(d, pattern);
  } catch {
    try {
      return d.toDateString();
    } catch {
      return fallback;
    }
  }
}


