let salesChart = null;
let currentPeriod = 'daily';

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[ch]));
}

async function loadDashboard(period = 'daily') {
    currentPeriod = period;
    const body = document.getElementById('recentOrdersBody');

    try {
        const res = await fetch(`../php/dashboard_stats.php?period=${encodeURIComponent(period)}`);
        const data = await res.json();

        if (!res.ok || !data.success) {
            if (body) body.innerHTML = '<tr><td colspan="4">Please log in as an admin to view dashboard data.</td></tr>';
            return;
        }

        document.getElementById('statTotalOrders').textContent = String(data.total_orders);
        document.getElementById('statTotalSales').textContent = `RM${Number(data.total_sales).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        document.getElementById('statTotalMembers').textContent = String(data.registered_users);

        if (body) {
            const rows = data.recent_orders || [];
            body.innerHTML = rows.length === 0
                ? '<tr><td colspan="4">No orders yet.</td></tr>'
                : rows.map(o => `
                    <tr>
                        <td>#${escapeHtml(o.Order_ID)}</td>
                        <td>${escapeHtml(o.Order_Date)}</td>
                        <td>${Number(o.Total_Amount).toFixed(2)}</td>
                        <td>${escapeHtml(o.Order_Status)}</td>
                    </tr>
                `).join('');
        }

        renderSalesChart(data.series || [], period);
    } catch (err) {
        console.error('Dashboard load error:', err);
        if (body) body.innerHTML = '<tr><td colspan="4">Unable to load dashboard data.</td></tr>';
    }
}

function renderSalesChart(series, period) {
    const canvas = document.getElementById('salesChart');
    if (!canvas || typeof Chart === 'undefined') return;

    const labels = series.map(s => s.label);
    const sales = series.map(s => Number(s.total_sales));
    const counts = series.map(s => Number(s.order_count));

    if (salesChart) salesChart.destroy();

    salesChart = new Chart(canvas, {
        type: 'bar',
        data: {
            labels: labels.length ? labels : ['No Data'],
            datasets: [
                {
                    label: `Sales (RM) - ${period}`,
                    data: sales.length ? sales : [0],
                    backgroundColor: 'rgba(17, 17, 17, 0.85)',
                    borderRadius: 6
                },
                {
                    label: 'Orders',
                    data: counts.length ? counts : [0],
                    type: 'line',
                    borderColor: '#b5835a',
                    backgroundColor: '#b5835a',
                    yAxisID: 'y1',
                    tension: 0.3
                }
            ]
        },
        options: {
            responsive: true,
            scales: {
                y: { beginAtZero: true, title: { display: true, text: 'Sales (RM)' } },
                y1: { beginAtZero: true, position: 'right', grid: { drawOnChartArea: false }, title: { display: true, text: 'Orders' }, ticks: { stepSize: 1 } }
            }
        }
    });
}

document.querySelectorAll('.period-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.period-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        loadDashboard(btn.dataset.period);
    });
});

loadDashboard(currentPeriod);
