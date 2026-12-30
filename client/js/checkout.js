const CART_URL = '../../cart.php';
const IMAGE_PATH = '../../img/product/';

// Set the express delivery fee when decided.
const EXPRESS_DELIVERY_FEE = 20;

let cartItems = [];
let selectedDelivery = 'standard';

const orderItems = document.getElementById('order-items');
const subtotalElement = document.getElementById('order-subtotal');
const deliveryElement = document.getElementById('delivery-fee');
const totalElement = document.getElementById('order-total');

async function loadDeliveryAddress() {
    try {
        const response = await fetch('../php/profile.php');
        const data = await response.json();

        if (!response.ok || !data) {
            throw new Error('Unable to retrieve address.');
        }

        document.getElementById('delivery-address').textContent =
            data.Address || 'Please update your delivery address.';

    } catch (error) {
        console.error('Address loading error:', error);
    }
}

loadDeliveryAddress();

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

let selectedPayment = '';

const paymentButtons = document.querySelectorAll('.payment-button');

paymentButtons.forEach(button => {
    button.addEventListener('click', async () => {

        // Select payment method
        paymentButtons.forEach(btn =>
            btn.classList.remove('selected')
        );

        button.classList.add('selected');
        selectedPayment = button.dataset.payment;

        // Calculate total
        const subtotal = cartItems.reduce(
            (sum, item) => sum + Number(item.subtotal), 0
        );

        const deliveryFee =
            selectedDelivery === 'express' ? EXPRESS_DELIVERY_FEE : 0;

        const total = subtotal + deliveryFee;

        // Confirm dummy payment
        const confirmed = confirm(
            `Confirm payment of RM${total.toFixed(2)} via ${selectedPayment}?`
        );

        if (confirmed) {
            await placeOrder();
        }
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

async function placeOrder() {

    try {
        const response = await fetch('../php/checkout.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                payment_method: selectedPayment,
                delivery_method: selectedDelivery
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            alert(data.message || 'Unable to place order.');
            return;
        }

        // Save order details for payment success page
        sessionStorage.setItem('completedOrder', JSON.stringify({
            order_id: data.order_id,
            order_date: data.order_date,
            total: data.total,
            delivery_method: selectedDelivery,
            delivery_address: data.delivery_address
        }));

        sessionStorage.setItem(
            'completedOrderItems',
            JSON.stringify(cartItems)
        );

        // Redirect to success page
        window.location.href = 'payment-success.html';

    } catch (error) {
    console.error('Checkout error:', error);
    alert('Checkout error: ' + error.message);
    }
}
