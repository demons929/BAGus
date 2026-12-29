let allMembers = [];

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[ch]));
}

function renderMembers(members) {
    const tbody = document.getElementById('memberTable');
    if (!tbody) return;

    if (members.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6">No members found.</td></tr>';
        return;
    }

    tbody.innerHTML = members.map(m => {
        const fullName = [m.Member_FName, m.Member_LName].filter(Boolean).join(' ') || '-';
        return `
            <tr>
                <td>${escapeHtml(m.User_ID)}</td>
                <td>${escapeHtml(fullName)}</td>
                <td>${escapeHtml(m.Username)}</td>
                <td>${escapeHtml(m.Email)}</td>
                <td>${escapeHtml(m.Phone_No || '-')}</td>
                <td>${escapeHtml(m.Member_Gender || '-')}</td>
            </tr>
        `;
    }).join('');
}

async function loadMembers() {
    const tbody = document.getElementById('memberTable');
    const totalEl = document.getElementById('totalMembers');

    try {
        const res = await fetch('../php/members.php');
        const data = await res.json();

        if (!res.ok || !data.success) {
            if (tbody) tbody.innerHTML = '<tr><td colspan="6">Please log in as an admin to view members.</td></tr>';
            return;
        }

        allMembers = data.members || [];
        if (totalEl) totalEl.textContent = String(allMembers.length);
        renderMembers(allMembers);
    } catch (err) {
        console.error('Failed to load members:', err);
        if (tbody) tbody.innerHTML = '<tr><td colspan="6">Failed to load members.</td></tr>';
    }
}

const searchInput = document.getElementById('memberSearch');
if (searchInput) {
    searchInput.addEventListener('input', () => {
        const q = searchInput.value.trim().toLowerCase();
        const filtered = allMembers.filter(m =>
            `${m.User_ID} ${m.Username} ${m.Email} ${m.Member_FName} ${m.Member_LName}`.toLowerCase().includes(q)
        );
        renderMembers(filtered);
    });
}

loadMembers();
