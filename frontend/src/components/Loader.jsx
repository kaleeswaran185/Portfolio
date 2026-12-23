import { useEffect } from 'react';
import { motion } from 'framer-motion';

export default function Loader({ onDone }) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onDone();
      return undefined;
    }
    const timer = setTimeout(onDone, 900);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <motion.div
      className="loader"
      aria-hidden="true"
      exit={{ y: '-100%', opacity: 0 }}
      transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
    >
      <div className="loader-name">
        {'KALEESWARAN'.split('').map((ch, i) => (
          <motion.span
            key={i}
            initial={{ y: '110%' }}
            animate={{ y: 0 }}
            transition={{ delay: i * 0.025, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          >
            {ch}
          </motion.span>
        ))}
      </div>
      <div className="loader-bar">
        <motion.i
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.75, ease: 'easeInOut', delay: 0.1 }}
        />
      </div>
      <motion.p
        className="loader-role"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.25, duration: 0.4 }}
      >
        Designer &amp; Engineer
      </motion.p>
    </motion.div>
  );
}
