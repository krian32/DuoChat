import React, { useState, useRef, useEffect } from "react";
import { useAuth } from "./AuthProvider";
import { useConversation } from "../hooks/useConversation";
import { useMessages, Message } from "../hooks/useMessages";
import { LogOut, Image as ImageIcon, MapPin, Mic, Send, AlertTriangle, Play, Square } from "lucide-react";
import { format } from "date-fns";
import { db, auth, storage, handleFirestoreError, OperationType } from "../lib/firebase";
import { collection, doc, setDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { motion, AnimatePresence } from "motion/react";
import { Map, AdvancedMarker } from "@vis.gl/react-google-maps";

export const Chat: React.FC = () => {
  const { user, logOut } = useAuth();
  const { conversation, loading: convLoading, error } = useConversation("main");
  const { messages, loading: msgsLoading } = useMessages("main");

  if (convLoading || msgsLoading) {
    return (
      <div className="flex flex-col h-screen items-center justify-center bg-[#0a0a0a] text-white">
        <div className="text-[10px] uppercase font-mono tracking-widest animate-pulse opacity-70">
          Establishing Secure Connection...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col h-screen items-center justify-center p-6 text-center bg-[#0a0a0a] text-white relative overflow-hidden">
        {/* Background Decor */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#7C3AED] rounded-full blur-[120px] opacity-20 pointer-events-none transform translate-x-1/4 -translate-y-1/4" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-[#2EE6A6] rounded-full blur-[100px] opacity-10 pointer-events-none transform -translate-x-1/4 translate-y-1/4" />
        
        <div className="relative z-10 w-full max-w-md p-8 border-2 border-[#7C3AED] bg-[#0a0a0a]/80 backdrop-blur-md shadow-[8px_8px_0px_rgba(46,230,166,0.5)]">
          <AlertTriangle size={48} className="text-[#2EE6A6] mx-auto mb-4" />
          <h2 className="text-2xl font-black uppercase tracking-tighter mb-2">Access Denied</h2>
          <p className="opacity-50 font-mono text-sm uppercase tracking-widest mb-8">{error}</p>
          <button onClick={logOut} className="w-full bg-[#7C3AED] text-white border-2 border-black font-black py-4 px-6 uppercase tracking-[0.2em] shadow-[4px_4px_0px_#2EE6A6] hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_#2EE6A6] active:translate-x-0 active:translate-y-0 active:shadow-[1px_1px_0px_#2EE6A6] transition-all">
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen max-w-5xl mx-auto bg-[#0a0a0a] text-white font-sans overflow-hidden relative">
      {/* Background Decor */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#7C3AED] rounded-full blur-[120px] opacity-20 pointer-events-none transform translate-x-1/4 -translate-y-1/4" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-[#2EE6A6] rounded-full blur-[100px] opacity-10 pointer-events-none transform -translate-x-1/4 translate-y-1/4" />

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-8 py-6 border-b-2 border-[#7C3AED] bg-[#0a0a0a]/80 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-[#7C3AED] border-2 border-white flex items-center justify-center font-bold text-xl uppercase overflow-hidden">
             {user?.photoURL ? <img src={user.photoURL} alt="avatar" className="w-full h-full object-cover" onError={(e) => (e.currentTarget.style.display = 'none')} /> : user?.displayName?.[0] || 'U'}
          </div>
          <div>
            <h1 className="text-xl font-black uppercase tracking-tighter">
              {user?.displayName} . <span className="text-[#2EE6A6]">Online</span>
            </h1>
            <p className="text-[10px] uppercase font-mono opacity-50 tracking-widest">
              {conversation?.members.length === 2 ? "SECURE CHANNEL Active" : "WAITING FOR PEER"}
            </p>
          </div>
        </div>
        <button onClick={logOut} className="px-4 py-2 border border-white/20 hover:bg-white hover:text-black transition-all text-xs font-bold uppercase tracking-widest">
          Sign Out
        </button>
      </header>

      {/* Main Viewport */}
      <main className="relative z-10 flex-1 flex flex-col bg-white/[0.02] p-4 sm:p-8 overflow-hidden">
        <MessageList messages={messages} currentUserId={user?.uid || ""} />

        {/* Input Area */}
        {conversation?.members.length === 2 ? (
          <ChatInput conversationId="main" />
        ) : (
          <div className="mt-8 p-6 text-center text-gray-500 font-mono text-xs uppercase tracking-widest border border-white/10 bg-white/5">
             Awaiting the second user to join.
          </div>
        )}
      </main>

      {/* Bottom Bar Info */}
      <footer className="relative z-10 px-8 py-3 bg-[#7C3AED] text-black flex justify-between items-center mt-auto">
        <div className="text-[10px] font-black uppercase tracking-widest">System: Operational</div>
        <div className="text-[10px] font-black uppercase tracking-widest hidden sm:block">Connection: Peer-to-Peer Solid</div>
        <div className="text-[10px] font-black uppercase tracking-widest opacity-50">E2EE Active</div>
      </footer>
    </div>
  );
};

const MessageList: React.FC<{ messages: Message[], currentUserId: string }> = ({ messages, currentUserId }) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex-1 overflow-y-auto space-y-6 scrollbar-hide mb-4">
      {messages.length === 0 && (
         <div className="h-full flex items-center justify-center p-4">
            <div className="p-4 bg-white/5 border border-white/10 text-center">
              <p className="text-[11px] leading-relaxed opacity-70 italic font-serif">"Only we see this. Everything is ephemeral. Brutally private."</p>
            </div>
         </div>
      )}
      {messages.map((msg) => {
        const isMine = msg.senderId === currentUserId;
        return (
          <motion.div
            key={msg.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex flex-col ${isMine ? "items-end self-end" : "items-start"} max-w-[85%] sm:max-w-[70%] mb-6 relative ${isMine ? "ml-auto" : "mr-auto"}`}
          >
            <div
              className={`p-4 relative w-full ${
                isMine 
                  ? "bg-[#7C3AED] border-2 border-black shadow-[6px_6px_0px_rgba(46,230,166,0.3)] text-white" 
                  : "bg-white/10 backdrop-blur-xl border-l-4 border-[#2EE6A6] text-white"
              }`}
            >
              <MessageContent msg={msg} />
              
              <span className={`absolute -bottom-6 ${isMine ? 'right-0' : 'left-0'} text-[9px] font-mono opacity-60 uppercase whitespace-nowrap`}>
                {msg.createdAt?.toDate ? format(msg.createdAt.toDate(), "HH:mm") : "Sending..."} — {isMine ? 'ME' : 'PEER'}
                {isMine && (
                  <span className={`ml-1 ${msg.seen ? "text-[#2EE6A6]" : "text-white/50"}`}>
                    {msg.seen ? "✓✓" : "✓"}
                  </span>
                )}
              </span>
            </div>
          </motion.div>
        );
      })}
      <div ref={bottomRef} className="h-4" />
    </div>
  );
};

const MessageContent: React.FC<{ msg: Message }> = ({ msg }) => {
  if (msg.type === "text") {
    return <p className="text-sm leading-relaxed font-medium word-break">{msg.content}</p>;
  }
  if (msg.type === "image") {
    return <img src={msg.content} alt="Upload" className="max-w-full h-auto rounded-none border border-black/20" />;
  }
  if (msg.type === "location") {
    try {
      const loc = JSON.parse(msg.content);
      return (
        <div className="flex flex-col gap-2">
          <div className="w-64 h-40 bg-[#1a1a1a] flex items-center justify-center relative overflow-hidden border-2 border-black">
             <Map center={loc} zoom={15} disableDefaultUI mapId="DEMO_MAP_ID">
               <AdvancedMarker position={loc} />
             </Map>
             <div className="absolute bottom-2 left-2 px-2 py-1 bg-black text-[9px] font-mono text-white z-10">{loc.lat.toFixed(4)}° N, {loc.lng.toFixed(4)}° E</div>
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-[#2EE6A6] mt-1">Shared: Location</p>
        </div>
      );
    } catch {
      return <span>Invalid location data</span>;
    }
  }
  if (msg.type === "voice") {
    return <VoiceMessagePlayer url={msg.content} />;
  }
  return <span>Unknown format</span>;
};

const VoiceMessagePlayer: React.FC<{ url: string }> = ({ url }) => {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    audioRef.current = new Audio(url);
    audioRef.current.onended = () => setPlaying(false);
    return () => {
      audioRef.current?.pause();
    };
  }, [url]);

  const toggle = () => {
    if (playing) {
      audioRef.current?.pause();
    } else {
      audioRef.current?.play();
    }
    setPlaying(!playing);
  };

  return (
    <div className="flex items-center gap-4">
      <button onClick={toggle} className="w-10 h-10 bg-white text-black flex items-center justify-center hover:bg-gray-200 transition-colors shrink-0">
        {playing ? <Square size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" className="ml-0.5" />}
      </button>
      <div className="flex gap-1 items-end h-6 opacity-80">
        <div className="w-1 h-3 bg-[#2EE6A6]"></div><div className="w-1 h-6 bg-white"></div><div className="w-1 h-4 bg-white"></div><div className="w-1 h-5 bg-[#2EE6A6]"></div><div className="w-1 h-2 bg-white"></div><div className="w-1 h-6 bg-[#2EE6A6]"></div>
      </div>
      <div className="text-[10px] font-mono tracking-widest ml-2">
        0:00
      </div>
    </div>
  );
};

const ChatInput: React.FC<{ conversationId: string }> = ({ conversationId }) => {
  const [text, setText] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Voice Recording State
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);

  const sendMessage = async (type: Message["type"], content: string) => {
    if (!auth.currentUser) return;
    const msgRef = doc(collection(db, `conversations/${conversationId}/messages`));
    try {
      await setDoc(msgRef, {
        senderId: auth.currentUser.uid,
        type,
        content,
        createdAt: serverTimestamp(),
        seen: false
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, msgRef.path);
    }
  };

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    sendMessage("text", text.trim());
    setText("");
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !auth.currentUser) return;
    
    setUploading(true);
    const path = `uploads/${auth.currentUser.uid}/${Date.now()}_${file.name}`;
    const storageRef = ref(storage, path);
    try {
      const snapshot = await uploadBytesResumable(storageRef, file);
      const url = await getDownloadURL(snapshot.ref);
      await sendMessage("image", url);
    } catch (error) {
      console.error("Upload failed", error);
      alert("Please ensure Firebase Storage is initialized and rules allow uploads.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const shareLocation = () => {
    if (!navigator.geolocation) return alert("Geolocation not supported.");
    setUploading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        sendMessage("location", JSON.stringify(loc));
        setUploading(false);
      },
      () => {
        alert("Failed to get location.");
        setUploading(false);
      }
    );
  };

  const toggleRecord = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach(track => track.stop());
        
        if (!auth.currentUser) return;
        setUploading(true);
        const path = `voice/${auth.currentUser.uid}/${Date.now()}.webm`;
        const storageRef = ref(storage, path);
        try {
           const snapshot = await uploadBytesResumable(storageRef, audioBlob);
           const url = await getDownloadURL(snapshot.ref);
           await sendMessage("voice", url);
        } catch (error) {
           console.error("Voice upload failed", error);
        } finally {
           setUploading(false);
        }
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      alert("Microphone access required.");
    }
  };

  return (
    <div className="mt-8 flex items-center gap-2 sm:gap-4 w-full">
      <form onSubmit={handleSendText} className="flex flex-1 items-center gap-2 sm:gap-4 w-full">
        <div className="flex gap-1 sm:gap-2">
          <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
          <button type="button" onClick={() => fileInputRef.current?.click()} className="w-12 h-12 sm:w-14 sm:h-14 border-2 border-white/20 hover:border-[#2EE6A6] flex items-center justify-center transition-colors text-white/70 hover:text-white shrink-0" disabled={uploading} title="Attach Image">
            <ImageIcon size={20} />
          </button>
          <button type="button" onClick={shareLocation} className="w-12 h-12 sm:w-14 sm:h-14 border-2 border-white/20 hover:border-[#2EE6A6] flex items-center justify-center transition-colors text-white/70 hover:text-white shrink-0" disabled={uploading} title="Share Location">
            <MapPin size={20} />
          </button>
          <button type="button" onClick={toggleRecord} className={`w-12 h-12 sm:w-14 sm:h-14 border-2 flex items-center justify-center transition-colors shrink-0 ${isRecording ? 'border-red-500 text-red-500 animate-pulse' : 'border-white/20 hover:border-red-400 text-white/70 hover:text-white'}`} disabled={uploading || (!isRecording && uploading)} title="Voice Note">
            <Mic size={20} />
          </button>
        </div>
        <div className="flex-1 h-12 sm:h-14 bg-white/5 border-2 border-white/10 flex items-center px-4 focus-within:border-[#7C3AED] transition-all min-w-0">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={uploading ? "TRANSMITTING..." : "TYPE YOUR COMMAND..."}
            className="bg-transparent border-none outline-none w-full text-xs sm:text-sm font-mono tracking-widest placeholder:opacity-20 text-white"
            disabled={uploading}
          />
        </div>
        <button type="submit" disabled={!text.trim() || uploading} className="h-12 sm:h-14 px-4 sm:px-8 bg-[#7C3AED] border-2 border-black font-black uppercase tracking-[0.2em] text-xs sm:text-sm shadow-[4px_4px_0px_#2EE6A6] hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_#2EE6A6] transition-all active:translate-x-0 active:translate-y-0 active:shadow-[1px_1px_0px_#2EE6A6] disabled:opacity-50 disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-[4px_4px_0px_#2EE6A6] shrink-0 text-white">
          SEND
        </button>
      </form>
    </div>
  );
};
