"""Safe starter website generator built strictly from the approved DevBrief specification.

All user/AI text is HTML-escaped with html.escape(). Zero raw AI-generated scripts are emitted.
Supports both single-file HTML preview and multi-file ZIP/HTML/CSS/JS source exports.
"""

from html import escape
from io import BytesIO
import zipfile

from app.models import FeatureRecommendation, Project, ProjectBrief


def _extract_site_data(
    project: Project,
    brief: ProjectBrief,
    features: list[FeatureRecommendation],
) -> dict[str, object]:
    title = brief.title or project.title
    category = project.category
    overview = brief.overview or project.original_description
    problem = brief.problem_statement or ""

    pages = [p.strip() for p in (brief.website_pages or []) if p and p.strip()]
    if not pages:
        pages = ["Home", "Features", "About", "Contact"]

    feature_cards: list[tuple[str, str]] = []
    for f in features:
        if f.selection != "no":
            feature_cards.append((f.name, f.description))
    if not feature_cards:
        for req in (brief.functional_requirements or [])[:6]:
            feature_cards.append(("Core Feature", req))

    return {
        "title": title,
        "category": category,
        "overview": overview,
        "problem": problem,
        "pages": pages[:6],
        "features": feature_cards[:9],
        "objectives": [str(x) for x in (brief.objectives or [])[:6]],
        "roles": [str(x) for x in (brief.user_roles or [])[:6]],
        "tech": [str(x) for x in (brief.technical_requirements or [])[:8]],
        "version": brief.version_number,
    }


def _build_css() -> str:
    return """:root {
  --forest: #285943;
  --primary: #789B82;
  --sage: #A8BFA8;
  --sage-light: #EEF2EB;
  --bg: #F6F5EF;
  --text: #26332C;
  --muted: #68766C;
  --border: #DFE6DD;
}
* { box-sizing: border-box; margin: 0; padding: 0; }
html { scroll-behavior: smooth; }
body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif;
  background: var(--bg);
  color: var(--text);
  line-height: 1.6;
}
header {
  position: sticky; top: 0; z-index: 10;
  background: rgba(246,245,239,0.92);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border);
}
.container { max-width: 1100px; margin: 0 auto; padding: 0 24px; }
.nav { display: flex; justify-content: space-between; align-items: center; padding: 16px 0; gap: 16px; flex-wrap: wrap; }
.brand { font-weight: 800; font-size: 1.15rem; color: var(--forest); text-decoration: none; }
.nav-toggle { display: none; border: 1px solid var(--border); background: #fff; color: var(--forest); border-radius: 8px; padding: 6px 10px; font-weight: 600; cursor: pointer; }
.nav-links { display: flex; gap: 18px; flex-wrap: wrap; }
.nav-link { text-decoration: none; color: var(--text); font-size: 0.9rem; font-weight: 500; }
.nav-link:hover { color: var(--forest); }
.hero {
  background: linear-gradient(135deg, #285943 0%, #4E7A61 55%, #789B82 100%);
  color: #fff;
  padding: 88px 0 80px;
  text-align: center;
}
.eyebrow {
  display: inline-block; padding: 6px 14px; border-radius: 999px;
  background: rgba(255,255,255,0.16); font-size: 0.78rem; font-weight: 700;
  letter-spacing: 0.04em; text-transform: uppercase;
}
.hero h1 { font-size: clamp(2rem, 4vw, 3rem); margin: 18px auto 14px; max-width: 780px; line-height: 1.15; }
.hero p { max-width: 680px; margin: 0 auto; color: #EEF2EB; font-size: 1.05rem; }
.btn {
  display: inline-block; margin-top: 28px; background: #F6F5EF; color: var(--forest);
  padding: 12px 26px; border-radius: 12px; font-weight: 700; text-decoration: none;
  border: none; cursor: pointer;
}
.btn:hover { background: #fff; }
section { padding: 60px 0; }
.section-tint { background: var(--sage-light); border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
h2 { font-size: 1.6rem; color: var(--text); margin-bottom: 10px; }
.lead { color: var(--muted); max-width: 740px; margin-bottom: 24px; }
.grid { display: grid; gap: 20px; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
.card {
  background: #fff; border: 1px solid var(--border); border-radius: 16px;
  padding: 22px; box-shadow: 0 4px 20px -6px rgba(40,89,67,0.08);
}
.card-badge { font-size: 0.7rem; font-weight: 700; color: var(--primary); text-transform: uppercase; letter-spacing: 0.06em; }
.card h3 { margin: 6px 0 8px; font-size: 1.05rem; color: var(--forest); }
.card p { font-size: 0.9rem; color: var(--muted); }
ul.clean { padding-left: 20px; color: var(--text); }
ul.clean li { margin-bottom: 8px; }
.pills { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 12px; }
.pill {
  background: #fff; border: 1px solid var(--sage); color: var(--forest);
  padding: 6px 14px; border-radius: 999px; font-size: 0.82rem; font-weight: 600;
}
.pill.tech { background: var(--forest); border-color: var(--forest); color: #fff; }
footer {
  border-top: 1px solid var(--border); background: #fff; padding: 28px 0;
  text-align: center; color: var(--muted); font-size: 0.85rem;
}
@media (max-width: 720px) {
  .nav-toggle { display: inline-flex; }
  .nav-links { display: none; width: 100%; flex-direction: column; padding-top: 8px; }
  .nav-links.open { display: flex; }
}
"""


def _build_js() -> str:
    return """// Safe starter interactivity generated by DevBrief
document.addEventListener("DOMContentLoaded", function () {
  var toggle = document.getElementById("nav-toggle");
  var menu = document.getElementById("nav-links");
  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      menu.classList.toggle("open");
    });
  }
  var yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
});
"""


def _build_body_markup(data: dict[str, object]) -> tuple[str, str]:
    title = escape(str(data["title"]))
    category = escape(str(data["category"]))
    overview = escape(str(data["overview"]))
    problem = escape(str(data["problem"]))
    pages: list[str] = data["pages"]  # type: ignore[assignment]
    features: list[tuple[str, str]] = data["features"]  # type: ignore[assignment]
    objectives: list[str] = data["objectives"]  # type: ignore[assignment]
    roles: list[str] = data["roles"]  # type: ignore[assignment]
    tech: list[str] = data["tech"]  # type: ignore[assignment]
    version = data["version"]

    nav_links = "\n".join(
        f'<a href="#section-{i}" class="nav-link">{escape(pg)}</a>'
        for i, pg in enumerate(pages)
    )
    feature_cards = "\n".join(
        f"""
        <div class="card">
          <div class="card-badge">Feature</div>
          <h3>{escape(name)}</h3>
          <p>{escape(desc)}</p>
        </div>"""
        for name, desc in features
    )
    objectives_html = "\n".join(f"<li>{escape(item)}</li>" for item in objectives)
    roles_html = "\n".join(f'<span class="pill">{escape(role)}</span>' for role in roles)
    tech_html = "\n".join(f'<span class="pill tech">{escape(t)}</span>' for t in tech)

    body = f"""  <header>
    <div class="container nav">
      <a href="#section-0" class="brand">{title}</a>
      <button id="nav-toggle" class="nav-toggle" type="button" aria-label="Toggle navigation">Menu</button>
      <nav id="nav-links" class="nav-links">{nav_links}</nav>
    </div>
  </header>

  <main>
    <div class="hero" id="section-0">
      <div class="container">
        <span class="eyebrow">{category} · Built with DevBrief</span>
        <h1>{title}</h1>
        <p>{overview}</p>
        <a href="#features" class="btn">Explore Features</a>
      </div>
    </div>

    <section id="features">
      <div class="container">
        <h2>Core Features</h2>
        <p class="lead">{problem}</p>
        <div class="grid">{feature_cards}</div>
      </div>
    </section>

    <section class="section-tint" id="section-1">
      <div class="container grid">
        <div class="card">
          <h3>Objectives</h3>
          <ul class="clean">{objectives_html or '<li>Deliver a fast, responsive web experience.</li>'}</ul>
        </div>
        <div class="card">
          <h3>User Roles &amp; Stack</h3>
          <div class="pills">{roles_html or '<span class="pill">User</span>'}</div>
          <div class="pills">{tech_html or '<span class="pill tech">Modern Web Stack</span>'}</div>
        </div>
      </div>
    </section>

    <section id="contact">
      <div class="container">
        <div class="card">
          <h2>Contact Us</h2>
          <p class="lead" style="margin-bottom:8px;">Phone: 1234567889</p>
          <p class="lead" style="margin-bottom:0;">Email: devbrief@gmail.com</p>
        </div>
      </div>
    </section>
  </main>

  <footer>
    <div class="container">&copy; <span id="year">2026</span> {title} · Generated from DevBrief Specification v{version}</div>
  </footer>"""
    return title, body


def build_starter_website_html(
    project: Project,
    brief: ProjectBrief,
    features: list[FeatureRecommendation],
) -> str:
    """Return a clean, self-contained responsive HTML/CSS starter website for safe preview."""
    data = _extract_site_data(project, brief, features)
    title, body = _build_body_markup(data)
    css = _build_css()
    return f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{title} — Generated by DevBrief</title>
  <style>
{css}
  </style>
</head>
<body>
{body}
</body>
</html>
"""


def build_starter_website_bundle(
    project: Project,
    brief: ProjectBrief,
    features: list[FeatureRecommendation],
) -> dict[str, str]:
    """Return separate HTML, CSS, JS, and README files for multi-format downloads and ZIP export."""
    data = _extract_site_data(project, brief, features)
    title, body = _build_body_markup(data)
    index_html = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{title} — Generated by DevBrief</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
{body}
  <script src="script.js" defer></script>
</body>
</html>
"""
    readme = f"""# {data['title']}

Generated from DevBrief Specification v{data['version']} ({data['category']}).

## Project Files
- `index.html` — Responsive page structure
- `styles.css` — Theme variables, layout, and responsive rules
- `script.js` — Safe mobile navigation toggle and dynamic year

## How to Run Locally
Open `index.html` directly in any modern browser, or serve this folder with any static web server.
"""
    return {
        "index.html": index_html,
        "styles.css": _build_css(),
        "script.js": _build_js(),
        "README.md": readme,
    }


def build_starter_website_zip(
    project: Project,
    brief: ProjectBrief,
    features: list[FeatureRecommendation],
) -> bytes:
    """Package the generated website source code into a structured ZIP archive."""
    bundle = build_starter_website_bundle(project, brief, features)
    buf = BytesIO()
    with zipfile.ZipFile(buf, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
        for filename, content in bundle.items():
            zf.writestr(f"website/{filename}", content.encode("utf-8"))
    return buf.getvalue()
