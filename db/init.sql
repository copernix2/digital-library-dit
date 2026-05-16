CREATE TABLE IF NOT EXISTS books (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  author VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  isbn VARCHAR(50) UNIQUE NOT NULL,
  published_year INT,
  available_copies INT NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS users_table (
  id SERIAL PRIMARY KEY,
  fullname VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  role VARCHAR(50) NOT NULL CHECK (role IN ('student', 'teacher', 'staff')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS loans (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL,
  book_id INT NOT NULL,
  loan_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE NOT NULL,
  return_date DATE,
  status VARCHAR(50) NOT NULL DEFAULT 'borrowed' CHECK (status IN ('borrowed', 'returned', 'late'))
);

INSERT INTO books (title, author, category, isbn, published_year, available_copies)
VALUES
('Clean Code', 'Robert C. Martin', 'Software Engineering', '9780132350884', 2008, 4),
('Design Patterns', 'GoF', 'Software Engineering', '9780201633610', 1994, 2),
('Deep Learning', 'Ian Goodfellow', 'Artificial Intelligence', '9780262035613', 2016, 3),
('Hands-On Machine Learning', 'Aurelien Geron', 'Artificial Intelligence', '9781492032649', 2019, 5),
('Introduction to Algorithms', 'CLRS', 'Algorithms', '9780262046305', 2022, 2)
ON CONFLICT (isbn) DO NOTHING;

INSERT INTO users_table (fullname, email, role)
VALUES
('Aminata Diop', 'aminata@dit.sn', 'student'),
('Moussa Ba', 'moussa@dit.sn', 'teacher'),
('Fatou Ndiaye', 'fatou@dit.sn', 'staff')
ON CONFLICT (email) DO NOTHING;

INSERT INTO loans (user_id, book_id, loan_date, due_date, return_date, status)
VALUES
(1, 3, CURRENT_DATE - INTERVAL '10 day', CURRENT_DATE + INTERVAL '5 day', NULL, 'borrowed'),
(1, 4, CURRENT_DATE - INTERVAL '30 day', CURRENT_DATE - INTERVAL '15 day', CURRENT_DATE - INTERVAL '10 day', 'returned'),
(2, 1, CURRENT_DATE - INTERVAL '5 day', CURRENT_DATE + INTERVAL '10 day', NULL, 'borrowed'),
(3, 2, CURRENT_DATE - INTERVAL '20 day', CURRENT_DATE - INTERVAL '2 day', NULL, 'late');
