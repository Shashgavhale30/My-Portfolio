function ProjectCard({ project }) {
  return (
    <div className="project-card">
      <h3>{project.title}</h3>
      <p>{project.desc}</p>
      <span>{project.tech}</span>
      <a href={project.link} target="_blank" rel="noreferrer">
        View Project
      </a>
    </div>
  );
}
export default ProjectCard;
