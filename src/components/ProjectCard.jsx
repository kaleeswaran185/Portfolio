import { motion } from 'framer-motion';
import { ArrowUpRight, ExternalLink } from 'lucide-react';
import ProjectVisual from './ProjectVisual';
import { FigmaIcon, GithubIcon } from './BrandIcons';

const ease = [0.22, 1, 0.36, 1];

export default function ProjectCard({ project, index, onOpen }) {
  const canHoverTilt = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const openModal = () => onOpen(project);

  return (
    <motion.article
      className="project-card"
      initial={{ opacity: 0, y: 60 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.9, delay: (index % 2) * 0.15, ease }}
      onMouseMove={(e) => {
        if (!canHoverTilt()) return;
        const r = e.currentTarget.getBoundingClientRect();
        const rx = ((e.clientY - r.top) / r.height - 0.5) * -6;
        const ry = ((e.clientX - r.left) / r.width - 0.5) * 6;
        e.currentTarget.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = '';
      }}
    >
      <button
        type="button"
        className="project-visual project-visual-btn"
        onClick={openModal}
        aria-label={`Open details for ${project.title}`}
      >
        <span className="project-kind">
          {{ 'case-study': 'Case Study', frontend: 'Frontend Build', ai: 'AI / ML System' }[project.kind] || project.kind}
        </span>
        <span className="project-number">{project.number}</span>
        <div className="pv-inner">
          <ProjectVisual type={project.visual} />
        </div>
      </button>

      <div className="project-info">
        <div className="project-category">{project.category}</div>
        <h3>
          <button type="button" className="project-title-btn" onClick={openModal}>
            {project.title}
          </button>
        </h3>
        <p>{project.description}</p>
        <div className="project-tools">
          {project.tools.slice(0, 4).map((t) => (
            <span className="tag" key={t}>{t}</span>
          ))}
          {project.tools.length > 4 && (
            <span className="tag more">+{project.tools.length - 4} more</span>
          )}
        </div>
        <div className="project-footer">
          <button type="button" className="view-project" onClick={openModal}>
            View Project <ArrowUpRight size={15} />
          </button>
          <div className="project-footer-actions">
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="project-ext-link"
                aria-label={`${project.title} GitHub repository`}
                title="View on GitHub"
              >
                <GithubIcon size={15} />
              </a>
            )}
            {project.demoUrl && (
              <a
                href={project.demoUrl}
                target="_blank"
                rel="noreferrer"
                className="project-ext-link"
                aria-label={`${project.title} live demo`}
                title="Live Demo"
              >
                <ExternalLink size={15} />
              </a>
            )}
            {project.figmaUrl && (
              <a
                href={project.figmaUrl}
                target="_blank"
                rel="noreferrer"
                className="project-ext-link"
                aria-label={`${project.title} Figma prototype`}
                title="Figma Prototype"
              >
                <FigmaIcon size={15} />
              </a>
            )}
            <button
              type="button"
              className="project-arrow"
              onClick={openModal}
              aria-label={`Inspect ${project.title}`}
            >
              <ArrowUpRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
