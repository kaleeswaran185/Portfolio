import { motion } from 'framer-motion';
import { GraduationCap, Award, Languages } from 'lucide-react';
import Skills from './Skills';
import profilePhoto from '../assets/profile.jpg';

const ease = [0.22, 1, 0.36, 1];

const fadeUp = {
  initial: { opacity: 0, y: 50 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.9, ease },
};

export default function About() {
  return (
    <section className="section" id="about">
      <motion.div className="section-label" {...fadeUp}>About Me</motion.div>
      <div className="about-grid">
        <motion.div
          className="about-portrait"
          initial={{ opacity: 0, x: -60, rotate: -3 }}
          whileInView={{ opacity: 1, x: 0, rotate: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 1, ease }}
        >
          <img
            src={profilePhoto}
            alt="Kaleeswaran M"
            width={608}
            height={702}
            loading="eager"
            decoding="async"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />
          <span className="ap-tag">Kaleeswaran M — Designer & Engineer</span>
        </motion.div>

        <div className="about-text">
          <motion.h2 className="section-title" {...fadeUp}>
            Behind The <em>Designs</em>
          </motion.h2>

          <motion.p
            className="lead"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.9, delay: 0.1, ease }}
          >
            Hello! I'm Kaleeswaran — a designer and engineer pursuing a B.Tech in
            Artificial Intelligence and Data Science, working across UI/UX design,
            frontend development, and machine learning.
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.9, delay: 0.2, ease }}
          >
            On the design side, I create <strong>clean, user-friendly interfaces</strong>
            focused on usability, visual hierarchy, responsive layouts, and
            interactive prototyping in <strong>Figma</strong>. On the engineering
            side, I build real products with <strong>React, HTML, CSS, and Python</strong> —
            including AI-powered applications like document-grounded medical chatbots
            and explainable fraud-detection dashboards.
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.9, delay: 0.3, ease }}
          >
            My approach combines <strong>design thinking with engineering rigor</strong> —
            understanding how interfaces feel, how models behave, and how the two come
            together to build experiences that are both beautiful and genuinely useful.
          </motion.p>

          {/* Education */}
          <motion.div
            className="edu-card"
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.9, ease }}
          >
            <div className="edu-icon"><GraduationCap size={24} /></div>
            <div>
              <h4>Bannari Amman Institute of Technology</h4>
              <div className="edu-sub">B.Tech – Artificial Intelligence and Data Science</div>
              <div className="edu-meta">
                <span className="tag">2023 – 2027 (Expected)</span>
                <span className="tag">CGPA: 7.0</span>
              </div>
            </div>
          </motion.div>

          {/* Languages */}
          <motion.div
            className="lang-row"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.9, delay: 0.15, ease }}
          >
            <Languages size={22} color="#c9a84c" style={{ alignSelf: 'center' }} />
            <div className="lang-pill">
              English
              <small>Professional</small>
            </div>
            <div className="lang-pill">
              Tamil
              <small>Native</small>
            </div>
          </motion.div>

          {/* Award */}
          <motion.div
            className="award-card"
            initial={{ opacity: 0, y: 50, scale: 0.96 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 1, ease }}
          >
            <div className="award-icon"><Award size={30} /></div>
            <div>
              <h4>1st Prize — UI/UX Challenge 2025</h4>
              <p>Awarded for outstanding performance in a competitive UI/UX design challenge.</p>
              <span className="award-org">AceReframe · AceInt AI – Bootcoding</span>
            </div>
          </motion.div>
        </div>
      </div>

      <Skills />
    </section>
  );
}
