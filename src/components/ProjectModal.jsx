import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle2 } from 'lucide-react';
import ProjectVisual from './ProjectVisual';

export default function ProjectModal({ project, onClose }) {
  return (
    <AnimatePresence>
      {project && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="modal"
            initial={{ opacity: 0, y: 60, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.97 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <button className="modal-close" onClick={onClose} aria-label="Close">
              <X size={20} />
            </button>
            <div className="modal-visual">
              <div className="project-visual" style={{ aspectRatio: '16/8' }}>
                <ProjectVisual type={project.visual} />
              </div>
            </div>
            <div className="modal-body">
              <div className="modal-category">{project.category} — {project.number}</div>
              <h3>{project.title}</h3>
              <p className="modal-desc">{project.description}</p>

              {project.contributions.length > 0 && (
                <>
                  <div className="modal-section-title">Key Contributions</div>
                  <ul className="modal-contrib">
                    {project.contributions.map((c) => (
                      <li key={c}>
                        <CheckCircle2 size={15} />
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              <div className="modal-section-title">Tools & Technologies</div>
              <div className="modal-tools">
                {project.tools.map((t) => (
                  <span className="tag" key={t}>{t}</span>
                ))}
              </div>

              {project.kind !== 'case-study' && (
                <p className="modal-note">
                  {project.kind === 'ai'
                    ? 'AI / engineering project — links and live demos will appear here once available.'
                    : 'Supporting interface-development project — links and live demos will appear here once available.'}
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
