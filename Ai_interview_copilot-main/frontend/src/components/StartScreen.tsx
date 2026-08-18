import { motion, AnimatePresence } from "framer-motion";
import { useApp } from "@/store/app";

export function StartScreen() {
  const { started, setStarted } = useApp();

  return (
    <AnimatePresence>
      {!started && (
        <motion.div
          id="start"
          initial={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.08 }}
          transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="s-star tl">✦</div>
          <div className="s-star br">✦</div>
          <div className="s-diamond">◆</div>
          <motion.h1
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.1 }}
          >
            AI INTERVIEW
            <br />
            <em>COPILOT</em>
          </motion.h1>
          <motion.p
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 0.75 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            Real-time AI assistance during interviews
          </motion.p>
          <motion.button
            className="btn-start"
            onClick={() => setStarted(true)}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.45 }}
            whileHover={{ y: -3, x: -3 }}
            whileTap={{ scale: 0.95 }}
          >
            START
          </motion.button>
          <motion.div
            className="s-note"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            transition={{ duration: 0.6, delay: 0.6 }}
          >
            🎧 Use headphones for best experience
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
