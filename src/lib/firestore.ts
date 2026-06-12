import {
  addDoc,
  collection,
  doc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { getDb } from "./firebase";
import type { Attempt } from "./types";

/**
 * Persist a new practice session. Returns the session id, or null when
 * Firestore is unavailable (guest / unconfigured), in which case the app
 * still works with a locally-generated id.
 */
export async function createSession(
  uid: string,
  prompt: string,
  adaptiveFocus: boolean,
): Promise<string | null> {
  const db = getDb();
  if (!db) return null;
  try {
    const ref = await addDoc(collection(db, "users", uid, "sessions"), {
      prompt,
      adaptiveFocus,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (e) {
    console.warn("createSession failed", e);
    return null;
  }
}

export async function updateSessionFocus(
  uid: string,
  sessionId: string,
  adaptiveFocus: boolean,
): Promise<void> {
  const db = getDb();
  if (!db) return;
  try {
    await setDoc(
      doc(db, "users", uid, "sessions", sessionId),
      { adaptiveFocus },
      { merge: true },
    );
  } catch (e) {
    console.warn("updateSessionFocus failed", e);
  }
}

/** Record one graded (user, question, answer, correctness) tuple. */
export async function recordAttempt(
  uid: string,
  sessionId: string,
  attempt: Attempt,
): Promise<void> {
  const db = getDb();
  if (!db) return;
  try {
    await addDoc(
      collection(db, "users", uid, "sessions", sessionId, "attempts"),
      { ...attempt, createdAt: serverTimestamp() },
    );
  } catch (e) {
    console.warn("recordAttempt failed", e);
  }
}
