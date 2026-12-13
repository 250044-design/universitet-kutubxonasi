const API_URL = 'http://localhost:3000/api';

const userRaw = localStorage.getItem('libraryUser');
if (!userRaw) {
  window.location.href = 'login.html';
}
const currentUser = JSON.parse(userRaw);

if (currentUser.role !== 'admin') {
  window.location.href = 'index.html';
}

document.getElementById('adminUserInfo').textContent = `${currentUser.full_name} (Admin)`;
document.getElementById('logoutBtn').addEventListener('click', () => {
  localStorage.removeItem('libraryUser');
  window.location.href = 'login.html';
});

const adminAlert = document.getElementById('adminAlert');
const addBookForm = document.getElementById('addBookForm');
const allLoansBody = document.getElementById('allLoansBody');
const adminBooksBody = document.getElementById('adminBooksBody');

function showAdminAlert(message, type = 'success') {
  adminAlert.textContent = message;
  adminAlert.className = `alert alert-${type === 'error' ? 'error' : 'success'}`;
  adminAlert.style.display = 'block';
  setTimeout(() => {
    adminAlert.style.display = 'none';
  }, 3500);
}

// Statistikani yuklash
async function loadStats() {
  try {
    const res = await fetch(`${API_URL}/stats`);
    const stats = await res.json();
    document.getElementById('statTitles').textContent = stats.totalTitles;
    document.getElementById('statTotalBooks').textContent = stats.totalBooks;
    document.getElementById('statAvailable').textContent = stats.availableBooks;
    document.getElementById('statActiveLoans').textContent = stats.activeLoans;
  } catch (err) {
    console.error('Statistika xatosi:', err);
  }
}

// Yangi kitob qo'shish
addBookForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const payload = {
    title: document.getElementById('bookTitle').value.trim(),
    author: document.getElementById('bookAuthor').value.trim(),
    category: document.getElementById('bookCategory').value,
    year: parseInt(document.getElementById('bookYear').value, 10),
    isbn: document.getElementById('bookIsbn').value.trim(),
    total_copies: parseInt(document.getElementById('bookCopies').value, 10)
  };

  try {
    const res = await fetch(`${API_URL}/books`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (!res.ok) {
      return showAdminAlert(data.error || 'Kitob qo‘shishda xatolik!', 'error');
    }

    showAdminAlert(data.message, 'success');
    addBookForm.reset();
    document.getElementById('bookYear').value = 2026;
    document.getElementById('bookCopies').value = 3;
    refreshAll();
  } catch (err) {
    showAdminAlert('Server bilan aloqa uzildi!', 'error');
  }
});

// Kitobni o'chirish
async function deleteBook(bookId) {
  if (!confirm('Haqiqatan ham bu kitobni katalogdan o‘chirmoqchimisiz?')) return;

  try {
    const res = await fetch(`${API_URL}/books/${bookId}`, { method: 'DELETE' });
    const data = await res.json();

    if (!res.ok) {
      return showAdminAlert(data.error || 'O‘chirishda xatolik!', 'error');
    }

    showAdminAlert(data.message, 'success');
    refreshAll();
  } catch (err) {
    showAdminAlert('Server bilan aloqa uzildi!', 'error');
  }
}

// Barcha berilgan kitoblarni yuklash
async function loadAllLoans() {
  try {
    const res = await fetch(`${API_URL}/loans`);
    const loans = await res.json();

    if (!loans.length) {
      allLoansBody.innerHTML = '<tr><td colspan="6">Hozircha berilgan kitoblar yo‘q.</td></tr>';
      return;
    }

    allLoansBody.innerHTML = loans.map((loan) => {
      const isActive = loan.status === 'active';
      return `
        <tr>
          <td>${escapeHtml(loan.full_name)} (<code>${escapeHtml(loan.student_id)}</code>)</td>
          <td><strong>${escapeHtml(loan.title)}</strong></td>
          <td>${loan.borrow_date}</td>
          <td>${loan.due_date}</td>
          <td>
            <span class="badge ${isActive ? 'badge-warning' : 'badge-success'}">
              ${isActive ? 'Talabada' : 'Qaytarilgan'}
            </span>
          </td>
          <td>
            ${isActive
              ? `<button class="btn btn-success btn-sm" onclick="adminReturnBook(${loan.id})">Qabul qilish</button>`
              : '—'}
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    allLoansBody.innerHTML = '<tr><td colspan="6">Yuklashda xato.</td></tr>';
  }
}

async function adminReturnBook(loanId) {
  try {
    const res = await fetch(`${API_URL}/return/${loanId}`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) return showAdminAlert(data.error || 'Xatolik!', 'error');

    showAdminAlert(data.message, 'success');
    refreshAll();
  } catch (err) {
    showAdminAlert('Server bilan aloqa uzildi!', 'error');
  }
}

// Katalog kitoblarini yuklash
async function loadAdminBooks() {
  try {
    const res = await fetch(`${API_URL}/books`);
    const books = await res.json();

    adminBooksBody.innerHTML = books.map((book) => `
      <tr>
        <td><strong>${escapeHtml(book.title)}</strong></td>
        <td>${escapeHtml(book.author)}</td>
        <td>${escapeHtml(book.category)}</td>
        <td>${book.year}</td>
        <td><strong>${book.available_copies}</strong> / ${book.total_copies}</td>
        <td>
          <button class="btn btn-danger btn-sm" onclick="deleteBook(${book.id})">O‘chirish</button>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    adminBooksBody.innerHTML = '<tr><td colspan="6">Kitoblarni yuklab boʻlmadi.</td></tr>';
  }
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function refreshAll() {
  loadStats();
  loadAllLoans();
  loadAdminBooks();
}

refreshAll();