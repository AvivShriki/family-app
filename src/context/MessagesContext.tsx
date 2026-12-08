import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  addDoc,
} from 'firebase/firestore';
import { db, auth } from '../config/firebase';
import { useAuth } from './AuthContext';
import { useHousehold } from './HouseholdContext';
import { DEMO_MODE } from '../config/demo';
import { FamilyMessage } from '../types';

/**
 * הצ'אט המשפחתי. ההודעות חיות תחת households/{hid}/messages, ולכן
 * חוקי האבטחה הקיימים כבר מכסים אותן — רק חברי אותה משפחה רואים אותן.
 *
 * המנוי מוגבל ל-50 ההודעות האחרונות בכוונה. זה מה שהיינו צריכים לעשות
 * מלכתחילה גם לתיעוד התינוקת, שטעינת כל ההיסטוריה שלו הפילה את
 * האפליקציה כשנגמרה מכסת הקריאות.
 */
const WINDOW = 50;

interface MessagesValue {
  messages: FamilyMessage[];
  loading: boolean;
  send: (text: string) => Promise<void>;
}

const MessagesContext = createContext<MessagesValue>({
  messages: [],
  loading: true,
  send: async () => {},
});

let demoMessages: FamilyMessage[] = [];

export function MessagesProvider({ children }: { children: React.ReactNode }) {
  const { user, emailVerified } = useAuth();
  const { householdId } = useHousehold();
  const [messages, setMessages] = useState<FamilyMessage[]>(DEMO_MODE ? demoMessages : []);
  const [loading, setLoading] = useState(!DEMO_MODE);
  const [retry, setRetry] = useState(0);
  const retried = useRef(false);

  useEffect(() => {
    retried.current = false;
  }, [emailVerified]);

  useEffect(() => {
    if (DEMO_MODE || !householdId) return;
    if (!emailVerified) {
      setMessages([]);
      return;
    }
    const q = query(
      collection(db, 'households', householdId, 'messages'),
      orderBy('createdAt', 'desc'),
      limit(WINDOW),
    );
    return onSnapshot(
      q,
      (snap) => {
        // המנוי יורד כדי לקחת את האחרונות; התצוגה עולה, כמו בכל צ'אט
        setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FamilyMessage).reverse());
        setLoading(false);
      },
      (err) => {
        console.error('Firestore error on "messages":', err);
        if (err.code === 'permission-denied' && !retried.current && auth.currentUser) {
          retried.current = true;
          auth.currentUser.getIdToken(true).then(() => setRetry((n) => n + 1)).catch(() => {});
        } else {
          setLoading(false);
        }
      },
    );
  }, [householdId, emailVerified, retry]);

  const send = async (text: string) => {
    const body = text.trim();
    if (!body || !user) return;
    const message = {
      text: body,
      senderUid: user.uid,
      senderEmail: user.email ?? '',
      createdAt: Date.now(),
    };
    if (DEMO_MODE) {
      demoMessages = [...demoMessages, { id: String(Date.now()), ...message }];
      setMessages(demoMessages);
      return;
    }
    if (!householdId) return;
    try {
      await addDoc(collection(db, 'households', householdId, 'messages'), message);
    } catch (e: any) {
      if (e?.code === 'permission-denied' && auth.currentUser) {
        await auth.currentUser.getIdToken(true);
        await addDoc(collection(db, 'households', householdId, 'messages'), message);
      } else {
        throw e;
      }
    }
  };

  return (
    <MessagesContext.Provider value={{ messages, loading, send }}>
      {children}
    </MessagesContext.Provider>
  );
}

export const useMessages = () => useContext(MessagesContext);
