CREATE TABLE learning_result (
    id uuid PRIMARY KEY,
    enrollment_number bigint NOT NULL REFERENCES student_enrollment (number),
    kind varchar(20) NOT NULL CHECK (kind IN ('THEORY', 'PRACTICE', 'INTERNAL_EXAM', 'FINAL_EXAM')),
    version integer NOT NULL DEFAULT 1 CHECK (version >= 1)
);

CREATE TABLE learning_result_revision (
    result_id uuid NOT NULL REFERENCES learning_result (id),
    version integer NOT NULL,
    occurred_on date NOT NULL,
    passed boolean NOT NULL,
    note varchar(500) NOT NULL,
    author_id uuid NOT NULL REFERENCES account (id),
    recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    PRIMARY KEY (result_id, version)
);

CREATE INDEX learning_result_enrollment_idx ON learning_result (enrollment_number);
