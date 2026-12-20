const closeBtn = document.querySelector('.promo-close');

if (closeBtn) {
    closeBtn.addEventListener('click', () => {
        closeBtn.closest('.promo-bar').style.display = 'none';
    });
}

const searchBox = document.querySelector('.search-box');
const searchToggle = document.querySelector('.search-toggle');
const searchInput = document.querySelector('.search-input');

// Toggle pill open/close when clicking search icon
searchToggle.addEventListener('click', () => {
    searchBox.classList.toggle('active');
    if (searchBox.classList.contains('active')) {
        searchInput.focus();
    } else {
        searchInput.value = '';
        filterProducts('');
    }
});

// Close pill if user clicks outside of it
document.addEventListener('click', (e) => {
    if (!searchBox.contains(e.target)) {
        searchBox.classList.remove('active');
    }
});

// Filter product cards live as user types
searchInput.addEventListener('input', () => {
    const query = searchInput.value.trim().toLowerCase();
    document.querySelectorAll('.product-card').forEach(card => {
        card.style.display = card.textContent.toLowerCase().includes(query) ? '' : 'none';
    });
});

// Submit search on Enter (redirects to shop page if no products are on current page)
searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        const query = searchInput.value.trim();
        if (query && document.querySelectorAll('.product-card').length === 0) {
            window.location.href = `shop.html?search=${encodeURIComponent(query)}`;
        }
    }
});

const profileBtn = document.getElementById('profileBtn');
const profileDrawer = document.getElementById('profileDrawer');
const drawerOverlay = document.getElementById('drawerOverlay');
const drawerCloseBtn = document.getElementById('drawerCloseBtn');

function openDrawer() {
    profileDrawer.classList.add('open');
    drawerOverlay.classList.add('open');
}

function closeDrawer() {
    profileDrawer.classList.remove('open');
    drawerOverlay.classList.remove('open');
}

if (profileBtn && profileDrawer && drawerOverlay) {
    profileBtn.addEventListener('click', openDrawer);
    drawerCloseBtn.addEventListener('click', closeDrawer);
    drawerOverlay.addEventListener('click', closeDrawer);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeDrawer();
    });
}

// Fetch dummy member profile from MySQL
async function loadProfile() {
    const nameEl = document.getElementById('drawerUserName');
    const emailEl = document.getElementById('drawerUserEmail');
    const phoneEl = document.getElementById('drawerUserPhone');
    if (!nameEl || !emailEl || !phoneEl) return;

    try {
        const res = await fetch('/BAGus/client/php/profile.php');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const user = await res.json();

        if (!user) {
            nameEl.textContent = 'Guest';
            emailEl.textContent = 'Not signed in';
            phoneEl.textContent = '';
            return;
        }

        const fullName = [user.Member_FName, user.Member_LName].filter(Boolean).join(' ');
        nameEl.textContent = fullName || user.Username || 'Guest';
        emailEl.textContent = user.Email || '';
        phoneEl.textContent = user.Phone_No || 'No phone number';
    } catch (err) {
        console.error('Failed to load profile:', err);
        nameEl.textContent = 'Guest';
        emailEl.textContent = 'Unable to load profile';
        phoneEl.textContent = '';
    }
}

loadProfile();