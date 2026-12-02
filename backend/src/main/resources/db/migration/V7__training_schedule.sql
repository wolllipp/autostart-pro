ALTER TABLE student_enrollment ADD COLUMN practice_limit_minutes integer NOT NULL DEFAULT 1800
    CHECK (practice_limit_minutes >= 0);

CREATE TABLE training_slot (
    id uuid PRIMARY KEY,
    kind varchar(10) NOT NULL CHECK (kind IN ('THEORY', 'PRACTICE')),
    status varchar(12) NOT NULL DEFAULT 'PUBLISHED' CHECK (status IN ('PUBLISHED', 'CANCELLED', 'COMPLETED')),
    category varchar(8) NOT NULL REFERENCES training_categories (code),
    instructor_id uuid REFERENCES training_resource (id),
    vehicle_id uuid REFERENCES training_resource (id),
    starts_at timestamptz NOT NULL,
    ends_at timestamptz NOT NULL,
    capacity integer NOT NULL CHECK (capacity BETWEEN 1 AND 100),
    cancel_reason varchar(500),
    version integer NOT NULL DEFAULT 0,
    CHECK (ends_at > starts_at),
    CHECK ((kind = 'PRACTICE' AND instructor_id IS NOT NULL AND vehicle_id IS NOT NULL)
        OR (kind = 'THEORY' AND instructor_id IS NULL AND vehicle_id IS NULL))
);
CREATE INDEX training_slot_start_idx ON training_slot (starts_at, id);
CREATE INDEX training_slot_instructor_idx ON training_slot (instructor_id, starts_at) WHERE status = 'PUBLISHED';
CREATE INDEX training_slot_vehicle_idx ON training_slot (vehicle_id, starts_at) WHERE status = 'PUBLISHED';

CREATE TABLE training_booking (
    id uuid PRIMARY KEY,
    slot_id uuid NOT NULL REFERENCES training_slot (id),
    enrollment_number bigint NOT NULL REFERENCES student_enrollment (number),
    status varchar(12) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'CANCELLED', 'COMPLETED')),
    booked_at timestamptz NOT NULL DEFAULT now(),
    closed_at timestamptz
);
CREATE UNIQUE INDEX training_booking_active_idx ON training_booking (slot_id, enrollment_number) WHERE status = 'ACTIVE';
CREATE INDEX training_booking_student_idx ON training_booking (enrollment_number, status);
