import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { ArrowRight, Download } from 'lucide-react';

const ease = [0.22, 1, 0.36, 1];

const roles = ['UI/UX Designer', 'AI Engineer', 'ML Engineer', 'Frontend Developer'];

function RoleRotator() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % roles.length), 2600);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="hero-role">
      <AnimatePresence mode="wait">
        <motion.span
          key={roles[i]}
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -24, opacity: 0 }}
          transition={{ duration: 0.5, ease }}
        >
          {roles[i]}
        </motion.span>
      </AnimatePresence>
      <span className="role-cursor" />
    </div>
  );
}

function RevealLine({ children, delay = 0 }) {
  return (
    <span className="line">
      <motion.span
        initial={{ y: '110%' }}
        animate={{ y: 0 }}
        transition={{ duration: 0.9, delay, ease }}
      >
        {children}
      </motion.span>
    </span>
  );
}

export default function Hero() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const yVisual = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <section className="hero" id="home" ref={ref}>
      <div className="hero-bg">
        <div className="hero-grid" />
        <div className="hero-orb hero-orb-1" />
        <div className="hero-orb hero-orb-2" />
      </div>

      <motion.div className="hero-inner" style={{ opacity }}>
        <div>
          <h1 className="hero-name">
            <RevealLine delay={0.3}>
              KALEESWARAN<span className="accent"> M</span>
            </RevealLine>
          </h1>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.65, ease }}
          >
            <RoleRotator />
          </motion.div>

          <motion.p
            className="hero-headline"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.8, ease }}
          >
            Building products at the intersection of <span className="hl-word">design</span> and{' '}
            <span className="hl-word">intelligence</span>.
          </motion.p>

          <motion.p
            className="hero-desc"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.95, ease }}
          >
            I'm Kaleeswaran — a creative designer and engineer. I design intuitive
            interfaces in Figma, build them with React and modern frontend tools, and
            work with AI & machine learning — from RAG-powered chatbots to
            explainable fraud-detection systems.
          </motion.p>

          <motion.div
            className="hero-ctas"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 1.1, ease }}
          >
            <a href="#projects" className="gold-btn">
              Explore My Work <ArrowRight size={16} />
            </a>
            <a
              href="/Kaleeswaran_M_Resume.pdf"
              download="Kaleeswaran_M_Resume.pdf"
              className="ghost-btn"
            >
              Download Resume <Download size={16} />
            </a>
            <a href="#contact" className="ghost-btn">
              Let's Connect
            </a>
          </motion.div>
        </div>

        {/* Designer-themed floating composition */}
        <motion.div className="hero-visual" style={{ y: yVisual }}>
          <motion.div
            className="hero-canvas"
            initial={{ opacity: 0, scale: 0.85, rotate: -4 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 1.2, delay: 0.9, ease }}
          >
            <div className="hero-panel hero-panel-main">
              <div className="hp-topbar">
                <div className="hp-dots"><i /><i /><i /></div>
                <span className="hp-title">Design Canvas</span>
              </div>
              <div className="hp-canvas-area">
                <div className="hp-wire" />
                <div className="hp-rect r1" />
                <div className="hp-rect r2" />
                <div className="hp-rect r3" />
                <div className="hp-rect r4" />
                <div className="hp-cursor-dot" />
              </div>
              <div className="hp-toolbar">
                <div className="hp-tool active" />
                <div className="hp-tool" />
                <div className="hp-tool" />
                <div className="hp-tool" />
              </div>
            </div>

            <motion.div
              className="hero-panel hero-panel-float float-1"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 1.25, ease }}
            >
              <div className="hpf-label">Skill Matrix</div>
              <div className="hpf-row">
                <span className="hpf-dot" style={{ background: '#c9a84c' }} />
                <div className="hpf-bar"><i style={{ width: '90%' }} /></div>
                <span className="hpf-val">UI/UX</span>
              </div>
              <div className="hpf-row">
                <span className="hpf-dot" style={{ background: '#e2c47a' }} />
                <div className="hpf-bar"><i style={{ width: '75%' }} /></div>
                <span className="hpf-val">AI/ML</span>
              </div>
              <div className="hpf-row">
                <span className="hpf-dot" style={{ background: '#8a6d24' }} />
                <div className="hpf-bar"><i style={{ width: '60%' }} /></div>
                <span className="hpf-val">Code</span>
              </div>
              <div className="hpf-tag"><span className="tag">React · Python · Figma</span></div>
            </motion.div>

            <motion.div
              className="hero-panel hero-panel-mini float-3"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 1.45, ease }}
            >
              <span className="big">AI</span>
              <span className="small">+ Design</span>
            </motion.div>
          </motion.div>
        </motion.div>
      </motion.div>

      <div className="scroll-indicator">
        <span className="si-text">Scroll</span>
        <div className="si-line" />
      </div>
    </section>
  );
}
