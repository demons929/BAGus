let selectedCategory = 'All';
let priceOrder = 'asc';
let categoriesLoaded = false;

const categoryIcons = {
    'All':                'category',
    'Backpacks':          'backpack',
    'Tote Bags':          'shopping_bag',
    'Crossbody & Slings': 'work',
    'Handbags':           'local_mall',
    'Travel & Duffels':   'luggage'
};

const categoryBtn   = document.getElementById('categoryBtn');
const categoryIcon  = document.getElementById('categoryIcon');
const categoryLabel = document.getElementById('categoryLabel');
const categoryMenu  = document.getElementById('categoryMenu');
const priceSortBtn  = document.getElementById('priceSortBtn');
const priceSortIcon = document.getElementById('priceSortIcon');
const priceSortLabel = document.getElementById('priceSortLabel');
const productGrid   = document.getElementById('productGrid');
const heroTrack     = document.getElementById('heroTrack');
const heroDots      = document.querySelectorAll('.hero-dot');
const heroPrev      = document.getElementById('heroPrev');
const heroNext      = document.getElementById('heroNext');
const heroCarousel  = document.querySelector('.hero-carousel');

let currentSlide = 0;
const totalSlides = heroDots.length;
let autoSlideTimer;

function updateDots(index) {
    heroDots.forEach((dot, i) => {
        dot.classList.toggle('active', i === index);
    });
}

function goToSlide(index) {
    if (!heroTrack || totalSlides === 0) return;
    currentSlide = (index + totalSlides) % totalSlides; // wraps around both ends
    heroTrack.scrollTo({
        left: currentSlide * heroTrack.clientWidth,
        behavior: 'smooth'
    });
    updateDots(currentSlide);
}

function startAutoSlide() {
    stopAutoSlide();
    autoSlideTimer = setInterval(() => {
        goToSlide(currentSlide + 1);
    }, 4000); // change 4000 to adjust delay (ms)
}

function stopAutoSlide() {
    clearInterval(autoSlideTimer);
    }

    heroDots.forEach((dot) => {
        dot.addEventListener('click', () => {
            goToSlide(Number(dot.dataset.index));
            startAutoSlide(); // reset timer after manual click
        });
    });

    if (heroPrev) {
        heroPrev.addEventListener('click', () => {
            goToSlide(currentSlide - 1);
            startAutoSlide();
        });
    }

    if (heroNext) {
        heroNext.addEventListener('click', () => {
            goToSlide(currentSlide + 1);
            startAutoSlide();
        });
    }

    // Keep dots synced when user swipes or scrolls manually
    if (heroTrack) {
        heroTrack.addEventListener('scroll', () => {
            const index = Math.round(heroTrack.scrollLeft / heroTrack.clientWidth);
            if (index !== currentSlide && index >= 0 && index < totalSlides) {
                currentSlide = index;
                updateDots(currentSlide);
            }
        });
    }

    // Pause auto-scroll on hover
    if (heroCarousel) {
        heroCarousel.addEventListener('mouseenter', stopAutoSlide);
        heroCarousel.addEventListener('mouseleave', startAutoSlide);
    }

startAutoSlide();


// Toggle category menu on click
categoryBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    categoryMenu.classList.toggle('open');
});

// Select a category and re-query MySQL
categoryMenu.addEventListener('click', (e) => {
    const item = e.target.closest('li[data-category]');
    if (!item) return;

    selectedCategory = item.dataset.category;
    categoryIcon.textContent = categoryIcons[selectedCategory] || 'category';
    categoryLabel.textContent = `Category: ${selectedCategory}`;

    categoryMenu.querySelectorAll('li').forEach(li => li.classList.remove('active'));
    item.classList.add('active');
    categoryMenu.classList.remove('open');

    loadProducts();
});

document.addEventListener('click', () => categoryMenu.classList.remove('open'));

// Toggle Low->High / High->Low and re-query MySQL
priceSortBtn.addEventListener('click', () => {
    priceOrder = (priceOrder === 'asc') ? 'desc' : 'asc';
    priceSortIcon.textContent = (priceOrder === 'asc') ? 'arrow_upward' : 'arrow_downward';
    priceSortLabel.textContent = (priceOrder === 'asc')
        ? 'Price: Low to High'
        : 'Price: High to Low';

    loadProducts();
});

function renderProducts(products) {
    if (!Array.isArray(products) || products.length === 0) {
        productGrid.innerHTML = '<p class="status-message">No products found.</p>';
        return;
    }

    productGrid.innerHTML = '';
    products.forEach((product) => {
        const card = document.createElement('article');
        card.className = 'product-card';

        const name = document.createElement('h3');
        name.textContent = product.Product_Name;

        const category = document.createElement('p');
        category.className = 'product-category';
        category.textContent = product.Product_Category;

        const description = document.createElement('p');
        description.className = 'product-description';
        description.textContent = product.Product_Description || '';

        const price = document.createElement('p');
        price.className = 'product-price';
        price.textContent = `RM ${Number(product.Product_Price).toFixed(2)}`;

        const stock = document.createElement('p');
        stock.className = 'product-stock';
        stock.textContent = `Stock: ${product.Stock_Quantity}`;

        const addToCartBtn = document.createElement('button');
        addToCartBtn.type = 'button';
        addToCartBtn.className = 'btn-add-to-cart';
        addToCartBtn.setAttribute('aria-label', 'Add to Cart');
        addToCartBtn.dataset.productId = product.Product_ID;
        addToCartBtn.innerHTML = '<span class="material-symbols-outlined">shopping_bag</span>';

        const inStock = Number(product.Stock_Quantity) > 0;
        if (!inStock) {
            addToCartBtn.disabled = true;
            addToCartBtn.title = 'Out of Stock';
        }
        
        addToCartBtn.addEventListener('click',async ()=>{
            addToCartBtn.disabled = true;

            const formData = new FormData();
            formData.append('product_id', product.Product_ID);
            formData.append('qty', 1);

            try{
                const res = await fetch('../../cart.php',{
                    method: 'POST',
                    body: formData 
                });
                const data = await res.json();

                if(!res.ok || !data.success){
                    alert(data.message || 'Could not add item to cart.');
                    return;
                }

                if (typeof loadCart === 'function') await loadCart();
                if(typeof openCartDrawer === 'function') openCartDrawer();
            } catch (err) {
                console.error('Add to cart failed:', err);
                alert('Unable to add item right now.');
            }finally{
                if (inStock) addToCartBtn.disabled = false;
            }
        });

        const img = document.createElement('img');
        img.className = 'product-image';
        // Use product.Product_Image when the DB column exists:
        const num = String(parseInt(String(product.Product_ID).replace(/\D/g, ''), 10)).padStart(2, '0');
        img.src = `../../img/product/bag${num}.jpg`;
        img.alt = product.Product_Name;
        img.onerror = () => { img.onerror = null; img.src = '../../img/bag.jpg'; }; // fallback

        card.append(img,name, category, description, price, stock, addToCartBtn);
        productGrid.appendChild(card);
    });
}

// Fetch live data from MySQL backend
async function loadProducts() {
    // encodeURIComponent is required for categories containing "&" (e.g. "Crossbody & Slings")
    const url = `../php/products.php?category=${encodeURIComponent(selectedCategory)}&sort=${priceOrder}`;

    try {
        const res = await fetch(url);
        if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();

        // Populate category dropdown from DB on first load
        if (!categoriesLoaded && Array.isArray(data.categories)) {
            const allOptions = ['All', ...data.categories];
            categoryMenu.innerHTML = '';
            allOptions.forEach((cat) => {
                const li = document.createElement('li');
                li.dataset.category = cat;
                if (cat === 'All') li.classList.add('active');

                const iconSpan = document.createElement('span');
                iconSpan.className = 'material-icons';
                iconSpan.textContent = categoryIcons[cat] || 'category';

                const labelSpan = document.createElement('span');
                labelSpan.textContent = cat === 'All' ? 'All Categories' : cat;

                li.append(iconSpan, labelSpan);
                categoryMenu.appendChild(li);
            });
            categoriesLoaded = true;
        }

        renderProducts(data.products);
    } catch (err) {
        console.error('Failed to load products:', err);
        productGrid.innerHTML = '<p class="status-message">Unable to load products. Make sure PHP and MySQL are running.</p>';
    }
}

// Initial load from database
loadProducts();
