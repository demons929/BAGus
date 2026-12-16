const closeBtn = document.querySelector('.promo-close');

if (closeBtn) {
    closeBtn.addEventListener('click', () => {
        closeBtn.closest('.promo-bar').style.display = 'none';
    });
}

const searchBox = document.querySelector('.search-box');
const searchToggle = document.querySelector('.search-toggle');
const searchInput = document.querySelector('.search-input');

// Toggle pill open/close when clicking search icon
searchToggle.addEventListener('click', () => {
    searchBox.classList.toggle('active');
    if (searchBox.classList.contains('active')) {
        searchInput.focus();
    } else {
        searchInput.value = '';
        filterProducts('');
    }
});

// Close pill if user clicks outside of it
document.addEventListener('click', (e) => {
    if (!searchBox.contains(e.target)) {
        searchBox.classList.remove('active');
    }
});

// Filter product cards live as user types
searchInput.addEventListener('input', () => {
    const query = searchInput.value.trim().toLowerCase();
    document.querySelectorAll('.product-card').forEach(card => {
        card.style.display = card.textContent.toLowerCase().includes(query) ? '' : 'none';
    });
});

// Submit search on Enter (redirects to shop page if no products are on current page)
searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        const query = searchInput.value.trim();
        if (query && document.querySelectorAll('.product-card').length === 0) {
            window.location.href = `shop.html?search=${encodeURIComponent(query)}`;
        }
    }
});