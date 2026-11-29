-- Accounts: who can sign in, and how. No thesis text is ever stored by Shroot.

CREATE TABLE institutions (
    id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(200) NOT NULL,
    short_name  VARCHAR(40)  NULL,
    created_at  DATETIME     NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
;
CREATE TABLE users (
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    email           VARCHAR(254) NOT NULL,
    name            VARCHAR(120) NULL,
    role            ENUM('student', 'supervisor', 'admin') NOT NULL DEFAULT 'student',
    institution_id  BIGINT UNSIGNED NULL,
    university      VARCHAR(200) NULL,
    level           ENUM('bachelor', 'master', 'mphil', 'phd', 'other') NULL,
    lang            ENUM('en', 'ne') NOT NULL DEFAULT 'en',
    created_at      DATETIME NOT NULL,
    last_login_at   DATETIME NULL,
    UNIQUE KEY uq_users_email (email),
    CONSTRAINT fk_users_institution FOREIGN KEY (institution_id) REFERENCES institutions (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
;
-- One-time sign-in links. Only a hash of the token is stored, so a database leak can't be used to sign in.
CREATE TABLE login_tokens (
    id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    email       VARCHAR(254) NOT NULL,
    token_hash  CHAR(64)     NOT NULL,
    created_at  DATETIME     NOT NULL,
    expires_at  DATETIME     NOT NULL,
    used_at     DATETIME     NULL,
    UNIQUE KEY uq_login_tokens_hash (token_hash),
    KEY ix_login_tokens_email (email, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
;
-- Signed-in browsers. Again only the hash of the session token is stored.
CREATE TABLE sessions (
    id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id       BIGINT UNSIGNED NOT NULL,
    token_hash    CHAR(64)     NOT NULL,
    created_at    DATETIME     NOT NULL,
    expires_at    DATETIME     NOT NULL,
    last_seen_at  DATETIME     NOT NULL,
    user_agent    VARCHAR(200) NULL,
    UNIQUE KEY uq_sessions_hash (token_hash),
    KEY ix_sessions_user (user_id),
    CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
