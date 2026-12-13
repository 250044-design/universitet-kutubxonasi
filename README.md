# Universitet Kutubxonasi — Elektron Katalog va Bron Qilish Tizimi

Talabalar va kutubxona administratorlari uchun mo‘ljallangan **Full-Stack** veb-ilova.

## Texnologiyalar
* **Frontend:** HTML5, CSS3 (Responsive dizayn), Vanilla JavaScript (`Fetch API`)
* **Backend:** Node.js, Express.js, REST API, CORS
* **Ma’lumotlar bazasi:** SQLite (`sqlite3`)

## Loyiha tuzilmasi
* `backend/database.js` — SQLite (`library.db`) jadvallari (`users`, `books`, `loans`) va boshlang‘ich ma’lumotlar
* `backend/server.js` — REST API marshrutlari va statik frontend serveri
* `frontend/login.html` — Kirish va ro‘yxatdan o‘tish sahifasi
* `frontend/index.html` — Talaba katalogi, qidiruv/filtr va mening kitoblarim
* `frontend/admin.html` — Admin paneli (statistika, kitob qo‘shish/o‘chirish, berilgan kitoblar nazorati)
* `frontend/css/style.css` — Umumiy dizayn
* `frontend/js/` — `auth.js`, `app.js`, `admin.js`

## Ishga tushirish
1. Bog‘liqliklarni o‘rnatish:
   ```bash
   npm install