-- Banana Rush database schema (MySQL 8 / MariaDB).
-- Executed automatically on server start-up; every statement is idempotent.
-- The "sessions" table is created automatically by express-mysql-session.
-- Columns added after the first release (games.bananas, games.level, user_stats.total_bananas) are also
-- added to existing databases by addColumnIfMissing() in db.js.

CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(20)  NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,             -- bcrypt hash, never the plain password
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_login_at TIMESTAMP    NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS games (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED NOT NULL,
  difficulty  ENUM('practice','easy','normal','hard') NOT NULL DEFAULT 'normal',
  score       INT NOT NULL DEFAULT 0,
  bananas     INT NOT NULL DEFAULT 0,             -- bananas eaten in the monkey run
  level       INT NOT NULL DEFAULT 1,             -- level reached
  solved      INT NOT NULL DEFAULT 0,             -- rescue puzzles solved
  attempted   INT NOT NULL DEFAULT 0,             -- rescue puzzles attempted
  lives       INT NOT NULL,
  best_streak INT NOT NULL DEFAULT 0,
  status      ENUM('active','finished','abandoned') NOT NULL DEFAULT 'active',
  started_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ended_at    TIMESTAMP NULL,
  CONSTRAINT fk_games_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_games_leaderboard (status, score),
  INDEX idx_games_user (user_id, started_at)
) ENGINE=InnoDB;

-- Migration for databases created before "practice" mode existed (safe to run every time).
ALTER TABLE games MODIFY difficulty ENUM('practice','easy','normal','hard') NOT NULL DEFAULT 'normal';

CREATE TABLE IF NOT EXISTS user_stats (
  user_id      INT UNSIGNED PRIMARY KEY,
  games_played INT NOT NULL DEFAULT 0,
  best_score   INT NOT NULL DEFAULT 0,
  total_solved INT NOT NULL DEFAULT 0,
  total_bananas INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_stats_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
