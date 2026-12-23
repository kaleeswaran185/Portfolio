import { motion } from 'framer-motion';
import { skills } from '../data/skills';

const ease = [0.22, 1, 0.36, 1];

export default function Skills() {
  return (
    <div className="skills-wrap">
      <motion.div
        className="section-label"
        initial={{ opacity: 0, x: -30 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.8, ease }}
      >
        Toolkit & Skills
      </motion.div>
      <motion.h3
        className="section-title"
        style={{ fontSize: 'clamp(1.8rem, 3.5vw, 2.6rem)', marginBottom: 50 }}
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-60px' }}
        transition={{ duration: 0.9, ease }}
      >
        What I Bring <em>To The Table</em>
      </motion.h3>

      {skills.map((group, gi) => (
        <motion.div
          className="skill-group"
          key={group.group}
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.8, delay: gi * 0.08, ease }}
        >
          <div className="skill-group-title">
            <h4>{group.group}</h4>
            <span className="sg-line" />
            <span className="sg-count">{String(group.items.length).padStart(2, '0')}</span>
          </div>
          <div className="skill-tags">
            {group.items.map((item, ii) => (
              <motion.span
                className="skill-tag"
                key={item}
                initial={{ opacity: 0, scale: 0.85 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: gi * 0.08 + ii * 0.04, ease }}
              >
                {item}
              </motion.span>
            ))}
          </div>
        </motion.div>
      ))}
    </div>
  );
}
