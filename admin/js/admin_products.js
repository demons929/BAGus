let allProducts = [];
let currentSort = 'id';

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[ch]));
}

function getProductImg(productId) {
    const num = String(parseInt(String(productId).replace(/\D/g, ''), 10)).padStart(2, '0');
    return `../../img/product/bag${num}.jpg`;
}

async function loadProducts() {
    const grid = document.getElementById('adminProductGrid');
    const title = document.getElementById('productsTitle');

    try {
        const res = await fetch('../php/products_crud.php');
        const data = await res.json();

        if (!res.ok || !data.success) {
            grid.innerHTML = '<p>Please log in as an admin to manage products.</p>';
            return;
        }

        allProducts = data.products || [];
        if (title) title.textContent = `Products (${allProducts.length})`;
        renderProducts();
    } catch (err) {
        console.error('Load products failed:', err);
        grid.innerHTML = '<p>Unable to load products.</p>';
    }
}

function renderProducts() {
    const grid = document.getElementById('adminProductGrid');
    if (!grid) return;

    const list = [...allProducts];
    if (currentSort === 'price_asc') list.sort((a, b) => Number(a.Product_Price) - Number(b.Product_Price));
    if (currentSort === 'price_desc') list.sort((a, b) => Number(b.Product_Price) - Number(a.Product_Price));

    if (list.length === 0) {
        grid.innerHTML = '<p>No products found. Click "+ Add Product" to create one.</p>';
        return;
    }

    grid.innerHTML = list.map(p => `
        <div class="product-card">
            <img src="${getProductImg(p.Product_ID)}" alt="${escapeHtml(p.Product_Name)}" onerror="this.onerror=null; this.src='../../img/bag.jpg';">
            <div class="product-card-details">
                <h3>${escapeHtml(p.Product_Name)}</h3>
                <p>${escapeHtml(p.Product_Category)} • Stock: ${Number(p.Stock_Quantity)}</p>
                <div class="more-options" style="gap:6px;flex-wrap:wrap;">
                    <h3>RM${Number(p.Product_Price).toFixed(2)}</h3>
                    <div>
                        <button type="button" class="btn-sm" data-edit="${escapeHtml(p.Product_ID)}">Edit</button>
                        <button type="button" class="btn-sm btn-danger" data-delete="${escapeHtml(p.Product_ID)}">Delete</button>
                    </div>
                </div>
            </div>
        </div>
    `).join('');

    grid.querySelectorAll('[data-edit]').forEach(btn => {
        btn.addEventListener('click', () => {
            const p = allProducts.find(item => item.Product_ID === btn.dataset.edit);
            if (p) openModal('update', p);
        });
    });

    grid.querySelectorAll('[data-delete]').forEach(btn => {
        btn.addEventListener('click', async () => {
            const id = btn.dataset.delete;
            if (!confirm(`Delete product ${id}?`)) return;
            try {
                const res = await fetch('../php/products_crud.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ action: 'delete', Product_ID: id })
                });
                const result = await res.json();
                if (!res.ok || !result.success) {
                    alert(result.message || 'Could not delete product.');
                    return;
                }
                loadProducts();
            } catch (err) {
                console.error('Delete failed:', err);
                alert('Failed to delete product.');
            }
        });
    });
}

const modal = document.getElementById('productModal');
const form = document.getElementById('productForm');

function openModal(mode, product = null) {
    document.getElementById('prodMode').value = mode;
    document.getElementById('productModalTitle').textContent = mode === 'update' ? 'Edit Product' : 'Add Product';
    const idInput = document.getElementById('prodId');
    idInput.value = product ? product.Product_ID : '';
    idInput.readOnly = (mode === 'update');
    document.getElementById('prodName').value = product ? product.Product_Name : '';
    document.getElementById('prodCategory').value = product ? product.Product_Category : 'Backpacks';
    document.getElementById('prodDesc').value = product ? (product.Product_Description || '') : '';
    document.getElementById('prodPrice').value = product ? product.Product_Price : '';
    document.getElementById('prodStock').value = product ? product.Stock_Quantity : '';
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
}

function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
}

document.getElementById('addProductBtn').addEventListener('click', () => openModal('create'));
document.getElementById('cancelProductBtn').addEventListener('click', closeModal);
modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
});

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
        action: document.getElementById('prodMode').value,
        Product_ID: document.getElementById('prodId').value.trim(),
        Product_Name: document.getElementById('prodName').value.trim(),
        Product_Category: document.getElementById('prodCategory').value,
        Product_Description: document.getElementById('prodDesc').value.trim(),
        Product_Price: document.getElementById('prodPrice').value,
        Stock_Quantity: document.getElementById('prodStock').value
    };

    try {
        const res = await fetch('../php/products_crud.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await res.json();
        if (!res.ok || !result.success) {
            alert(result.message || 'Could not save product.');
            return;
        }
        closeModal();
        loadProducts();
    } catch (err) {
        console.error('Save product failed:', err);
        alert('Failed to save product.');
    }
});

document.querySelectorAll('#productFilters button[data-sort]').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('#productFilters button').forEach(b => b.classList.remove('active-button'));
        btn.classList.add('active-button');
        currentSort = btn.dataset.sort;
        renderProducts();
    });
});

loadProducts();
