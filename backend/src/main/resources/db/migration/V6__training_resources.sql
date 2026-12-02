CREATE TABLE training_resource (
    id uuid PRIMARY KEY,
    kind varchar(12) NOT NULL CHECK (kind IN ('INSTRUCTOR', 'VEHICLE')),
    code varchar(32) NOT NULL,
    name varchar(120) NOT NULL,
    search_name text NOT NULL,
    active boolean NOT NULL DEFAULT true,
    version integer NOT NULL DEFAULT 0,
    UNIQUE (kind, code)
);

CREATE INDEX training_resource_list_idx ON training_resource (kind, name, id);

CREATE TABLE training_resource_category (
    resource_id uuid NOT NULL REFERENCES training_resource (id),
    category_code varchar(8) NOT NULL REFERENCES training_categories (code),
    PRIMARY KEY (resource_id, category_code)
);
