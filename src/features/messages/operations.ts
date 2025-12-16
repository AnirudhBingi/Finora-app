import {
  addDoc,
  collection,
  serverTimestamp,
} from "firebase/firestore";
import { getFirestore } from "../../lib/firebase";
import { sanitizeForFirestore } from "../../utils/firestoreSanitizer";

const db = getFirestore();

export interface MessageRecord {
  id?: string;
  senderId: string;
  recipientId: string;
  content: string;
  type?: "text" | "image" | "file";
  metadata?: Record<string, unknown>;
  timestamp?: Date;
  status?: "sent" | "delivered" | "read";
}

export const messageOperations = {
  async createMessage(message: MessageRecord): Promise<string> {
    const messagesRef = collection(db, "messages");
    const payload = sanitizeForFirestore({
      senderId: message.senderId,
      recipientId: message.recipientId,
      content: message.content,
      type: message.type || "text",
      metadata: message.metadata || {},
      status: message.status || "sent",
      createdAt: serverTimestamp(),
      timestamp: message.timestamp ?? new Date(),
    });
    const docRef = await addDoc(messagesRef, payload);
    return docRef.id;
  },
};


