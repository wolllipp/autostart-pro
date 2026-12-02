ALTER TABLE training_applications
    ADD COLUMN status varchar(16) NOT NULL DEFAULT 'NEW'
        CHECK (status IN ('NEW', 'IN_REVIEW', 'APPROVED', 'REJECTED')),
    ADD COLUMN manager_comment varchar(1000),
    ADD COLUMN processed_by uuid REFERENCES account (id),
    ADD COLUMN processed_at timestamptz,
    ADD COLUMN version integer NOT NULL DEFAULT 0;

CREATE INDEX training_applications_status_queue_idx
    ON training_applications (status, submitted_at DESC, id DESC);
