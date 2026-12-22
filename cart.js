const cartBtn = document.getElementById('cartBtn');
const cartDrawer = document.getElementById('cartDrawer');
const drawerOverlay = document.getElementById('drawerOverlay');
const drawerCloseBtn = document.getElementById('drawerCloseBtn');

function openDrawer() {
    cartDrawer.classList.add('open');
    drawerOverlay.classList.add('open');
}

function closeDrawer() {
    cartDrawer.classList.remove('open');
    drawerOverlay.classList.remove('open');
}

if (cartBtn && cartDrawer && drawerOverlay) {
    cartBtn.addEventListener('click', openDrawer);
    drawerCloseBtn.addEventListener('click', closeDrawer);
    drawerOverlay.addEventListener('click', closeDrawer);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeDrawer();
    });
}

// Fetch dummy product from MySQL
async function loadCart() {
    const productName = document.getElementById('productName');
    const productDesc = document.getElementById('productDesc');
    const product = document.getElementById('productName');

    try {
        const res = await fetch('/BAGus/client/php/products.php');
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