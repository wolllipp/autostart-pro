CREATE TABLE training_categories (
    code varchar(8) PRIMARY KEY,
    title varchar(80) NOT NULL,
    note varchar(160) NOT NULL,
    active boolean NOT NULL DEFAULT true
);

INSERT INTO training_categories (code, title, note) VALUES
    ('B', 'Легковой автомобиль', 'Обучение на механике или автомате.'),
    ('A', 'Мотоцикл', 'Теория и практика на закрытой площадке.'),
    ('C', 'Грузовой автомобиль', 'Подготовка к вождению грузового автомобиля.');

CREATE TABLE training_applications (
    id uuid PRIMARY KEY,
    category_code varchar(8) NOT NULL REFERENCES training_categories (code),
    name varchar(80) NOT NULL,
    phone varchar(16) NOT NULL,
    email varchar(254),
    submitted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX training_applications_queue_idx ON training_applications (submitted_at DESC, id DESC);
