CREATE TABLE training_application_transition (
    application_id uuid NOT NULL REFERENCES training_applications (id),
    version integer NOT NULL,
    status varchar(16) NOT NULL,
    comment varchar(1000),
    actor_id uuid NOT NULL REFERENCES account (id),
    changed_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (application_id, version)
);

CREATE TABLE student_enrollment (
    number bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    application_id uuid NOT NULL UNIQUE REFERENCES training_applications (id),
    student_id uuid NOT NULL UNIQUE REFERENCES account (id),
    category varchar(8) NOT NULL REFERENCES training_categories (code),
    enrolled_by uuid NOT NULL REFERENCES account (id),
    enrolled_at timestamptz NOT NULL DEFAULT now()
);
