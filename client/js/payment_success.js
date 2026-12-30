
const order = JSON.parse(
    sessionStorage.getItem('completedOrder') || 'null'
);

const products = JSON.parse(
    sessionStorage.getItem('completedOrderItems') || '[]'
);

if (!order) {
    document.querySelector('.success-container').innerHTML = `
        <h1>No Order Information Found</h1>
        <p>Please return to the checkout page.</p>
        <button class="home-button" onclick="goOrders()">
            View My Orders
        </button>
        <button class="home-button" onclick="goHome()">
            Back to Main Page
        </button>
    `;
} else {

    document.getElementById('order-number').textContent =
        order.order_id || '-';

    document.getElementById('order-date').textContent =
        order.order_date || '-';

    // Display payment method and status
    const pmEl = document.getElementById('payment-method');

    if (pmEl) {
        pmEl.textContent =
            `${order.payment_method || '-'} (${order.payment_status || 'Paid'})`;
    }

    document.getElementById('total-paid').textContent =
        `RM${Number(order.total || 0).toFixed(2)}`;

    document.getElementById('payment-method').textContent =
    order.payment_method || '-';

    document.getElementById('delivery-method').textContent =
        order.delivery_method === 'express'
            ? 'Express Delivery'
            : 'Standard Delivery';

    document.getElementById('delivery-address').textContent =
        order.delivery_address || 'Address not provided';

    const productList = document.getElementById('product-list');

    products.forEach(item => {

        const productNumber = String(
            parseInt(String(item.id).replace(/\D/g, ''), 10)
        ).padStart(2, '0');

        const row = document.createElement('div');
        row.className = 'product-row';

        const image = document.createElement('img');
        image.src = `../../img/product/bag${productNumber}.jpg`;
        image.alt = item.name;

        image.onerror = () => {
            image.onerror = null;
            image.src = '../../img/bag.jpg';
        };

        const details = document.createElement('div');
        details.className = 'product-details';

        const name = document.createElement('strong');
        name.textContent = item.name;

        const price = document.createElement('p');
        price.textContent =
            `RM${Number(item.price).toFixed(2)} each`;

        details.append(name, price);

        const quantity = document.createElement('span');
        quantity.className = 'product-quantity';
        quantity.textContent = `Qty: ${item.qty}`;

        const subtotal = document.createElement('strong');
        subtotal.className = 'product-price';
        subtotal.textContent =
            `RM${Number(item.subtotal).toFixed(2)}`;

        row.append(image, details, quantity, subtotal); 
        productList.appendChild(row);
    });

    // Remove temporary order information after displaying it.
    sessionStorage.removeItem('completedOrder');
    sessionStorage.removeItem('completedOrderItems');
}

function goHome() {
    window.location.href = 'main.html';
}
