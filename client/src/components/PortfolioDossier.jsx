import { useState, useEffect } from "react";
import { METRO_ZONES, resumeData } from "../data/resumeData";
import Contact from "../pages/Contact";

function PortfolioDossier({
  isOpen,
  initialTab,
  unlockedZoneIds,
  onUnlockAll,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState(initialTab || "origin");

  useEffect(() => {
    if (initialTab) {
      const mapped = initialTab === "summary" ? "origin" : initialTab;
      setActiveTab(mapped);
    }
  }, [initialTab]);

  if (!isOpen) return null;

  return (
    <div className="dossier-backdrop" onClick={onClose}>
      <div className="dossier-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="dossier-header">
          <div className="dossier-brand-wrap">
            <img
              src={resumeData.photos.profile}
              alt={resumeData.name}
              className="dossier-avatar-img"
            />
            <div>
              <div className="dossier-kicker">
                🏆 {resumeData.headlineBadge} • {resumeData.location}
              </div>
              <h2>{resumeData.name}</h2>
              <p className="dossier-subtitle">{resumeData.role}</p>
            </div>
          </div>

          <div className="dossier-header-links">
            <a href={resumeData.links.github} target="_blank" rel="noreferrer">
              GitHub ↗
            </a>
            <a href={resumeData.links.linkedin} target="_blank" rel="noreferrer">
              LinkedIn ↗
            </a>
            <a href={resumeData.links.resume} target="_blank" rel="noreferrer" className="resume-dl">
              Resume PDF ↗
            </a>
            {unlockedZoneIds.length < METRO_ZONES.length && (
              <button type="button" className="unlock-all-btn" onClick={onUnlockAll}>
                🔓 Unlock All
              </button>
            )}
            <button type="button" className="close-dossier-btn" onClick={onClose}>
              ✕ Back to Game
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="dossier-tabs">
          {METRO_ZONES.map((z) => {
            const unlocked = unlockedZoneIds.includes(z.id);
            return (
              <button
                key={z.id}
                type="button"
                className={`dossier-tab ${activeTab === z.id ? "active" : ""}`}
                onClick={() => setActiveTab(z.id)}
              >
                <span>{z.zoneNumber}</span>
                <span>{z.id.toUpperCase()}</span>
                <span className="tab-badge">{unlocked ? "✓" : "OPEN"}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="dossier-body">
          {activeTab === "origin" && (
            <div className="dossier-section">
              <div className="dossier-grid-2">
                <div className="glass-card">
                  <h3>⚡ Profile Summary</h3>
                  <p>{resumeData.summary}</p>
                  <div className="contact-chips">
                    <span>📍 {resumeData.location}</span>
                    <span>📞 {resumeData.phone}</span>
                    <span>✉ {resumeData.email}</span>
                  </div>
                </div>

                <div className="glass-card">
                  <h3>🎓 Education</h3>
                  <div className="edu-box">
                    <div className="edu-school">{resumeData.education.institute}</div>
                    <div className="edu-deg">{resumeData.education.degree}</div>
                    <div className="edu-meta">
                      <span>CGPA: {resumeData.education.cgpa}</span>
                      <span>{resumeData.education.expected}</span>
                    </div>
                  </div>

                  <h3 style={{ marginTop: "18px" }}>📜 Certifications</h3>
                  <ul className="compact-list">
                    {resumeData.certifications.map((cert, i) => (
                      <li key={i}>{cert}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {activeTab === "skills" && (
            <div className="dossier-section">
              <div className="skills-grid">
                {resumeData.skillGroups.map((group) => (
                  <div
                    key={group.category}
                    className="glass-card skill-group-card"
                    style={{ borderTop: `3px solid ${group.color}` }}
                  >
                    <h3 style={{ color: group.color }}>{group.category}</h3>
                    <div className="skill-pill-wrap">
                      {group.items.map((item) => (
                        <span key={item} className="skill-chip">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "experience" && (
            <div className="dossier-section">
              {resumeData.experience.map((exp, i) => (
                <div key={i} className="glass-card exp-card">
                  <div className="exp-top">
                    <div>
                      <h3>{exp.role}</h3>
                      <div className="exp-company">{exp.company}</div>
                    </div>
                    <div className="exp-right">
                      <span className="exp-duration">{exp.duration}</span>
                      <span className="exp-highlight">{exp.highlight}</span>
                    </div>
                  </div>
                  <ul className="exp-points">
                    {exp.points.map((pt, idx) => (
                      <li key={idx}>{pt}</li>
                    ))}
                  </ul>
                </div>
              ))}

              <div className="glass-card" style={{ marginTop: "16px" }}>
                <h3>🧭 Leadership &amp; Community</h3>
                <div className="leadership-grid">
                  {resumeData.leadership.map((item, idx) => (
                    <div key={idx} className="leader-item">
                      <strong>{item.role}</strong>
                      <span className="leader-period">{item.period}</span>
                      <p>{item.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "projects" && (
            <div className="dossier-section">
              <div className="projects-grid">
                {resumeData.projects.map((proj) => (
                  <div
                    key={proj.id}
                    className="glass-card project-dossier-card"
                    style={{ borderLeft: `4px solid ${proj.accent}` }}
                  >
                    <div className="proj-head">
                      <span className="proj-tag" style={{ background: proj.accent }}>
                        {proj.tag}
                      </span>
                      <span className="proj-year">{proj.year}</span>
                    </div>
                    <h3>{proj.title}</h3>
                    <ul className="proj-bullets">
                      {proj.points.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                    <div className="proj-stack">
                      {proj.stack.map((tech) => (
                        <span key={tech}>{tech}</span>
                      ))}
                    </div>
                    <div className="proj-footer">
                      <a href={proj.github} target="_blank" rel="noreferrer">
                        View Repository on GitHub ↗
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "trophy" && (
            <div className="dossier-section">
              <div className="trophy-grid">
                {resumeData.achievements.map((ach, i) => (
                  <div
                    key={i}
                    className="glass-card trophy-card"
                    style={{ borderColor: ach.color }}
                  >
                    <span className="trophy-badge" style={{ color: ach.color }}>
                      🏆 {ach.badge}
                    </span>
                    <h4>{ach.title}</h4>
                  </div>
                ))}
              </div>

              <div className="glass-card" style={{ marginTop: "18px" }}>
                <h3>📸 Moments &amp; Highlights</h3>
                <div className="dossier-gallery-grid">
                  {[
                    { src: resumeData.photos.sihAward, caption: "Smart India Hackathon Award Stage" },
                    { src: resumeData.photos.jitStartup, caption: "JIT Startup Hackathon 1st Winner" },
                    { src: resumeData.photos.networkBit, caption: "Technical Head — Network BIT Forum" },
                    { src: resumeData.photos.ngo, caption: "Coordinator — Light Wardha NGO" },
                    { src: resumeData.photos.readersClub, caption: "BIT Reader's Club & Student Team" },
                    { src: resumeData.photos.bitCampus, caption: "Bajaj Institute of Technology, Wardha" },
                  ].map((photo) => (
                    <figure key={photo.src} className="dossier-gallery-card">
                      <img src={photo.src} alt={photo.caption} />
                      <figcaption>{photo.caption}</figcaption>
                    </figure>
                  ))}
                </div>
              </div>

              <div className="glass-card" style={{ marginTop: "18px" }}>
                <h3>📡 Direct Transmission (Contact Shashwati)</h3>
                <Contact />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default PortfolioDossier;
