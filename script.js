const closeBtn = document.querySelector('.promo-close');

if (closeBtn) {
    closeBtn.addEventListener('click', () => {
        closeBtn.closest('.promo-bar').style.display = 'none';
    });
}

function filterProducts(query) {
    const q = String(query || '').trim().toLowerCase();
    document.querySelectorAll('.product-card').forEach(card => {
        card.style.display = card.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
}

const searchBox = document.querySelector('.search-box');
const searchToggle = document.querySelector('.search-toggle');
const searchInput = document.querySelector('.search-input');

if (searchBox && searchToggle && searchInput) {
    searchToggle.addEventListener('click', () => {
        searchBox.classList.toggle('active');
        if (searchBox.classList.contains('active')) {
            searchInput.focus();
        } else {
            searchInput.value = '';
            filterProducts('');
        }
    });

    document.addEventListener('click', (e) => {
        if (!searchBox.contains(e.target)) {
            searchBox.classList.remove('active');
        }
    });

    searchInput.addEventListener('input', () => {
        filterProducts(searchInput.value);
    });

    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const query = searchInput.value.trim();
            if (query && document.querySelectorAll('.product-card').length === 0) {
                window.location.href = `index.html?search=${encodeURIComponent(query)}`;
            }
        }
    });
}
