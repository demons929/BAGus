function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[ch]));
}

async function loadMemberOrders() {
    const container = document.getElementById('ordersList');
    if (!container) return;

    try {
        const res = await fetch('../php/orders.php');
        const data = await res.json();

        if (!res.ok || !data.success) {
            container.innerHTML = `<p>${escapeHtml(data.message || 'Please log in to view your orders.')}</p>`;
            return;
        }

        const orders = data.orders || [];
        if (orders.length === 0) {
            container.innerHTML = '<p>You have not placed any orders yet.</p>';
            return;
        }

        container.innerHTML = orders.map(order => {
            const rows = (order.items || []).map(item => `
                <tr>
                    <td>${escapeHtml(item.Product_Name || item.Product_ID)}</td>
                    <td>RM${Number(item.Unit_Price).toFixed(2)}</td>
                    <td>${Number(item.Quantity)}</td>
                    <td>RM${Number(item.Subtotal).toFixed(2)}</td>
                </tr>
            `).join('');

            return `
                <article class="order-card">
                    <div class="order-card-top">
                        <div>
                            <strong>${escapeHtml(order.Order_ID)}</strong>
                            <div style="font-size:13px;color:#666;">Date: ${escapeHtml(order.Order_Date)}</div>
                        </div>
                        <span class="order-badge">${escapeHtml(order.Order_Status)}</span>
                    </div>
                    <table class="order-items-table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Unit Price</th>
                                <th>Qty</th>
                                <th>Subtotal</th>
                            </tr>
                        </thead>
                        <tbody>${rows || '<tr><td colspan="4">No item details found.</td></tr>'}</tbody>
                    </table>
                    <div class="order-card-footer">
                        <span style="color:#555;">Payment: ${escapeHtml(order.Payment_Method || '-')} (${escapeHtml(order.Payment_Status || '-')})</span>
                        <strong>Total: RM${Number(order.Total_Amount).toFixed(2)}</strong>
                    </div>
                </article>
            `;
        }).join('');
    } catch (err) {
        console.error('Failed to load orders:', err);
        container.innerHTML = '<p>Unable to load your orders right now.</p>';
    }
}

loadMemberOrders();
