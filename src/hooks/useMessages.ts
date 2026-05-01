import { useState, useEffect } from "react";
import { db, auth, handleFirestoreError, OperationType } from "../lib/firebase";
import { collection, query, orderBy, onSnapshot, getDocs, updateDoc, doc, limit } from "firebase/firestore";

export interface Message {
  id: string;
  senderId: string;
  type: "text" | "image" | "voice" | "location";
  content: string;
  createdAt: any;
  seen: boolean;
}

export function useMessages(conversationId: string = "main") {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;
    
    // We only fetch the latest 100 messages to avoid large reads
    const q = query(
      collection(db, `conversations/${conversationId}/messages`),
      orderBy("createdAt", "asc"),
      limit(100)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      })) as Message[];
      setMessages(msgs);
      setLoading(false);

      // Mark unread messages as seen
      const unreadMsgs = snapshot.docs.filter(
        (docSnap) => !docSnap.data().seen && docSnap.data().senderId !== auth.currentUser!.uid
      );
      
      unreadMsgs.forEach((docSnap) => {
        updateDoc(doc(db, `conversations/${conversationId}/messages`, docSnap.id), {
          seen: true
        }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, docSnap.ref.path));
      });

    }, (err) => {
      handleFirestoreError(err, OperationType.LIST, `conversations/${conversationId}/messages`);
    });

    return () => unsubscribe();
  }, [conversationId]);

  return { messages, loading };
}
