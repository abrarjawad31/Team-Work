CREATE DATABASE IF NOT EXISTS team_work_review
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE team_work_review;

CREATE TABLE IF NOT EXISTS work_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  employee_name VARCHAR(100) NOT NULL,
  department VARCHAR(100) DEFAULT '',
  task_title VARCHAR(255) NOT NULL,
  status ENUM('in_progress', 'stuck', 'done') DEFAULT 'in_progress',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  completed_at TIMESTAMP NULL,
  INDEX idx_employee_name (employee_name),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed data: 5 employees (4 with active tasks, 1 Idle with only completed tasks)
INSERT INTO work_logs (employee_name, department, task_title, status, created_at, updated_at, completed_at) VALUES
-- 1. Maya Lin (Engineering) - in_progress + 3 done
('Maya Lin', 'Engineering', 'Refactor OAuth token refresh middleware for SSO clients', 'in_progress', DATE_SUB(NOW(), INTERVAL 3 HOUR), DATE_SUB(NOW(), INTERVAL 45 MINUTE), NULL),
('Maya Lin', 'Engineering', 'Migrate legacy session store to Redis cluster', 'done', DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_SUB(NOW(), INTERVAL 2 DAY)),
('Maya Lin', 'Engineering', 'Add rate-limiting headers to public webhook endpoints', 'done', DATE_SUB(NOW(), INTERVAL 6 DAY), DATE_SUB(NOW(), INTERVAL 5 DAY), DATE_SUB(NOW(), INTERVAL 5 DAY)),
('Maya Lin', 'Engineering', 'Patch CORS preflight caching bug on staging API', 'done', DATE_SUB(NOW(), INTERVAL 10 DAY), DATE_SUB(NOW(), INTERVAL 9 DAY), DATE_SUB(NOW(), INTERVAL 9 DAY)),

-- 2. Marcus Vance (Design) - stuck + 3 done
('Marcus Vance', 'Design', 'Finalize mobile checkout flow prototypes pending copy approval', 'stuck', DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 2 HOUR), NULL),
('Marcus Vance', 'Design', 'Audit typography scale and contrast ratios across dashboard', 'done', DATE_SUB(NOW(), INTERVAL 4 DAY), DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_SUB(NOW(), INTERVAL 3 DAY)),
('Marcus Vance', 'Design', 'Deliver empty-state illustrations for onboarding checklist', 'done', DATE_SUB(NOW(), INTERVAL 8 DAY), DATE_SUB(NOW(), INTERVAL 7 DAY), DATE_SUB(NOW(), INTERVAL 7 DAY)),
('Marcus Vance', 'Design', 'Update Figma token library for dark-surface badges', 'done', DATE_SUB(NOW(), INTERVAL 12 DAY), DATE_SUB(NOW(), INTERVAL 11 DAY), DATE_SUB(NOW(), INTERVAL 11 DAY)),

-- 3. Priya Nair (Product) - in_progress + 4 done
('Priya Nair', 'Product', 'Draft Q1 customer retention roadmap and success metrics', 'in_progress', DATE_SUB(NOW(), INTERVAL 5 HOUR), DATE_SUB(NOW(), INTERVAL 1 HOUR), NULL),
('Priya Nair', 'Product', 'Synthesize 18 enterprise user interviews into PRD', 'done', DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY)),
('Priya Nair', 'Product', 'Align billing team on annual seat-proration edge cases', 'done', DATE_SUB(NOW(), INTERVAL 5 DAY), DATE_SUB(NOW(), INTERVAL 4 DAY), DATE_SUB(NOW(), INTERVAL 4 DAY)),
('Priya Nair', 'Product', 'Publish release notes for v2.4 analytics export', 'done', DATE_SUB(NOW(), INTERVAL 9 DAY), DATE_SUB(NOW(), INTERVAL 8 DAY), DATE_SUB(NOW(), INTERVAL 8 DAY)),
('Priya Nair', 'Product', 'Define beta rollout criteria for automated Slack digests', 'done', DATE_SUB(NOW(), INTERVAL 14 DAY), DATE_SUB(NOW(), INTERVAL 13 DAY), DATE_SUB(NOW(), INTERVAL 13 DAY)),

-- 4. Devon Brooks (Operations) - stuck + 3 done
('Devon Brooks', 'Operations', 'Resolve vendor SOC2 questionnaire sign-off with legal', 'stuck', DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_SUB(NOW(), INTERVAL 4 HOUR), NULL),
('Devon Brooks', 'Operations', 'Automate monthly AWS cost-allocation tagging report', 'done', DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_SUB(NOW(), INTERVAL 2 DAY)),
('Devon Brooks', 'Operations', 'Onboard 3 new contractors to Okta and GitHub org', 'done', DATE_SUB(NOW(), INTERVAL 7 DAY), DATE_SUB(NOW(), INTERVAL 6 DAY), DATE_SUB(NOW(), INTERVAL 6 DAY)),
('Devon Brooks', 'Operations', 'Renew SSL wildcard certificates for internal tools', 'done', DATE_SUB(NOW(), INTERVAL 11 DAY), DATE_SUB(NOW(), INTERVAL 10 DAY), DATE_SUB(NOW(), INTERVAL 10 DAY)),

-- 5. Elena Rostova (QA) - Idle (only done tasks)
('Elena Rostova', 'QA', 'Complete regression suite for billing invoice PDF export', 'done', DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 6 HOUR), DATE_SUB(NOW(), INTERVAL 6 HOUR)),
('Elena Rostova', 'QA', 'Automate Playwright smoke tests for login and password reset', 'done', DATE_SUB(NOW(), INTERVAL 5 DAY), DATE_SUB(NOW(), INTERVAL 4 DAY), DATE_SUB(NOW(), INTERVAL 4 DAY)),
('Elena Rostova', 'QA', 'Verify Safari 18 layout fixes on reporting tables', 'done', DATE_SUB(NOW(), INTERVAL 9 DAY), DATE_SUB(NOW(), INTERVAL 8 DAY), DATE_SUB(NOW(), INTERVAL 8 DAY));
