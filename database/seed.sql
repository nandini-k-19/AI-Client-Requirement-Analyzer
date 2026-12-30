-- ============================================================
-- DevBrief Sample Seed Data (Development Only)
-- NOTE: Password hashes are placeholders, NOT real logins.
--       Register real users via POST /auth/register.
-- ============================================================

USE devbrief_db;

INSERT INTO users (id, name, email, password_hash, role) VALUES
  (1, 'Asha Rao', 'asha.demo@example.com', '$2b$12$PLACEHOLDERHASHONLYNOTFORREALLOGINxxxxxxxxxxxxxxxxxxx', 'client'),
  (2, 'Vamshi Dev', 'vamshi.demo@example.com', '$2b$12$PLACEHOLDERHASHONLYNOTFORREALLOGINyyyyyyyyyyyyyyyyyyy', 'developer');

INSERT INTO projects (
  id, owner_id, title, category, original_description,
  status, current_brief_version, requirements_confirmed, demo_status, is_approved,
  last_analysis_intent, last_analysis_summary
) VALUES (
  1, 1, 'Spice Garden Restaurant', 'Restaurant Website',
  'I need a modern website for my restaurant where guests can see our menu and book tables.',
  'approved', 1, 1, 'approved', 1,
  'Launch a modern restaurant website with digital menu and table bookings.',
  'Initial description confirmed menu browsing and table reservations; ordering, payments, and contact hours were clarified.'
);

INSERT INTO requirements (project_id, description, requirement_type, status, source) VALUES
  (1, 'Display interactive restaurant menu grouped by starters, mains, and desserts.', 'Functional', 'confirmed', 'client'),
  (1, 'Allow customers to submit table reservation requests with date, time, and party size.', 'Functional', 'confirmed', 'client'),
  (1, 'Online food ordering and payment gateway preferences were not stated.', 'Functional', 'missing', 'ai'),
  (1, 'Operating hours and contact location details are missing.', 'Content', 'missing', 'ai');

INSERT INTO clarification_questions (id, project_id, question_text, question_key, category, is_required, status) VALUES
  (1, 1, 'Do you want online food ordering with checkout, or dine-in menu viewing only?', 'online_ordering', 'missing', 1, 'answered'),
  (2, 1, 'Should table reservations require instant confirmation or staff approval?', 'reservation_mode', 'unclear', 1, 'answered');

INSERT INTO client_answers (project_id, question_id, answer_text, is_confirmed) VALUES
  (1, 1, 'Dine-in menu browsing plus optional pickup orders with UPI payment.', 1),
  (1, 2, 'Staff reviews and confirms table bookings via dashboard.', 1);

INSERT INTO feature_recommendations (project_id, name, description, reason, priority, source, selection) VALUES
  (1, 'Interactive Menu & Filters', 'Filter dishes by veg/non-veg, spice level, and category.', 'Core expectation for restaurant visitors.', 'high', 'ai', 'yes'),
  (1, 'Table Reservation Form', 'Date, time, guest count, and contact details form.', 'Directly requested in client description.', 'high', 'ai', 'yes'),
  (1, 'Staff Reservation Dashboard', 'Admin view to confirm or decline table bookings.', 'Needed for staff approval workflow.', 'high', 'ai', 'yes'),
  (1, 'Gift Card Store', 'Digital restaurant gift card purchasing.', 'Optional revenue feature for later phase.', 'low', 'ai', 'no');

INSERT INTO project_briefs (
  project_id, version_number, title, overview, problem_statement,
  objectives, functional_requirements, non_functional_requirements,
  user_roles, website_pages, ui_ux_requirements, technical_requirements, scope, is_finalized
) VALUES (
  1, 1,
  'Spice Garden Restaurant',
  'Modern responsive restaurant website featuring menu discovery, table reservations, and contact info.',
  'Guests currently rely on phone calls to check dishes and reserve tables, leading to missed bookings.',
  JSON_ARRAY('Showcase menu clearly on mobile and desktop', 'Digitize table reservation requests'),
  JSON_ARRAY('Interactive menu with category filters', 'Table reservation request form', 'Staff reservation confirmation panel'),
  JSON_ARRAY('Mobile-first responsive layout', 'HTTPS security', 'Sub-2-second page load'),
  JSON_ARRAY('Guest / Customer', 'Restaurant Staff Admin'),
  JSON_ARRAY('Home', 'Menu', 'Reservations', 'Contact', 'Admin Dashboard'),
  JSON_ARRAY('Warm editorial restaurant typography', 'Clear reservation CTA in navigation bar'),
  JSON_ARRAY('React (Vite) + Tailwind CSS frontend', 'FastAPI REST API backend', 'MySQL 8.0 database'),
  JSON_OBJECT('included', JSON_ARRAY('Menu', 'Reservations', 'Contact', 'Admin Dashboard'), 'excluded', JSON_ARRAY('Gift Card Store')),
  1
);

INSERT INTO demo_approvals (project_id, brief_version, demo_status, client_feedback, decided_by) VALUES
  (1, 1, 'approved', 'Looks clean and covers our restaurant workflow.', 'Asha Rao');

INSERT INTO project_revisions (project_id, revision_number, description, changed_by) VALUES
  (1, 1, 'Project created.', 'Asha Rao'),
  (1, 2, 'Requirements confirmed and brief v1 generated.', 'Asha Rao'),
  (1, 3, 'Demo approved by client.', 'Asha Rao');
