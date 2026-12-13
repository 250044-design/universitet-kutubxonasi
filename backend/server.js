const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Frontend papkasini statik tarzda ulash (http://localhost:3000 orqali to'g'ridan-to'g'ri ochiladi)
app.use(express.static(path.join(__dirname, '../frontend')));

// ==================== 1. AUTENTIFIKATSIYA (LOGIN & REGISTER) ====================

// Ro'yxatdan o'tish (Talaba)
app.post('/api/register', (req, res) => {
  const { full_name, student_id, password } = req.body;
  if (!full_name || !student_id || !password) {
    return res.status(400).json({ error: 'Barcha maydonlarni toʻldiring!' });
  }

  const sql = `INSERT INTO users (full_name, student_id, password, role) VALUES (?, ?, ?, 'student')`;
  db.run(sql, [full_name.trim(), student_id.trim(), password], function (err) {
    if (err) {
      return res.status(400).json({ error: 'Bu Talaba ID raqami allaqachon roʻyxatdan oʻtgan!' });
    }
    res.json({
      message: 'Muvaffaqiyatli roʻyxatdan oʻtdingiz!',
      user: { id: this.lastID, full_name, student_id, role: 'student' }
    });
  });
});

// Tizimga kirish (Login)
app.post('/api/login', (req, res) => {
  const { student_id, password } = req.body;
  if (!student_id || !password) {
    return res.status(400).json({ error: 'ID va parolni kiriting!' });
  }

  db.get(
    `SELECT id, full_name, student_id, role FROM users WHERE student_id = ? AND password = ?`,
    [student_id.trim(), password],
    (err, user) => {
      if (err) return res.status(500).json({ error: 'Server xatosi' });
      if (!user) return res.status(401).json({ error: 'Login (ID) yoki parol notoʻgʻri!' });
      res.json({ message: 'Xush kelibsiz!', user });
    }
  );
});

// ==================== 2. KITOBLAR BILAN ISHLASH (CRUD) ====================

// Barcha kitoblarni olish (qidiruv va kategoriya filtri bilan)
app.get('/api/books', (req, res) => {
  const { search = '', category = '' } = req.query;
  let sql = `SELECT * FROM books WHERE (title LIKE ? OR author LIKE ? OR isbn LIKE ?)`;
  const params = [`%${search}%`, `%${search}%`, `%${search}%`];

  if (category && category !== 'Barchasi') {
    sql += ` AND category = ?`;
    params.push(category);
  }
  sql += ` ORDER BY id DESC`;

  db.all(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Yangi kitob qo'shish (Admin)
app.post('/api/books', (req, res) => {
  const { title, author, category, year, isbn, total_copies } = req.body;
  if (!title || !author || !category || !year || !isbn || !total_copies) {
    return res.status(400).json({ error: 'Barcha maydonlarni toʻldiring!' });
  }

  const copies = parseInt(total_copies, 10);
  const sql = `
    INSERT INTO books (title, author, category, year, isbn, total_copies, available_copies)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  db.run(sql, [title, author, category, year, isbn, copies, copies], function (err) {
    if (err) {
      return res.status(400).json({ error: 'Xatolik: ISBN takrorlangan yoki maʼlumot notoʻgʻri.' });
    }
    res.json({ message: 'Kitob muvaffaqiyatli qoʻshildi!', id: this.lastID });
  });
});

// Kitobni o'chirish (Admin)
app.delete('/api/books/:id', (req, res) => {
  const bookId = req.params.id;
  db.get(`SELECT COUNT(*) AS activeCount FROM loans WHERE book_id = ? AND status = 'active'`, [bookId], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (row.activeCount > 0) {
      return res.status(400).json({ error: 'Bu kitob hozir talabalarda! Avval qaytarib oling.' });
    }

    db.run(`DELETE FROM books WHERE id = ?`, [bookId], function (delErr) {
      if (delErr) return res.status(500).json({ error: delErr.message });
      res.json({ message: 'Kitob katalogdan oʻchirildi.' });
    });
  });
});

// ==================== 3. KITOB OLISH (BRON) VA QAYTARISH ====================

// Talaba kitobni bron qilishi / olishi
app.post('/api/borrow', (req, res) => {
  const { user_id, book_id } = req.body;
  if (!user_id || !book_id) {
    return res.status(400).json({ error: 'Foydalanuvchi yoki kitob aniqlanmadi.' });
  }

  // Talaba shu kitobni allaqachon olib, hali qaytarmaganligini tekshirish
  db.get(
    `SELECT id FROM loans WHERE user_id = ? AND book_id = ? AND status = 'active'`,
    [user_id, book_id],
    (err, existingLoan) => {
      if (existingLoan) {
        return res.status(400).json({ error: 'Siz bu kitobni allaqachon olgansiz!' });
      }

      db.get(`SELECT available_copies FROM books WHERE id = ?`, [book_id], (bookErr, book) => {
        if (!book || book.available_copies <= 0) {
          return res.status(400).json({ error: 'Afsuski, bu kitobdan boʻsh nusxa qolmagan.' });
        }

        const borrowDate = new Date().toISOString().split('T')[0];
        const due = new Date();
        due.setDate(due.getDate() + 14); // 14 kunlik muddat
        const dueDate = due.toISOString().split('T')[0];

        db.run(
          `INSERT INTO loans (user_id, book_id, borrow_date, due_date, status) VALUES (?, ?, ?, ?, 'active')`,
          [user_id, book_id, borrowDate, dueDate],
          function (insertErr) {
            if (insertErr) return res.status(500).json({ error: insertErr.message });

            db.run(`UPDATE books SET available_copies = available_copies - 1 WHERE id = ?`, [book_id]);
            res.json({ message: `Kitob muvaffaqiyatli olindi! Qaytarish muddati: ${dueDate}` });
          }
        );
      });
    }
  );
});

// Talabaning o'z olgan kitoblari ro'yxati
app.get('/api/my-loans/:userId', (req, res) => {
  const sql = `
    SELECT loans.id, books.title, books.author, books.category, loans.borrow_date, loans.due_date, loans.return_date, loans.status
    FROM loans
    JOIN books ON loans.book_id = books.id
    WHERE loans.user_id = ?
    ORDER BY loans.id DESC
  `;
  db.all(sql, [req.params.userId], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Barcha bronlar/olingan kitoblar (Admin uchun)
app.get('/api/loans', (req, res) => {
  const sql = `
    SELECT loans.id, users.full_name, users.student_id, books.title, loans.borrow_date, loans.due_date, loans.return_date, loans.status
    FROM loans
    JOIN users ON loans.user_id = users.id
    JOIN books ON loans.book_id = books.id
    ORDER BY loans.id DESC
  `;
  db.all(sql, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

// Kitobni kutubxonaga qaytarish (Admin yoki Talaba)
app.post('/api/return/:loanId', (req, res) => {
  const loanId = req.params.loanId;
  db.get(`SELECT * FROM loans WHERE id = ? AND status = 'active'`, [loanId], (err, loan) => {
    if (!loan) {
      return res.status(400).json({ error: 'Faol buyurtma topilmadi yoki allaqachon qaytarilgan.' });
    }

    const returnDate = new Date().toISOString().split('T')[0];
    db.run(
      `UPDATE loans SET status = 'returned', return_date = ? WHERE id = ?`,
      [returnDate, loanId],
      (updErr) => {
        if (updErr) return res.status(500).json({ error: updErr.message });

        db.run(`UPDATE books SET available_copies = available_copies + 1 WHERE id = ?`, [loan.book_id]);
        res.json({ message: 'Kitob kutubxonaga qaytarildi!' });
      }
    );
  });
});

// ==================== 4. ADMIN STATISTIKA ====================

app.get('/api/stats', (req, res) => {
  const stats = {};
  db.get(`SELECT COUNT(*) AS totalTitles, IFNULL(SUM(total_copies), 0) AS totalBooks, IFNULL(SUM(available_copies), 0) AS availableBooks FROM books`, (err, bookStats) => {
    stats.totalTitles = bookStats ? bookStats.totalTitles : 0;
    stats.totalBooks = bookStats ? bookStats.totalBooks : 0;
    stats.availableBooks = bookStats ? bookStats.availableBooks : 0;

    db.get(`SELECT COUNT(*) AS activeLoans FROM loans WHERE status = 'active'`, (err2, loanStats) => {
      stats.activeLoans = loanStats ? loanStats.activeLoans : 0;

      db.get(`SELECT COUNT(*) AS totalStudents FROM users WHERE role = 'student'`, (err3, userStats) => {
        stats.totalStudents = userStats ? userStats.totalStudents : 0;
        res.json(stats);
      });
    });
  });
});

// Asosiy sahifaga yo'naltirish
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/login.html'));
});

app.listen(PORT, () => {
    console.log(`Server ishga tushdi: http://localhost:${PORT}`);
});