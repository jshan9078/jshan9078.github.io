// The full site content as plain text, for crawlers and AI agents. The site
// is client-rendered, so it is empty without JavaScript. toMarkdown() becomes /llms.txt; toNoscript() (home)
// and pageNoscript() (projects, blog posts) are the fallback any visitor without
// JavaScript sees. All are public and built from the same data as the site.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const SITE = "https://jshan9078.github.io";
export const LINKS = [
  ["GitHub", "https://github.com/jshan9078"],
  ["LinkedIn", "https://www.linkedin.com/in/jonathanshan1/"],
  ["X", "https://x.com/jshan9078"],
];

const month = (d) =>
  d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
const period = ({ from, to }) => `${month(from)} to ${to ? month(to) : "present"}`;
const plain = (t) => t.replace(/\*\*/g, "");
const skillsOf = (x) => x.skills.map((s) => s.name).join(", ");

// One-line bio; also the home page's meta description.
export function bio({ base, experience }) {
  const interned = experience
    .filter((e) => /intern/i.test(e.name))
    .map((e) => e.company.replace(/ \(.*\)$/, ""));
  const last = interned.pop();
  return `${base.firstName} ${base.lastName} is a CS student at the University of Waterloo with software engineering internships at ${interned.join(", ")}, and ${last}. Interested in ${base.interests}.`;
}

export function toMarkdown({ base, experience, projects, blogs }) {
  const jobs = experience.map((e) =>
    [
      `### ${e.company}: ${e.name}`,
      "",
      [period(e.period), e.location, e.description].filter(Boolean).join(". "),
      "",
      `${e.headline}.`,
      "",
      ...e.highlights.map((h) => `- ${plain(h)}`),
      `- Skills: ${skillsOf(e)}`,
    ].join("\n"),
  );
  return `# ${base.firstName} ${base.lastName}

> ${bio({ base, experience })}

Plain text version of ${SITE}.

${LINKS.map(([label, to]) => `- [${label}](${to})`).join("\n")}

## Experience

${jobs.join("\n\n")}

## Projects

${projects.map((p) => `- [${p.name}](${SITE}/projects/${p.slug}/): ${p.shortDescription}`).join("\n")}

## Blog

${blogs.map((b) => `- [${b.title}](${SITE}/blog/${b.slug}/): ${b.excerpt}`).join("\n")}
`;
}

export function toNoscript({ base, experience, projects, blogs }, esc) {
  const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
  const link = (to, label) => `<a href="${esc(to)}">${esc(label)}</a>`;
  const jobs = experience
    .map(
      (e) =>
        `<h3>${esc(e.company)}: ${esc(e.name)}</h3><p>${esc(
          [period(e.period), e.location, e.description].filter(Boolean).join(". "),
        )}</p><p>${esc(e.headline)}.</p>${list([...e.highlights.map((h) => esc(plain(h))), `Skills: ${esc(skillsOf(e))}`])}`,
    )
    .join("\n");
  return `<noscript>
<h1>${esc(base.firstName)} ${esc(base.lastName)}</h1>
<p>${esc(bio({ base, experience }))}</p>
<p>${LINKS.map(([label, to]) => link(to, label)).join(" ")} ${link("/llms.txt", "Plain text version")}</p>
<h2>Experience</h2>
${jobs}
<h2>Projects</h2>
${list(projects.map((p) => `${link(`/projects/${p.slug}/`, p.name)}: ${esc(p.shortDescription ?? "")}`))}
<h2>Blog</h2>
${list(blogs.map((b) => `${link(`/blog/${b.slug}/`, b.title)}: ${esc(b.excerpt)}`))}
</noscript>`;
}

// Full text of one project or blog post. `title` is omitted for posts, whose
// markdown already starts with its own heading.
export function pageNoscript({ base, title, markdown, links = [] }, esc) {
  const body = renderToStaticMarkup(
    createElement(ReactMarkdown, { remarkPlugins: [remarkGfm] }, markdown),
  );
  return `<noscript>
<p><a href="/">${esc(base.firstName)} ${esc(base.lastName)}</a></p>
${title ? `<h1>${esc(title)}</h1>` : ""}
${body}
${links.length ? `<p>${links.map((l) => `<a href="${esc(l.to)}">${esc(l.label)}</a>`).join(" ")}</p>` : ""}
</noscript>`;
}
