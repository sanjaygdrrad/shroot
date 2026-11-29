-- Simple fixed-window rate limits (sign-in emails per address and per network). Keys are hashed.
CREATE TABLE rate_limits (
    bucket        CHAR(64) NOT NULL,
    window_start  DATETIME NOT NULL,
    hits          INT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (bucket, window_start)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
