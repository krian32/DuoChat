import React from "react";
import { useAuth } from "./AuthProvider";
import { LogIn } from "lucide-react";
import { motion } from "motion/react";

export const Login: React.FC = () => {
  const { signIn } = useAuth();

  return (
    <div className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden bg-[#0a0a0a] text-white font-sans">
      {/* Background decorations */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#7C3AED] rounded-full blur-[120px] opacity-20 pointer-events-none transform translate-x-1/4 -translate-y-1/4" />
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-[#2EE6A6] rounded-full blur-[100px] opacity-10 pointer-events-none transform -translate-x-1/4 translate-y-1/4" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md bg-[#0a0a0a]/80 backdrop-blur-md border-2 border-[#7C3AED] p-8 z-10 shadow-[8px_8px_0px_rgba(46,230,166,0.5)]"
      >
        <div className="text-center mb-8">
          <h1 className="text-4xl font-black uppercase tracking-tighter mb-2">
            Duo<span className="text-[#2EE6A6]">Chat</span>
          </h1>
          <p className="opacity-50 font-mono text-sm uppercase tracking-widest">
            Private 2-User Session
          </p>
        </div>

        <button
          onClick={signIn}
          className="w-full bg-[#7C3AED] text-white border-2 border-black font-black py-4 px-6 uppercase tracking-[0.2em] shadow-[4px_4px_0px_#2EE6A6] hover:translate-x-[-2px] hover:translate-y-[-2px] hover:shadow-[6px_6px_0px_#2EE6A6] active:translate-x-0 active:translate-y-0 active:shadow-[1px_1px_0px_#2EE6A6] transition-all flex items-center justify-center gap-3 text-sm"
        >
          <LogIn size={20} />
          AUTHENTICATE
        </button>

        <p className="text-[10px] text-white/40 mt-8 text-center font-mono uppercase tracking-widest">
          Strictly limited to Two peers.
        </p>
      </motion.div>
    </div>
  );
};
