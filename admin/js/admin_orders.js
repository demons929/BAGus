const orderTable = document.getElementById('orderTable');
const totalOrders = document.getElementById('totalOrders');
let currentStatusFilter = 'ALL';

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[ch]));
}

async function loadOrders(status = 'ALL') {
    currentStatusFilter = status;
    try {
        const query = status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
        const response = await fetch(`../php/admin_page.php${query}`);
        const data = await response.json();

        if (!response.ok || data.error) {
            orderTable.innerHTML = '<tr><td colspan="5">Please log in as an admin to view orders.</td></tr>';
            return;
        }

        totalOrders.textContent = String(data.total_orders ?? 0);
        displayOrders(data.orders || []);
        if (typeof applyStatusStyles === 'function') applyStatusStyles();
    } catch (error) {
        console.error('Failed to load orders:', error);
        orderTable.innerHTML = '<tr><td colspan="5">Failed to load orders.</td></tr>';
    }
}

function displayOrders(orders) {
    orderTable.innerHTML = '';

    if (orders.length === 0) {
        orderTable.innerHTML = '<tr><td colspan="5">No matching orders found.</td></tr>';
        return;
    }

    const statuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

    orders.forEach(order => {
        const row = document.createElement('tr');
        const optionsHtml = statuses.map(s =>
            `<option value="${s}" ${order.Order_Status === s ? 'selected' : ''}>${s}</option>`
        ).join('');

        row.innerHTML = `
            <td>#${escapeHtml(order.Order_ID)}</td>
            <td>${escapeHtml(order.Order_Date || '-')}</td>
            <td>${Number(order.Total_Amount).toFixed(2)}</td>
            <td><span class="status-text">${escapeHtml(order.Order_Status)}</span></td>
            <td>
                <select class="status-select" data-order-id="${escapeHtml(order.Order_ID)}">
                    ${optionsHtml}
                </select>
            </td>
        `;

        row.querySelector('.status-select').addEventListener('change', async (e) => {
            const newStatus = e.target.value;
            const orderId = e.target.dataset.orderId;
            try {
                const res = await fetch('../php/update_order_status.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ order_id: orderId, status: newStatus })
                });
                const result = await res.json();
                if (!res.ok || !result.success) {
                    alert(result.message || 'Could not update status.');
                    return;
                }
                loadOrders(currentStatusFilter);
            } catch (err) {
                console.error('Status update failed:', err);
                alert('Failed to update order status.');
            }
        });

        orderTable.appendChild(row);
    });
}

document.querySelectorAll('#orderFilters button[data-status]').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('#orderFilters button').forEach(b => b.classList.remove('active-button'));
        btn.classList.add('active-button');
        loadOrders(btn.dataset.status);
    });
});

loadOrders();
