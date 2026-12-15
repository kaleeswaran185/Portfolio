import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import ProjectVisual from './ProjectVisual';

const ease = [0.22, 1, 0.36, 1];

export default function ProjectCard({ project, index, onOpen }) {
  return (
    <motion.article
      className="project-card"
      initial={{ opacity: 0, y: 60 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.9, delay: (index % 2) * 0.15, ease }}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const rx = ((e.clientY - r.top) / r.height - 0.5) * -6;
        const ry = ((e.clientX - r.left) / r.width - 0.5) * 6;
        e.currentTarget.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = '';
      }}
    >
      <div className="project-visual">
        <span className="project-kind">
          {{ 'case-study': 'Case Study', frontend: 'Frontend Build', ai: 'AI / ML System' }[project.kind] || project.kind}
        </span>
        <span className="project-number">{project.number}</span>
        <div className="pv-inner">
          <ProjectVisual type={project.visual} />
        </div>
      </div>

      <div className="project-info">
        <div className="project-category">{project.category}</div>
        <h3>{project.title}</h3>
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
          <button className="view-project" onClick={() => onOpen(project)}>
            View Project <ArrowUpRight size={15} />
          </button>
          <span className="project-arrow"><ArrowUpRight size={16} /></span>
        </div>
      </div>
    </motion.article>
  );
}
