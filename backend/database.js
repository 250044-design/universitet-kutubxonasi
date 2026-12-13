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

  // Boshlang'ich kitoblar katalogini qo'shish (har bir kitob ISBN bo'yicha tekshiriladi)
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO books (title, author, category, year, isbn, total_copies, available_copies)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const initialBooks = [
    // Dasturlash
    ['Clean Code: Toza kod yozish sanʼati', 'Robert C. Martin', 'Dasturlash', 2020, '978-0132350884', 5, 5],
    ['C++ dasturlash tili va OOP asoslari', 'Bjarne Stroustrup', 'Dasturlash', 2022, '978-0321563842', 4, 4],
    ['JavaScript: Mukammal qoʻllanma', 'David Flanagan', 'Dasturlash', 2021, '978-1491952023', 6, 6],
    ['Python Crash Course: Amaliy dasturlash', 'Eric Matthes', 'Dasturlash', 2023, '978-1718502703', 7, 7],
    ['Node.js va Express veb-ilovalari', 'Ethan Brown', 'Dasturlash', 2022, '978-1492053514', 5, 5],
    ['HTML, CSS va zamonaviy Web texnologiyalar', 'Jon Duckett', 'Dasturlash', 2021, '978-1118008188', 8, 8],

    // Kompyuter ilmlari va Sun'iy intellekt
    ['Algoritmlar va maʼlumotlar tuzilmasi', 'Thomas H. Cormen', 'Kompyuter ilmlari', 2023, '978-0262046305', 3, 3],
    ['Sunʼiy intellektga kirish', 'Stuart Russell', 'Sunʼiy intellekt', 2024, '978-0134610993', 2, 2],
    ['Maʼlumotlar bazasi tizimlari (SQL va NoSQL)', 'Abraham Silberschatz', 'Kompyuter ilmlari', 2021, '978-0078022159', 4, 4],
    ['Operatsion tizimlar konsepsiyalari', 'Abraham Silberschatz', 'Kompyuter ilmlari', 2020, '978-1119800361', 5, 5],
    ['Kompyuter tarmoqlari va Internet protokollari', 'Andrew S. Tanenbaum', 'Kompyuter ilmlari', 2022, '978-0135408001', 4, 4],
    ['Machine Learning asoslari', 'Aurélien Géron', 'Sunʼiy intellekt', 2023, '978-1098125974', 3, 3],

    // Matematika
    ['Oliy matematika va Matematik analiz', 'Sh. Alimov', 'Matematika', 2021, '978-9943011245', 6, 6],
    ['Diskret matematika va matematik mantiq', 'Kenneth H. Rosen', 'Matematika', 2022, '978-1259676512', 5, 5],
    ['Chiziqli algebra va analitik geometriya', 'Gilbert Strang', 'Matematika', 2021, '978-0980232776', 4, 4],
    ['Ehtimollar nazariyasi va matematik statistika', 'S. X. Sirojiddinov', 'Matematika', 2020, '978-9943014589', 5, 5],

    // Badiiy adabiyot
    ['Oʻtkan kunlar', 'Abdulla Qodiriy', 'Badiiy adabiyot', 2019, '978-9943254120', 8, 8],
    ['Mehrobdan chayon', 'Abdulla Qodiriy', 'Badiiy adabiyot', 2020, '978-9943254137', 6, 6],
    ['Yulduzli tunlar', 'Pirimqul Qodirov', 'Badiiy adabiyot', 2021, '978-9943278905', 7, 7],
    ['Sariq devni minib', 'Xudoyberdi Toʻxtaboyev', 'Badiiy adabiyot', 2022, '978-9943261143', 9, 9],
    ['Dunyoning ishlari', 'Oʻtkir Hoshimov', 'Badiiy adabiyot', 2021, '978-9943285415', 7, 7],
    ['Ikki eshik orasi', 'Oʻtkir Hoshimov', 'Badiiy adabiyot', 2020, '978-9943285422', 5, 5],

    // Til va shaxsiy rivojlanish
    ['Academic English: Ilmiy yozuv asoslari', 'Alice Oshima', 'Xorijiy tillar', 2021, '978-0132915694', 6, 6],
    ['English Grammar in Use', 'Raymond Murphy', 'Xorijiy tillar', 2022, '978-1108457651', 8, 8],
    ['Atom odatlar (Atomic Habits)', 'James Clear', 'Shaxsiy rivojlanish', 2023, '978-0735211292', 5, 5]
  ];

  for (const book of initialBooks) {
    stmt.run(book);
  }
  stmt.finalize(() => {
    console.log('Kitoblar katalogi bazaga muvaffaqiyatli yuklandi (25 ta kitob).');
  });
});

module.exports = db;