// Utility to remove undefined fields from an object before Firestore writes
export function sanitizeForFirestore<T extends Record<string, any>>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([_, v]) => v !== undefined)
  ) as Partial<T>;
} 