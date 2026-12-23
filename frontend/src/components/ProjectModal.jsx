import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle2, ExternalLink } from 'lucide-react';
import ProjectVisual from './ProjectVisual';
import { FigmaIcon, GithubIcon } from './BrandIcons';

export default function ProjectModal({ project, onClose }) {
  const modalRef = useRef(null);
  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);

  useEffect(() => {
    if (!project) return undefined;

    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 50);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll(
          'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [project, onClose]);

  const hasLinks = Boolean(project?.githubUrl || project?.demoUrl || project?.figmaUrl);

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
            ref={modalRef}
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            initial={{ opacity: 0, y: 60, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.97 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              ref={closeBtnRef}
              type="button"
              className="modal-close"
              onClick={onClose}
              aria-label="Close project details"
            >
              <X size={20} />
            </button>
            <div className="modal-visual">
              <div className="project-visual" style={{ aspectRatio: '16/8' }}>
                <ProjectVisual type={project.visual} />
              </div>
            </div>
            <div className="modal-body">
              <div className="modal-category">{project.category} — {project.number}</div>
              <h3 id="project-modal-title">{project.title}</h3>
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

              <div className="modal-section-title">Tools &amp; Technologies</div>
              <div className="modal-tools">
                {project.tools.map((t) => (
                  <span className="tag" key={t}>{t}</span>
                ))}
              </div>

              {hasLinks ? (
                <div className="modal-links">
                  {project.githubUrl && (
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="gold-btn modal-link-btn"
                    >
                      <GithubIcon size={16} /> View Repository
                    </a>
                  )}
                  {project.demoUrl && (
                    <a
                      href={project.demoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="ghost-btn modal-link-btn"
                    >
                      <ExternalLink size={16} /> Live Demo
                    </a>
                  )}
                  {project.figmaUrl && (
                    <a
                      href={project.figmaUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="ghost-btn modal-link-btn"
                    >
                      <FigmaIcon size={16} /> Figma Prototype
                    </a>
                  )}
                </div>
              ) : (
                <p className="modal-note">
                  {project.kind === 'case-study'
                    ? 'Figma UI/UX case study — prototype link available on request via the contact form.'
                    : 'Private or offline build — walk-through available on request via the contact form.'}
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
