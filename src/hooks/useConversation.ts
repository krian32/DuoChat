import { useState, useEffect } from "react";
import { db, auth, handleFirestoreError, OperationType } from "../lib/firebase";
import { doc, getDoc, setDoc, updateDoc, arrayUnion, serverTimestamp, onSnapshot } from "firebase/firestore";

interface Conversation {
  members: string[];
  createdAt: any;
}

export function useConversation(conversationId: string = "main") {
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;
    const docRef = doc(db, "conversations", conversationId);

    const checkAndJoin = async () => {
      try {
        const snap = await getDoc(docRef);
        if (!snap.exists()) {
          // Create the main conversation
          await setDoc(docRef, {
            members: [uid],
            createdAt: serverTimestamp(),
          });
        } else {
          const data = snap.data() as Conversation;
          if (!data.members.includes(uid)) {
            if (data.members.length < 2) {
              // Join the conversation
              await updateDoc(docRef, {
                members: arrayUnion(uid),
              });
            } else {
              setError("Conversation is already full.");
            }
          }
        }
      } catch (err: any) {
        if (err.message && err.message.includes("permission-denied")) {
           // We might be blocked. Just let the listener try and capture errors.
        }
      }
    };

    checkAndJoin().then(() => {
      const unsubscribe = onSnapshot(docRef, (docSnap) => {
        if (docSnap.exists()) {
          setConversation(docSnap.data() as Conversation);
        }
        setLoading(false);
      }, (err) => {
        handleFirestoreError(err, OperationType.GET, `conversations/${conversationId}`);
      });
      return () => unsubscribe();
    });
  }, [conversationId]);

  return { conversation, loading, error };
}
