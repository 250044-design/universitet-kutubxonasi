const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'library.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Maʼlumotlar bazasiga ulanishda xato:', err.message);
  } else {
    console.log('SQLite maʼlumotlar bazasi (library.db) muvaffaqiyatli ulandi.');
  }
});

db.serialize(() => {
  // 1. Foydalanuvchilar jadvali (talaba va admin)
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      student_id TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student'
    )
  `);

  // 2. Kitoblar jadvali
  db.run(`
    CREATE TABLE IF NOT EXISTS books (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      author TEXT NOT NULL,
      category TEXT NOT NULL,
      year INTEGER NOT NULL,
      isbn TEXT UNIQUE NOT NULL,
      total_copies INTEGER NOT NULL DEFAULT 1,
      available_copies INTEGER NOT NULL DEFAULT 1
    )
  `);

  // 3. Kitob olish / bron qilish jadvali (Bog'lovchi jadval)
  db.run(`
    CREATE TABLE IF NOT EXISTS loans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      book_id INTEGER NOT NULL,
      borrow_date TEXT NOT NULL,
      due_date TEXT NOT NULL,
      return_date TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (book_id) REFERENCES books(id)
    )
  `);

  // Boshlang'ich Admin va Talaba akkauntlarini qo'shish (agar mavjud bo'lmasa)
  db.run(`
    INSERT OR IGNORE INTO users (full_name, student_id, password, role)
    VALUES 
      ('Kutubxona Administratori', 'admin', 'admin123', 'admin'),
      ('Ilyosjon O''rolov', '2026001', '12345', 'student')
  `);

  // Boshlang'ich kitoblar katalogini qo'shish (faqat jadval bo'sh bo'lsa)
  db.get('SELECT COUNT(*) AS count FROM books', (err, row) => {
    if (!err && row.count === 0) {
      const stmt = db.prepare(`
        INSERT INTO books (title, author, category, year, isbn, total_copies, available_copies)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      const initialBooks = [
        ['Clean Code: Toza kod yozish sanʼati', 'Robert C. Martin', 'Dasturlash', 2020, '978-0132350884', 5, 5],
        ['C++ dasturlash tili va OOP asoslari', 'Bjarne Stroustrup', 'Dasturlash', 2022, '978-0321563842', 4, 4],
        ['Oliy matematika va Matematik analiz', 'Sh. Alimov', 'Matematika', 2021, '978-9943011245', 6, 6],
        ['Algoritmlar va maʼlumotlar tuzilmasi', 'Thomas H. Cormen', 'Kompyuter ilmlari', 2023, '978-0262046305', 3, 3],
        ['Oʻtkan kunlar', 'Abdulla Qodiriy', 'Badiiy adabiyot', 2019, '978-9943254120', 8, 8],
        ['Sunʼiy intellektga kirish', 'Stuart Russell', 'Sunʼiy intellekt', 2024, '978-0134610993', 2, 2]
      ];

      for (const book of initialBooks) {
        stmt.run(book);
      }
      stmt.finalize();
      console.log('Boshlangʻich 6 ta kitob bazaga joylandi.');
    }
  });
});

module.exports = db;