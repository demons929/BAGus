const BASE_PATH = window.location.pathname.includes('/client/html/') ? '../../' : '';

const cartBtn = document.getElementById('cartBtn');
const cartDrawer = document.getElementById('cartDrawer');
const cartDrawerOverlay = document.getElementById('cartDrawerOverlay');
const cartDrawerCloseBtn = document.getElementById('cartDrawerCloseBtn');

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
        '&': '&',
        '<': '<',
        '>': '>',
        '"': '"',
        "'": '',
    }[ch]));
}

function openCartDrawer() {
    cartDrawer.classList.add('open');
    cartDrawerOverlay.classList.add('open');
}

function closeCartDrawer() {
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

async function sendCartAction(action,productId, qty = 1){
    const formData = new FormData();
    formData.append('action', action);
    formData.append('product_id', productId);
    formData.append('qty', qty);

    try{
        const res = await fetch(`${BASE_PATH}cart.php`,{
            method: 'POST',
            body:formData
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
            alert(data.message || 'Could not update cart.');
            return;
        }
        await loadCart();
    } catch (err) {
        console.error('Cart update failed', err);
        alert('Unable to update cart. Try again!');
    }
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
            return;
        }
        if (detailEl) detailEl.textContent = `Total: RM ${data.total.toFixed(2)}`;
        container.innerHTML = data.items.map(item => {
            const num = String(parseInt(String(item.id).replace(/\D/g, ''), 10)).padStart(2, '0');
            const imgSrc = `${BASE_PATH}img/product/bag${num}.jpg`;
            const safeName = escapeHtml(item.name);
            const safeId = escapeHtml(item.id);
            const qty = Number(item.qty);

            return `<div class="cart-row">
                        <img class="cart-item-img" src="${imgSrc}" alt="${safeName}" onerror="this.onerror=null; this.src='${BASE_PATH}img/bag.jpg';">
                        <div class="cart-item-info">
                            <span class="cart-item-name">${safeName}</span>
                            <div class="cart-qty-controls">
                                <button type="button" class="qty-btn" data-action="update" data-id="${safeId}" data-qty="${qty - 1}">−</button>
                                <span class="cart-item-qty">${qty}</span>
                                <button type="button" class="qty-btn" data-action="update" data-id="${safeId}" data-qty="${qty + 1}">+</button>
                                <button type="button" class="cart-remove-btn" data-action="remove" data-id="${safeId}">Remove</button>
                            </div>
                        </div>
                        <span class="cart-item-subtotal">RM ${Number(item.subtotal).toFixed(2)}</span>
                    </div>`;
        }).join('');

        container.querySelectorAll('button[data-action]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const action = btn.dataset.action;
                const id = btn.dataset.id;
                const qty = Number(btn.dataset.qty || 1);
                sendCartAction(action, id, qty);
            });
        });
    } catch (err) {
        console.error('Failed to load cart:', err);
    }
}

loadCart();