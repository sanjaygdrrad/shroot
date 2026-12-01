-- Report history: the summary numbers of a whole-paper check, never any text (not even the file name).
CREATE TABLE reports (
    id                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    public_id          CHAR(16)     NOT NULL,
    user_id            BIGINT UNSIGNED NOT NULL,
    created_at         DATETIME     NOT NULL,
    lang               ENUM('en', 'ne') NOT NULL,
    fingerprint        CHAR(64)     NOT NULL,
    shroot_version     VARCHAR(20)  NOT NULL,
    words              INT UNSIGNED NOT NULL,
    similarity         DECIMAL(4,1) NOT NULL,
    quoted             DECIMAL(4,1) NOT NULL,
    sources_compared   SMALLINT UNSIGNED NOT NULL,
    references_total   SMALLINT UNSIGNED NOT NULL,
    reference_problems SMALLINT UNSIGNED NOT NULL,
    citation_issues    SMALLINT UNSIGNED NOT NULL,
    style_suggestions  SMALLINT UNSIGNED NOT NULL,
    integrity_warnings SMALLINT UNSIGNED NOT NULL,
    UNIQUE KEY uq_reports_public (public_id),
    KEY ix_reports_user (user_id, created_at),
    CONSTRAINT fk_reports_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
