const API_URL = 'http://localhost:3000/api';

const userRaw = localStorage.getItem('libraryUser');
if (!userRaw) {
  window.location.href = 'login.html';
}
const currentUser = JSON.parse(userRaw);

const currentUserInfo = document.getElementById('currentUserInfo');
const adminLink = document.getElementById('adminLink');
const logoutBtn = document.getElementById('logoutBtn');
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const booksGrid = document.getElementById('booksGrid');
const myLoansBody = document.getElementById('myLoansBody');
const pageAlert = document.getElementById('pageAlert');

currentUserInfo.textContent = `${currentUser.full_name} (${currentUser.student_id})`;
if (currentUser.role === 'admin') {
  adminLink.style.display = 'inline-flex';
}

logoutBtn.addEventListener('click', () => {
  localStorage.removeItem('libraryUser');
  window.location.href = 'login.html';
});

function showPageAlert(message, type = 'success') {
  pageAlert.textContent = message;
  pageAlert.className = `alert alert-${type === 'error' ? 'error' : 'success'}`;
  pageAlert.style.display = 'block';
  setTimeout(() => {
    pageAlert.style.display = 'none';
  }, 3500);
}

// Kitoblarni yuklash va ko'rsatish
async function loadBooks() {
  const search = encodeURIComponent(searchInput.value.trim());
  const category = encodeURIComponent(categoryFilter.value);

  try {
    const res = await fetch(`${API_URL}/books?search=${search}&category=${category}`);
    const books = await res.json();

    if (!books.length) {
      booksGrid.innerHTML = '<p>Qidiruv bo‘yicha kitoblar topilmadi.</p>';
      return;
    }

    booksGrid.innerHTML = books.map((book) => {
      const isAvailable = book.available_copies > 0;
      return `
        <div class="book-card">
          <div>
            <span class="book-category">${escapeHtml(book.category)}</span>
            <h3 class="book-title">${escapeHtml(book.title)}</h3>
            <p class="book-meta"><strong>Muallif:</strong> ${escapeHtml(book.author)}</p>
            <p class="book-meta"><strong>Yil:</strong> ${book.year} | <strong>ISBN:</strong> ${escapeHtml(book.isbn)}</p>
          </div>
          <div class="book-footer">
            <span class="badge ${isAvailable ? 'badge-success' : 'badge-danger'}">
              ${isAvailable ? `Bo‘sh: ${book.available_copies} / ${book.total_copies}` : 'Tugagan (0)'}
            </span>
            <button
              class="btn btn-primary btn-sm"
              ${!isAvailable ? 'disabled' : ''}
              onclick="borrowBook(${book.id})"
            >
              ${isAvailable ? 'Kitobni olish' : 'Band'}
            </button>
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    booksGrid.innerHTML = '<p style="color:#dc2626;">Server bilan ulanishda xato. Backend server ishlayotganini tekshiring.</p>';
  }
}

// Kitobni bron qilish / olish
async function borrowBook(bookId) {
  try {
    const res = await fetch(`${API_URL}/borrow`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: currentUser.id, book_id: bookId })
    });
    const data = await res.json();

    if (!res.ok) {
      return showPageAlert(data.error || 'Kitobni olishda xatolik!', 'error');
    }

    showPageAlert(data.message, 'success');
    loadBooks();
    loadMyLoans();
  } catch (err) {
    showPageAlert('Server bilan aloqa uzildi!', 'error');
  }
}

// Talabaning olgan kitoblarini yuklash
async function loadMyLoans() {
  try {
    const res = await fetch(`${API_URL}/my-loans/${currentUser.id}`);
    const loans = await res.json();

    if (!loans.length) {
      myLoansBody.innerHTML = '<tr><td colspan="6">Siz hali kitob olmagansiz.</td></tr>';
      return;
    }

    myLoansBody.innerHTML = loans.map((loan) => {
      const isActive = loan.status === 'active';
      return `
        <tr>
          <td><strong>${escapeHtml(loan.title)}</strong></td>
          <td>${escapeHtml(loan.author)}</td>
          <td>${loan.borrow_date}</td>
          <td>${loan.due_date}</td>
          <td>
            <span class="badge ${isActive ? 'badge-warning' : 'badge-success'}">
              ${isActive ? 'Olingan (Faol)' : `Qaytarilgan (${loan.return_date})`}
            </span>
          </td>
          <td>
            ${isActive
              ? `<button class="btn btn-success btn-sm" onclick="returnBook(${loan.id})">Qaytarish</button>`
              : '—'}
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    myLoansBody.innerHTML = '<tr><td colspan="6">Maʼlumotni yuklab boʻlmadi.</td></tr>';
  }
}

// Kitobni qaytarish
async function returnBook(loanId) {
  try {
    const res = await fetch(`${API_URL}/return/${loanId}`, { method: 'POST' });
    const data = await res.json();

    if (!res.ok) {
      return showPageAlert(data.error || 'Qaytarishda xatolik!', 'error');
    }

    showPageAlert(data.message, 'success');
    loadBooks();
    loadMyLoans();
  } catch (err) {
    showPageAlert('Server bilan aloqa uzildi!', 'error');
  }
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

searchInput.addEventListener('input', loadBooks);
categoryFilter.addEventListener('change', loadBooks);

loadBooks();
loadMyLoans();