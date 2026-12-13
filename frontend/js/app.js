const API_URL = '/api';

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

// O'quvchi oynasi (modal) elementlari
const readerModal = document.getElementById('readerModal');
const readerTitle = document.getElementById('readerTitle');
const readerMeta = document.getElementById('readerMeta');
const readerContent = document.getElementById('readerContent');
const closeReaderBtn = document.getElementById('closeReaderBtn');
const closeReaderTopBtn = document.getElementById('closeReaderTopBtn');
const fontDecreaseBtn = document.getElementById('fontDecreaseBtn');
const fontIncreaseBtn = document.getElementById('fontIncreaseBtn');
const fontSizeIndicator = document.getElementById('fontSizeIndicator');

// Shrift o'lchami sozlamalari (px)
const BASE_FONT_SIZE = 16;
const MIN_FONT_SIZE = 14;
const MAX_FONT_SIZE = 26;
const FONT_STEP = 2;
const FONT_STORAGE_KEY = 'libraryReaderFontSize';

function getSavedFontSize() {
  const saved = Number(localStorage.getItem(FONT_STORAGE_KEY));
  if (!Number.isNaN(saved) && saved >= MIN_FONT_SIZE && saved <= MAX_FONT_SIZE) {
    return saved;
  }
  return BASE_FONT_SIZE;
}

let currentFontSize = getSavedFontSize();

function applyReaderFontSize(size) {
  currentFontSize = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, size));
  localStorage.setItem(FONT_STORAGE_KEY, String(currentFontSize));

  if (readerContent) {
    readerContent.style.fontSize = `${currentFontSize}px`;
  }
  if (fontSizeIndicator) {
    const percent = Math.round((currentFontSize / BASE_FONT_SIZE) * 100);
    fontSizeIndicator.textContent = `${percent}%`;
  }
  if (fontDecreaseBtn) {
    fontDecreaseBtn.disabled = currentFontSize <= MIN_FONT_SIZE;
  }
  if (fontIncreaseBtn) {
    fontIncreaseBtn.disabled = currentFontSize >= MAX_FONT_SIZE;
  }
}

// Tanlangan kitoblar uchun qisqacha o'quv matnlari
const BOOK_READER_CONTENT = {
  'Clean Code: Toza kod yozish sanʼati': `1-bob: Toza kod nima?
Toza va o‘qishga oson kod yozish dasturchining eng muhim ko‘nikmalaridan biridir. Funksiya va o‘zgaruvchilarga aniq ma’no beruvchi nom qo‘yish, ortiqcha takrorlanishni kamaytirish va kichik, bitta vazifani bajaruvchi funksiyalar tuzish loyihani kelajakda rivojlantirishni ancha osonlashtiradi.

Asosiy tamoyillar:
• O‘zgaruvchi va funksiya nomlari nima uchun xizmat qilishini aniq ko‘rsatsin.
• Funksiya qisqa va bitta aniq vazifaga javobgar bo‘lsin.
• Izohlar kodning nima qilayotganini emas, nima uchun shunday yechim tanlanganini tushuntirsin.`,

  'C++ dasturlash tili va OOP asoslari': `Ob’ektga yo‘naltirilgan dasturlash (OOP) asoslari
C++ tilida OOPning asosiy ustunlari — inkapsulyatsiya, meros olish va polimorfizmdir. Sinf (class) ichida ma’lumotlar (field) va ular ustida ishlovchi metodlarni birlashtirish kod xavfsizligi va tartibini oshiradi.

Amaliy eslatma:
• Konstruktor va destruktorlar resurslarni boshqarishda muhim rol o‘ynaydi.
• Virtual funksiyalar bazaviy ko‘rsatkich orqali hosila sinf metodini chaqirish imkonini beradi.`,

  'Oliy matematika va Matematik analiz': `Funksiya limiti va hosila tushunchasi
Matematik analizda funksiyaning nuqtadagi limiti uning argument ma’lum bir qiymatga yaqinlashganda qanday qiymatga intilishini ko‘rsatadi. Hosila esa funksiyaning o‘zgarish tezligini ifodalaydi va grafikdagi urinmaning burchak koeffitsiyentiga teng.`,

  'Algoritmlar va maʼlumotlar tuzilmasi': `Murakkablik tahlili va asosiy tuzilmalar
Algoritmning samaradorligi ko‘pincha vaqt va xotira murakkabligi (Big-O) orqali baholanadi. Massivlar, bog‘langan ro‘yxatlar, stek, navbat, daraxtlar va xesh-jadvallar muayyan masalalarni tez yechishga yordam beradi.`,

  'Oʻtkan kunlar': `Asar haqida qisqacha
Abdulla Qodiriyning «O‘tkan kunlar» romani o‘zbek romanchiligining ilk va eng yorqin namunalaridan biridir. Asarda XIX asr o‘rtalaridagi tarixiy muhit, insoniy kechinmalar, sadoqat va jamiyat hayotidagi ziddiyatlar chuqur badiiy mahorat bilan tasvirlangan.`,

  'Sunʼiy intellektga kirish': `Sun’iy intellekt yo‘nalishlari
Sun’iy intellekt (AI) tizimlari ma’lumotlardan o‘rganish, qaror qabul qilish, matn va tasvirni tahlil qilish kabi vazifalarni bajaradi. Mashinali o‘rganish (Machine Learning) esa algoritmlarni aniq qoidalarsiz ma’lumotlar asosida moslashtirishga tayanadi.`
};

// Katalogdagi kitoblarni ham o'quvchi oynasida ko'rish uchun saqlab turamiz
let cachedBooks = [];
let cachedLoans = [];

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

// Kitob uchun o'qish matnini olish
function getBookReaderText(book) {
  if (BOOK_READER_CONTENT[book.title]) {
    return BOOK_READER_CONTENT[book.title];
  }

  return `«${book.title}» kitobi bo‘yicha elektron o‘quv sahifasi.

Muallif: ${book.author}
Bo‘lim: ${book.category}
Nashr yili: ${book.year}

Qisqacha kirish:
Ushbu elektron o‘quv oynasi talabalarga band qilingan adabiyotlar bilan sayt ichida tanishish imkonini beradi. Keyingi bosqichda har bir kitob uchun to‘liq boblar, konspektlar yoki tashqi elektron manbalar havolasini kengaytirish mumkin.`;
}

// O'quvchi oynasini ochish
function openBookReader(title, author, category = 'Kutubxona', year = '') {
  if (!readerModal) return;

  const matchedBook = cachedBooks.find((b) => b.title === title) || {
    title,
    author,
    category,
    year
  };

  readerTitle.textContent = matchedBook.title;
  readerMeta.textContent = [
    `Muallif: ${matchedBook.author}`,
    matchedBook.category ? `Bo‘lim: ${matchedBook.category}` : '',
    matchedBook.year ? `Yil: ${matchedBook.year}` : ''
  ].filter(Boolean).join(' • ');

  readerContent.textContent = getBookReaderText(matchedBook);
  applyReaderFontSize(currentFontSize);
  readerModal.classList.add('active');
}

// O'quvchi oynasini yopish
function closeBookReader() {
  if (!readerModal) return;
  readerModal.classList.remove('active');
}

if (fontDecreaseBtn) {
  fontDecreaseBtn.addEventListener('click', () => {
    applyReaderFontSize(currentFontSize - FONT_STEP);
  });
}
if (fontIncreaseBtn) {
  fontIncreaseBtn.addEventListener('click', () => {
    applyReaderFontSize(currentFontSize + FONT_STEP);
  });
}
if (closeReaderBtn) {
  closeReaderBtn.addEventListener('click', closeBookReader);
}
if (closeReaderTopBtn) {
  closeReaderTopBtn.addEventListener('click', closeBookReader);
}
if (readerModal) {
  readerModal.addEventListener('click', (e) => {
    if (e.target === readerModal) {
      closeBookReader();
    }
  });
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeBookReader();
  }
});

// Kitoblarni yuklash va ko'rsatish
async function loadBooks() {
  const search = encodeURIComponent(searchInput.value.trim());
  const category = encodeURIComponent(categoryFilter.value);

  try {
    const res = await fetch(`${API_URL}/books?search=${search}&category=${category}`);
    const books = await res.json();
    cachedBooks = Array.isArray(books) ? books : [];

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
    cachedLoans = Array.isArray(loans) ? loans : [];

    if (!loans.length) {
      myLoansBody.innerHTML = '<tr><td colspan="6">Siz hali kitob olmagansiz.</td></tr>';
      return;
    }

    myLoansBody.innerHTML = loans.map((loan, index) => {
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
          <td style="display: flex; gap: 6px; flex-wrap: wrap;">
            <button
              type="button"
              class="btn btn-primary btn-sm"
              onclick="openLoanReaderByIndex(${index})"
            >
              O‘qish
            </button>
            ${isActive
              ? `<button type="button" class="btn btn-success btn-sm" onclick="returnBook(${loan.id})">Qaytarish</button>`
              : ''}
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    myLoansBody.innerHTML = '<tr><td colspan="6">Maʼlumotni yuklab boʻlmadi.</td></tr>';
  }
}

function openLoanReaderByIndex(index) {
  const loan = cachedLoans[index];
  if (!loan) return;
  openBookReader(loan.title, loan.author);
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

applyReaderFontSize(currentFontSize);
loadBooks();
loadMyLoans();