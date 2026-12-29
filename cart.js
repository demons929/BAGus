const BASE_PATH = window.location.pathname.includes('/client/html/') ? '../../' : '';

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[ch]));
}

const cartBtn = document.getElementById('cartBtn');
const cartDrawer = document.getElementById('cartDrawer');
const cartDrawerOverlay = document.getElementById('cartDrawerOverlay');
const cartDrawerCloseBtn = document.getElementById('cartDrawerCloseBtn');

function openCartDrawer() {
    if (!cartDrawer || !cartDrawerOverlay) return;
    cartDrawer.classList.add('open');
    cartDrawerOverlay.classList.add('open');
}

function closeCartDrawer() {
    if (!cartDrawer || !cartDrawerOverlay) return;
    cartDrawer.classList.remove('open');
    cartDrawerOverlay.classList.remove('open');
}

if (cartBtn && cartDrawer && cartDrawerOverlay && cartDrawerCloseBtn) {
    cartBtn.addEventListener('click', openCartDrawer);
    cartDrawerCloseBtn.addEventListener('click', closeCartDrawer);
    cartDrawerOverlay.addEventListener('click', closeCartDrawer);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeCartDrawer();
    });
}

async function loadCart() {
    const container = document.getElementById('loadCart');
    const detailEl = document.getElementById('drawerDetail');
    if (!container) return;

    try {
        const res = await fetch(`${BASE_PATH}cart.php`);
        const data = await res.json();
        if (!data.items || data.items.length === 0) {
            container.innerHTML = '<p>Your cart is empty.</p>';
            if (detailEl) detailEl.textContent = 'Show your wardrobe some love and browse our latest styles today.';
            return;
        }
        if (detailEl) detailEl.textContent = `Total: RM ${Number(data.total).toFixed(2)}`;
        container.innerHTML = data.items.map(item => {
            const num = String(parseInt(String(item.id).replace(/\D/g, ''), 10)).padStart(2, '0');
            const imgSrc = `${BASE_PATH}img/product/bag${num}.jpg`;
            const safeName = escapeHtml(item.name);
            return `<div class="cart-row">
                        <img class="cart-item-img" src="${imgSrc}" alt="${safeName}" onerror="this.onerror=null; this.src='${BASE_PATH}img/bag.jpg';">
                        <div class="cart-item-info">
                            <span class="cart-item-name">${safeName}</span>
                            <span class="cart-item-qty">Qty: ${Number(item.qty)}</span>
                        </div>
                        <span class="cart-item-subtotal">RM ${Number(item.subtotal).toFixed(2)}</span>
                    </div>`;
        }).join('');
    } catch (err) {
        console.error('Failed to load cart:', err);
    }
}

loadCart();
