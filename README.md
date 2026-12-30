# DevBrief — AI-Powered Three-Screen Website Development Platform

> **Clear Requirements. Better Development.**

DevBrief is an internal SaaS workspace built **strictly for software developers**. Clients never log in to or interact with DevBrief. Developers paste raw client emails, WhatsApp messages, or project notes, uncover missing/unclear/conflicting requirements, prepare clarification questions for external communication, confirm recommended features, and generate an editable 11-section technical specification plus an interactive demo website prototype before starting production engineering.

---

## Key Features

- **Strict Developer-Only Workspace**: No client login, client portal, or automated client emails.
- **Developer Dashboard**: Live KPI cards, Recharts pipeline status chart, recent projects table, quick project switcher, and light/dark mode.
- **New Project Intake**: Paste original client messages, load category presets, or attach `.PDF`, `.TXT` (auto-imported), or `.DOCX` files.
- **Screen 1 — Requirements Analysis**:
  - Original client message panel
  - Animated simulated AI analysis state
  - Four categorized findings: **Confirmed**, **Missing**, **Unclear**, **Conflicting** + **Assumptions**
  - Contextual **Clarification Questions** with copy, edit, mark sent, record external client response, mark confirmed, and mark unresolved controls
  - Critical requirement gate warning before advancing past unconfirmed critical items
- **Screen 2 — AI Feature Recommendations**:
  - Category-tailored feature cards with **YES / NO / Clarify** buttons
  - Live counters (Accepted, Rejected, Pending, Needs Clarification), search, filter pills, inline description editing, and custom feature creation
  - Only accepted features flow into documentation and the demo prototype
- **Screen 3 — Documentation & Demo Preview (Split-Screen)**:
  - **Left**: Editable 11-section project brief with Save, Regenerate, Copy, and real **PDF download** (`jspdf`)
  - **Right**: Interactive **Demo Website Preview** dynamically tailored by category (Restaurant, E-commerce, College MS, Hospital MS, Business, Portfolio, Custom) and accepted features, with Desktop/Tablet/Mobile viewports, accent color editor, external client feedback log, and 6 demo review states
- **My Projects & Project Details**: Full search, category/status filtering, sorting, table/card views, 10-stage workflow tracker, history timeline, and delete confirmation modal.
- **Persistence**: Everything persists automatically in `localStorage`.

---

## Tech Stack

- **React 18** + **Vite 6**
- **Tailwind CSS 3** (Light & Dark mode)
- **React Router DOM 6**
- **Lucide React** icons
- **Recharts** dashboard visualizations
- **jsPDF** client-side PDF specification export

---

## Running Locally

```bash
npm install
npm run dev
```

*(On Windows PowerShell where script execution policies restrict `npm.ps1`, run `npm.cmd install` and `npm.cmd run dev`.)*

### Demo Login
Credentials are prefilled on the Developer Login page (`developer@devbrief.io` / `DevBrief@2026`). Authentication is simulated locally for demonstration.

---

## Future Backend / LLM Integration

All simulated AI logic is intentionally isolated in:
- `src/utils/analysisSimulator.js`
- `src/utils/documentationGenerator.js`

To connect a real LLM API (Gemini, OpenAI, etc.) later, replace `simulateRequirementsAnalysis()` with a `fetch('/api/analyze', ...)` call returning the same JSON schema.

---

## Folder Structure

```
src/
  components/
    ConfirmModal.jsx
    DashboardCard.jsx
    DemoPreview.jsx
    DocumentationEditor.jsx
    FeatureCard.jsx
    Layout.jsx
    Logo.jsx
    Navbar.jsx
    ProgressStepper.jsx
    ProjectCard.jsx
    QuestionCard.jsx
    RequirementCard.jsx
    Sidebar.jsx
    StatusBadge.jsx
    ToastContainer.jsx
  context/
    AppContext.jsx
  data/
    sampleFeatures.js
    sampleProjects.js
    sampleRequirements.js
  pages/
    Dashboard.jsx
    DemoPreview.jsx
    Documentation.jsx
    FeatureRecommendations.jsx
    Login.jsx
    MyProjects.jsx
    NewProject.jsx
    ProjectDetails.jsx
    RequirementsAnalysis.jsx
    Settings.jsx
  styles/
    index.css
  utils/
    analysisSimulator.js
    constants.js
    documentationGenerator.js
    pdfExporter.js
    storage.js
  App.jsx
  main.jsx
```
