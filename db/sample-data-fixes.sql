-- Small fixes to the sample listings. Repeat-safe: each only changes a row that still needs it.
-- The server runs this on startup so existing databases (laptops and Render) pick it up.
UPDATE listings SET category = 'dorm'
  WHERE title = 'Desk lamp with USB charging port' AND category = 'furniture';
UPDATE listings SET department = 'MATH', course_number = '2413', edition = '8th', author = 'James Stewart'
  WHERE title = 'Calculus: Early Transcendentals, 8th Ed.' AND department IS NULL;
UPDATE listings SET department = 'CHEM', course_number = '2323'
  WHERE title = 'Organic Chemistry textbook + study guide' AND department IS NULL;
