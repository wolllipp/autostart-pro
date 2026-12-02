ALTER TABLE student_enrollment ADD COLUMN tuition_minor integer CHECK (tuition_minor BETWEEN 0 AND 100000000);

CREATE TABLE payment_transaction (
    id uuid PRIMARY KEY,
    enrollment_number bigint NOT NULL REFERENCES student_enrollment (number),
    amount_minor integer NOT NULL CHECK (amount_minor BETWEEN 1 AND 100000000),
    received_on date NOT NULL,
    recorded_by uuid NOT NULL REFERENCES account (id),
    recorded_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

CREATE INDEX payment_transaction_student_idx ON payment_transaction (enrollment_number, received_on DESC, recorded_at DESC);
CREATE INDEX payment_transaction_date_idx ON payment_transaction (received_on);
