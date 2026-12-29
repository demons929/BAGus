const CART_URL = '../../cart.php';
const CHECKOUT_URL = '../php/checkout.php';
const PROFILE_URL = '../php/profile.php';
const IMAGE_PATH = '../../img/product/';

const EXPRESS_DELIVERY_FEE = 10;

let cartItems = [];
let selectedDelivery = 'standard';
let selectedPayment = 'FPX';
let deliveryAddress = '';

const orderItems = document.getElementById('order-items');
const subtotalElement = document.getElementById('order-subtotal');
const deliveryElement = document.getElementById('delivery-fee');
const totalElement = document.getElementById('order-total');
const addressElement = document.getElementById('delivery-address');
const errorElement = document.getElementById('checkout-error');
const placeOrderBtn = document.getElementById('placeOrderBtn');

async function loadMemberAddress() {
    if (!addressElement) return;
    try {
        const res = await fetch(PROFILE_URL);
        if (!res.ok) {
            addressElement.textContent = 'Please log in to load your delivery address.';
            return;
        }
        const user = await res.json();
        deliveryAddress = (user && user.Address) ? String(user.Address).trim() : '';
        addressElement.textContent = deliveryAddress || 'No address saved yet. Click Change to add one.';
    } catch (err) {
        console.error('Address load error:', err);
        addressElement.textContent = 'Unable to load address.';
    }
}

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
        orderItems.innerHTML = '<tr><td colspan="4">Unable to load your cart.</td></tr>';
    }
}

function renderCart() {
    if (cartItems.length === 0) {
        orderItems.innerHTML = '<tr><td colspan="4">Your cart is empty.</td></tr>';
        if (placeOrderBtn) placeOrderBtn.disabled = true;
        return;
    }

    if (placeOrderBtn) placeOrderBtn.disabled = false;
    orderItems.innerHTML = '';

    cartItems.forEach(item => {
        const row = document.createElement('tr');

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

        const productName = document.createElement('span');
        productName.textContent = item.name;

        const productInfo = document.createElement('div');
        productInfo.className = 'checkout-product-info';
        productInfo.appendChild(productName);

        const productCell = document.createElement('td');
        const productContainer = document.createElement('div');
        productContainer.className = 'checkout-product';
        productContainer.append(image, productInfo);
        productCell.appendChild(productContainer);

        const priceCell = document.createElement('td');
        priceCell.textContent = formatPrice(item.price);

        const quantityCell = document.createElement('td');
        quantityCell.textContent = item.qty;

        const subtotalCell = document.createElement('td');
        subtotalCell.textContent = formatPrice(item.subtotal);

        row.append(productCell, priceCell, quantityCell, subtotalCell);
        orderItems.appendChild(row);
    });
}

function updateOrderSummary() {
    const subtotal = cartItems.reduce((sum, item) => sum + Number(item.subtotal), 0);
    const deliveryFee = selectedDelivery === 'express' ? EXPRESS_DELIVERY_FEE : 0;
    const total = subtotal + deliveryFee;

    subtotalElement.textContent = formatPrice(subtotal);
    deliveryElement.textContent = deliveryFee === 0 ? 'FREE' : formatPrice(deliveryFee);
    totalElement.textContent = formatPrice(total);
}

document.querySelectorAll('input[name="delivery"]').forEach(option => {
    option.addEventListener('change', () => {
        selectedDelivery = option.value;
        updateOrderSummary();
    });
});

const paymentButtons = document.querySelectorAll('.payment-button[data-payment]');
paymentButtons.forEach(button => {
    button.addEventListener('click', () => {
        paymentButtons.forEach(btn => btn.classList.remove('selected'));
        button.classList.add('selected');
        selectedPayment = button.dataset.payment;
        if (errorElement) errorElement.textContent = '';
    });
});

if (placeOrderBtn) {
    placeOrderBtn.addEventListener('click', async () => {
        if (errorElement) errorElement.textContent = '';

        if (cartItems.length === 0) {
            if (errorElement) errorElement.textContent = 'Your cart is empty.';
            return;
        }

        if (!selectedPayment) {
            if (errorElement) errorElement.textContent = 'Please select a payment method.';
            return;
        }

        placeOrderBtn.disabled = true;
        const originalText = placeOrderBtn.textContent;
        placeOrderBtn.textContent = 'Processing...';

        try {
            const res = await fetch(CHECKOUT_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    payment_method: selectedPayment,
                    delivery_method: selectedDelivery,
                    delivery_address: deliveryAddress
                })
            });

            const data = await res.json();

            if (!res.ok || !data.success) {
                if (res.status === 401) {
                    if (errorElement) errorElement.textContent = 'Please log in before placing an order.';
                    return;
                }
                if (errorElement) errorElement.textContent = data.message || 'Unable to place your order.';
                return;
            }

            sessionStorage.setItem('completedOrder', JSON.stringify(data));
            sessionStorage.setItem('completedOrderItems', JSON.stringify(data.items || cartItems));
            window.location.href = 'payment-success.html';
        } catch (err) {
            console.error('Place order failed:', err);
            if (errorElement) errorElement.textContent = 'Network error. Please try again.';
        } finally {
            placeOrderBtn.disabled = false;
            placeOrderBtn.textContent = originalText;
        }
    });
}

const closeButton = document.querySelector('.close-btn');
if (closeButton) {
    closeButton.addEventListener('click', () => {
        window.history.back();
    });
}

function formatPrice(amount) {
    return `RM${Number(amount).toFixed(2)}`;
}

loadMemberAddress();
loadCheckoutCart();
