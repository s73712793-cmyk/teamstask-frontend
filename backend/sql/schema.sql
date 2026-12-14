-- TeamSync schema for MySQL 8+ (also works on MariaDB 10.5+).
-- Run with: npm run db:setup   (creates the database named in DB_NAME, then these tables)

CREATE TABLE IF NOT EXISTS workspace (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  description VARCHAR(200) NOT NULL DEFAULT ''
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO workspace (id, name, description) VALUES (1, 'My Workspace', '');

-- Team members. A member with a password_hash can sign in; one without was added by a teammate.
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  role VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(100) NULL,
  avatar_color TINYINT UNSIGNED NOT NULL DEFAULT 0,
  notify_task_assigned TINYINT(1) NOT NULL DEFAULT 1,
  notify_due_reminders TINYINT(1) NOT NULL DEFAULT 1,
  notify_project_updates TINYINT(1) NOT NULL DEFAULT 1,
  notify_weekly_digest TINYINT(1) NOT NULL DEFAULT 0,
  notifications_read_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL,
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS projects (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  description VARCHAR(300) NOT NULL,
  owner_id VARCHAR(36) NULL,
  deadline DATE NOT NULL,
  created_at DATETIME(3) NOT NULL,
  KEY idx_projects_owner (owner_id),
  CONSTRAINT fk_projects_owner FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS project_members (
  project_id VARCHAR(36) NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  PRIMARY KEY (project_id, user_id),
  KEY idx_project_members_user (user_id),
  CONSTRAINT fk_pm_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE,
  CONSTRAINT fk_pm_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tasks (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  status ENUM('todo', 'in_progress', 'completed') NOT NULL DEFAULT 'todo',
  priority ENUM('low', 'medium', 'high') NOT NULL DEFAULT 'medium',
  assignee_id VARCHAR(36) NULL,
  project_id VARCHAR(36) NULL,
  due_date DATE NULL,
  created_at DATETIME(3) NOT NULL,
  completed_at DATETIME(3) NULL,
  KEY idx_tasks_status (status),
  KEY idx_tasks_assignee (assignee_id),
  KEY idx_tasks_project (project_id),
  KEY idx_tasks_due (due_date),
  CONSTRAINT fk_tasks_assignee FOREIGN KEY (assignee_id) REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT fk_tasks_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS activities (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  type VARCHAR(32) NOT NULL,
  actor_id VARCHAR(36) NULL,
  actor_name VARCHAR(120) NOT NULL,
  text VARCHAR(400) NOT NULL,
  created_at DATETIME(3) NOT NULL,
  KEY idx_activities_created (created_at),
  CONSTRAINT fk_activities_actor FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
