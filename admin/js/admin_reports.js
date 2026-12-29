let reportChart = null;

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[ch]));
}

async function loadReport(period = 'daily') {
    const body = document.getElementById('reportTableBody');
    const meta = document.getElementById('reportMeta');
    const totalSalesEl = document.getElementById('reportTotalSales');
    const totalOrdersEl = document.getElementById('reportTotalOrders');

    try {
        const res = await fetch(`../php/dashboard_stats.php?period=${encodeURIComponent(period)}`);
        const data = await res.json();

        if (!res.ok || !data.success) {
            body.innerHTML = '<tr><td colspan="3">Please log in as an admin to view reports.</td></tr>';
            return;
        }

        const series = data.series || [];
        const label = period.charAt(0).toUpperCase() + period.slice(1);
        meta.textContent = `Period: ${label} • Generated: ${new Date().toLocaleDateString('en-MY')}`;
        totalSalesEl.textContent = `RM${Number(data.total_sales).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        totalOrdersEl.textContent = `${data.total_orders} total orders`;

        body.innerHTML = series.length === 0
            ? '<tr><td colspan="3">No transactions recorded yet.</td></tr>'
            : series.map(s => `
                <tr>
                    <td>${escapeHtml(s.label)}</td>
                    <td>${Number(s.order_count)}</td>
                    <td>${Number(s.total_sales).toFixed(2)}</td>
                </tr>
            `).join('');

        const canvas = document.getElementById('reportChart');
        if (canvas && typeof Chart !== 'undefined') {
            if (reportChart) reportChart.destroy();
            reportChart = new Chart(canvas, {
                type: 'line',
                data: {
                    labels: series.length ? series.map(s => s.label) : ['No Data'],
                    datasets: [{
                        label: `Sales (RM) - ${label}`,
                        data: series.length ? series.map(s => Number(s.total_sales)) : [0],
                        borderColor: '#111',
                        backgroundColor: 'rgba(17, 17, 17, 0.1)',
                        fill: true,
                        tension: 0.3
                    }]
                },
                options: {
                    responsive: true,
                    scales: {
                        y: { beginAtZero: true }
                    }
                }
            });
        }
    } catch (err) {
        console.error('Report load error:', err);
        body.innerHTML = '<tr><td colspan="3">Failed to load report.</td></tr>';
    }
}

document.querySelectorAll('.period-btn[data-period]').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.period-btn[data-period]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        loadReport(btn.dataset.period);
    });
});

loadReport('daily');
