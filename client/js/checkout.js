const CART_URL = '../../cart.php';
const IMAGE_PATH = '../../img/product/';

// Set the express delivery fee when decided.
const EXPRESS_DELIVERY_FEE = 0;

let cartItems = [];
let selectedDelivery = 'standard';

const orderItems = document.getElementById('order-items');
const subtotalElement = document.getElementById('order-subtotal');
const deliveryElement = document.getElementById('delivery-fee');
const totalElement = document.getElementById('order-total');

async function loadCheckoutCart() {
    try {
        const response = await fetch(CART_URL);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || 'Unable to retrieve cart.');
        }

        cartItems = data.items || [];

        renderCart();
        updateOrderSummary();

    } catch (error) {
        console.error('Checkout cart error:', error);

        orderItems.innerHTML = `
            <tr>
                <td colspan="4">Unable to load your cart.</td>
            </tr>
        `;
    }
}

function renderCart() {

    if (cartItems.length === 0) {
        orderItems.innerHTML = `
            <tr>
                <td colspan="4">Your cart is empty.</td>
            </tr>
        `;

        return;
    }

    orderItems.innerHTML = '';

    cartItems.forEach(item => {

        const row = document.createElement('tr');

        // Generate product image filename from product ID.
        const productNumber = String(
            parseInt(String(item.id).replace(/\D/g, ''), 10)
        ).padStart(2, '0');

        const image = document.createElement('img');
        image.src = `${IMAGE_PATH}bag${productNumber}.jpg`;
        image.alt = item.name;

        image.onerror = () => {
            image.onerror = null;
            image.src = '../../img/bag.jpg';
        };

        // Product name
        const productName = document.createElement('span');
        productName.textContent = item.name;

        // Product details container
        const productInfo = document.createElement('div');
        productInfo.className = 'checkout-product-info';
        productInfo.appendChild(productName);

        const productCell = document.createElement('td');

        const productContainer = document.createElement('div');
        productContainer.className = 'checkout-product';

        productContainer.append(image, productInfo);
        productCell.appendChild(productContainer);

        // Price
        const priceCell = document.createElement('td');
        priceCell.textContent = formatPrice(item.price);

        // Quantity
        const quantityCell = document.createElement('td');
        quantityCell.textContent = item.qty;

        // Subtotal
        const subtotalCell = document.createElement('td');
        subtotalCell.textContent = formatPrice(item.subtotal);

        row.append(
            productCell,
            priceCell,
            quantityCell,
            subtotalCell
        );

        orderItems.appendChild(row);
    });
}

function updateOrderSummary() {

    const subtotal = cartItems.reduce(
        (sum, item) => sum + Number(item.subtotal),
        0
    );

    const deliveryFee =
        selectedDelivery === 'express'
            ? EXPRESS_DELIVERY_FEE
            : 0;

    const total = subtotal + deliveryFee;

    subtotalElement.textContent = formatPrice(subtotal);

    deliveryElement.textContent =
        deliveryFee === 0
            ? 'FREE'
            : formatPrice(deliveryFee);

    totalElement.textContent = formatPrice(total);
}


const deliveryOptions = document.querySelectorAll(
    'input[name="delivery"]'
);

deliveryOptions.forEach(option => {

    option.addEventListener('change', () => {

        selectedDelivery = option.value;

        updateOrderSummary();

    });

});

const paymentButtons = document.querySelectorAll(
    '.payment-button'
);

paymentButtons.forEach(button => {

    button.addEventListener('click', () => {

        paymentButtons.forEach(btn => {
            btn.classList.remove('selected');
        });

        button.classList.add('selected');

        console.log(
            'Selected payment method:',
            button.dataset.payment
        );

    });

});

const closeButton = document.querySelector('.close-btn');

if (closeButton) {
    closeButton.addEventListener('click', () => {
        window.history.back();
    });
}


function formatPrice(amount) {
    return `RM${Number(amount).toFixed(2)}`;
}

loadCheckoutCart();
