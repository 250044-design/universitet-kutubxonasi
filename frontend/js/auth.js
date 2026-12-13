const API_URL = 'http://localhost:3000/api';

const tabLogin = document.getElementById('tabLogin');
const tabRegister = document.getElementById('tabRegister');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const alertBox = document.getElementById('alertBox');

function showAlert(message, type = 'error') {
  alertBox.textContent = message;
  alertBox.className = `alert alert-${type === 'success' ? 'success' : 'error'}`;
  alertBox.style.display = 'block';
}

function hideAlert() {
  alertBox.style.display = 'none';
}

// Tablar o'rtasida almashish
tabLogin.addEventListener('click', () => {
  tabLogin.classList.add('active');
  tabRegister.classList.remove('active');
  loginForm.style.display = 'block';
  registerForm.style.display = 'none';
  hideAlert();
});

tabRegister.addEventListener('click', () => {
  tabRegister.classList.add('active');
  tabLogin.classList.remove('active');
  registerForm.style.display = 'block';
  loginForm.style.display = 'none';
  hideAlert();
});

// Tizimga kirish
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAlert();

  const student_id = document.getElementById('loginId').value.trim();
  const password = document.getElementById('loginPassword').value;

  try {
    const res = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ student_id, password })
    });

    const data = await res.json();
    if (!res.ok) {
      return showAlert(data.error || 'Kirishda xatolik yuz berdi!');
    }

    localStorage.setItem('libraryUser', JSON.stringify(data.user));
    showAlert(data.message, 'success');

    setTimeout(() => {
      if (data.user.role === 'admin') {
        window.location.href = 'admin.html';
      } else {
        window.location.href = 'index.html';
      }
    }, 500);
  } catch (err) {
    showAlert('Backend server (http://localhost:3000) bilan bogʻlanib boʻlmadi! Serverni yoqing.');
  }
});

// Ro'yxatdan o'tish
registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideAlert();

  const full_name = document.getElementById('regName').value.trim();
  const student_id = document.getElementById('regStudentId').value.trim();
  const password = document.getElementById('regPassword').value;

  try {
    const res = await fetch(`${API_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ full_name, student_id, password })
    });

    const data = await res.json();
    if (!res.ok) {
      return showAlert(data.error || 'Roʻyxatdan oʻtishda xatolik!');
    }

    showAlert('Roʻyxatdan oʻtdingiz! Endi ID va parol bilan kiring.', 'success');
    registerForm.reset();
    tabLogin.click();
  } catch (err) {
    showAlert('Backend server (http://localhost:3000) bilan bogʻlanib boʻlmadi!');
  }
});