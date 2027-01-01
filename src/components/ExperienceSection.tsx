import { useState } from "react";
import ExperienceData from "@/data/experience";
import Emphasis from "@/components/Emphasis";

type Exp = (typeof ExperienceData.items)[number];

function formatPeriod({ from, to }: Exp["period"]): string {
  const month = (d: Date) => d.toLocaleDateString("en-US", { month: "short" });
  if (!to) return `${month(from)} ${from.getFullYear()} – Present`;
  const start =
    from.getFullYear() === to.getFullYear()
      ? month(from)
      : `${month(from)} ${from.getFullYear()}`;
  return `${start} – ${month(to)} ${to.getFullYear()}`;
}

// One row per job; clicking it opens the full points underneath. Rows open
// independently, so opening one never moves the row that was clicked.
export default function ExperienceSection() {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const toggle = (slug: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (!next.delete(slug)) next.add(slug);
      return next;
    });

  return (
    <section id="experience" className="experience-page tex2jax_ignore">
      <h1 className="section-title">Experience</h1>
      <div className="xp-list">
        {ExperienceData.items.map((exp) => {
          const isOpen = open.has(exp.slug);
          const id = `xp-${exp.slug}`;
          return (
            <div key={exp.slug} className="xp-item">
              <h2>
                <button className="xp-row" aria-expanded={isOpen} aria-controls={id} onClick={() => toggle(exp.slug)}>
                  <span>
                    <span className="xp-company">
                      <img className="xp-mark" src={exp.mark} alt="" width={20} height={20} />
                      {exp.company}
                    </span>
                    <span className="xp-role">{exp.name}</span>
                  </span>
                  <span className="xp-headline">{exp.headline}</span>
                  <span className="xp-period">{formatPeriod(exp.period)}</span>
                </button>
              </h2>
              <div id={id} className={`xp-fold ${isOpen ? "open" : ""}`}>
                <div className="xp-fold__inner">
                  <div className="xp-details">
                    <ul>
                      {exp.highlights.map((point) => (
                        <li key={point}>
                          <Emphasis text={point} />
                        </li>
                      ))}
                    </ul>
                    {exp.links[0] && (
                      <a href={exp.links[0].to} target="_blank" rel="noopener noreferrer">
                        {new URL(exp.links[0].to).hostname}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
