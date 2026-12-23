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
    const container = document.getElementById('loadCart');
    const detailEl = document.getElementById('drawerDetail');
    if (!container) return;

    try {
        const res = await fetch('client/php/cart.php');
        const data = await res.json();
        if (!data.items || data.items.length === 0) {
            container.innerHTML = '<p>Your cart is empty.</p>';
            return;
        }
        if (detailEl) detailEl.textContent = 'Total: RM ${data.total.toFixed(2)}';
        container.innerHTML = data.items.map(item =>
            '<div class="cart-row"><span>${item.name} ${item.qty}</span><span>RM ${item.subtotal.toFixed(2)}</span></div>'            
        ).join('');
    } catch (err) {
        console.error('Failed to load cart:', err);
    }
}

loadCart();