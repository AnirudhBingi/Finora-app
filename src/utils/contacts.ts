/**
 * ✅ CONVERTED: From services/contactsService.ts
 * Contact utility functions for importing and matching contacts
 */

import * as ExpoContacts from 'expo-contacts';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { User } from '../types';
import { getFirestore } from '../lib/firebase';

const db = getFirestore();

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size));
  }
  return out;
}

function normalizeEmail(email?: string | null): string | null {
  if (!email) return null;
  return email.trim().toLowerCase();
}

export async function getContactEmails(): Promise<string[]> {
  const { status } = await ExpoContacts.requestPermissionsAsync();
  if (status !== 'granted') return [];

  const { data } = await ExpoContacts.getContactsAsync({ fields: [ExpoContacts.Fields.Emails] });
  const emails: string[] = [];
  for (const c of data) {
    const list = (c.emails || []).map(e => normalizeEmail(e.email)).filter(Boolean) as string[];
    emails.push(...list);
  }
  return Array.from(new Set(emails));
}

export async function findUsersByEmails(emails: string[]): Promise<User[]> {
  if (!emails.length) return [];
  const usersCol = collection(db, 'users');
  const results: User[] = [];
  for (const part of chunk(emails, 10)) {
    const q = query(usersCol, where('email', 'in', part));
    const snap = await getDocs(q);
    snap.forEach(doc => {
      const d: any = doc.data();
      results.push({
        id: doc.id,
        name: d.displayName || d.name || d.email || 'User',
        email: d.email || '',
        profilePicture: d.profilePicture,
        createdAt: new Date(),
        isActive: true,
      } as User);
    });
  }
  const map = new Map(results.map(u => [u.id, u]));
  return Array.from(map.values());
}

export async function importContactsAndMatch(): Promise<User[]> {
  const emails = await getContactEmails();
  if (!emails.length) return [];
  return await findUsersByEmails(emails);
}

