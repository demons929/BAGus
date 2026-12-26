
<?php
declare(strict_types=1);

session_start();
header('Content-Type: application/json');

require_once __DIR__ . '/connect.php';

/**
 * Return a JSON response and stop execution.
 */
function respond(int $status, array $data): void
{
    http_response_code($status);
    echo json_encode($data);
    exit;
}

// --------------------------------------------------
// 1. Check customer login
// --------------------------------------------------

$userId = $_SESSION['User_ID'] ?? null;

if (!$userId) {
    respond(401, [
        'success' => false,
        'message' => 'Please log in before placing an order.'
    ]);
}

// --------------------------------------------------
// 2. Check shopping cart
// --------------------------------------------------

$cart = $_SESSION['cart'] ?? [];

if (empty($cart) || !is_array($cart)) {
    respond(400, [
        'success' => false,
        'message' => 'Your cart is empty.'
    ]);
}

// --------------------------------------------------
// 3. Read checkout information
// --------------------------------------------------

$input = json_decode(file_get_contents('php://input'), true);

if (!is_array($input)) {
    respond(400, [
        'success' => false,
        'message' => 'Invalid checkout request.'
    ]);
}

$paymentMethod = $input['payment_method'] ?? '';

$allowedMethods = [
    'Credit Card',
    'Debit Card',
    'GrabPay',
    'Boost',
    'Touch n Go',
    'FPX'
];

if (!in_array($paymentMethod, $allowedMethods, true)) {
    respond(400, [
        'success' => false,
        'message' => 'Invalid payment method.'
    ]);
}

// --------------------------------------------------
// 4. Validate delivery method
// --------------------------------------------------

$deliveryMethod = $input['delivery_method'] ?? 'standard';

if (!in_array($deliveryMethod, ['standard', 'express'], true)) {
    respond(400, [
        'success' => false,
        'message' => 'Invalid delivery method.'
    ]);
}

// Both delivery options are currently free.
// Update these values when delivery fees are decided.
$deliveryFee = 0.00;

if ($deliveryMethod === 'express') {
    $deliveryFee = 0.00;
}

// --------------------------------------------------
// 5. Create order
// --------------------------------------------------

$transactionStarted = false;

try {

    $conn->begin_transaction();
    $transactionStarted = true;

    // Confirm that the user is a registered member.
    $stmt = $conn->prepare(
        "SELECT User_ID
         FROM member
         WHERE User_ID = ?
         LIMIT 1"
    );

    $stmt->bind_param('s', $userId);
    $stmt->execute();

    $member = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if (!$member) {
        throw new Exception('Customer account not found.');
    }

    // --------------------------------------------------
    // 6. Retrieve products and validate stock
    // --------------------------------------------------

    $orderItems = [];
    $subtotal = 0.00;

    foreach ($cart as $productId => $quantity) {

        $productId = (string)$productId;

        if (
            filter_var($quantity, FILTER_VALIDATE_INT) === false ||
            (int)$quantity < 1
        ) {
            throw new Exception('Invalid product quantity.');
        }

        $quantity = (int)$quantity;

        // Lock the product record during checkout.
        $stmt = $conn->prepare(
            "SELECT Product_ID,
                    Product_Name,
                    Product_Price,
                    Stock_Quantity
             FROM product
             WHERE Product_ID = ?
             FOR UPDATE"
        );

        $stmt->bind_param('s', $productId);
        $stmt->execute();

        $product = $stmt->get_result()->fetch_assoc();
        $stmt->close();

        if (!$product) {
            throw new Exception(
                'A product in your cart no longer exists.'
            );
        }

        if ($quantity > (int)$product['Stock_Quantity']) {
            throw new Exception(
                $product['Product_Name'] . ' has insufficient stock.'
            );
        }

        $unitPrice = (float)$product['Product_Price'];
        $itemSubtotal = $unitPrice * $quantity;

        $subtotal += $itemSubtotal;

        $orderItems[] = [
            'Product_ID' => $productId,
            'Quantity' => $quantity,
            'Unit_Price' => $unitPrice
        ];
    }

    $totalAmount = $subtotal + $deliveryFee;

    // --------------------------------------------------
    // 7. Generate order and payment IDs
    // --------------------------------------------------

    $orderId = 'ORD-' . date('Y') . '-' .
        strtoupper(bin2hex(random_bytes(4)));

    $paymentId = 'PAY-' . date('Y') . '-' .
        strtoupper(bin2hex(random_bytes(4)));

    $orderDate = date('Y-m-d');
    $paymentDate = date('Y-m-d');

    $orderStatus = 'Pending';
    $paymentStatus = 'Pending';

    // --------------------------------------------------
    // 8. Insert order into orders table
    // --------------------------------------------------

    $stmt = $conn->prepare(
        "INSERT INTO orders
         (Order_ID, User_ID, Order_Date,
          Order_Status, Total_Amount)
         VALUES (?, ?, ?, ?, ?)"
    );

    $stmt->bind_param(
        'ssssd',
        $orderId,
        $userId,
        $orderDate,
        $orderStatus,
        $totalAmount
    );

    $stmt->execute();
    $stmt->close();

    // --------------------------------------------------
    // 9. Insert order items and deduct stock
    // --------------------------------------------------

    $itemStmt = $conn->prepare(
        "INSERT INTO order_item
         (Order_ID, Product_ID, Quantity, Unit_Price)
         VALUES (?, ?, ?, ?)"
    );

    $stockStmt = $conn->prepare(
        "UPDATE product
         SET Stock_Quantity = Stock_Quantity - ?
         WHERE Product_ID = ?
         AND Stock_Quantity >= ?"
    );

    foreach ($orderItems as $item) {

        $productId = $item['Product_ID'];
        $quantity = $item['Quantity'];
        $unitPrice = $item['Unit_Price'];

        // Insert order item.
        $itemStmt->bind_param(
            'ssid',
            $orderId,
            $productId,
            $quantity,
            $unitPrice
        );

        $itemStmt->execute();

        // Deduct product stock.
        $stockStmt->bind_param(
            'isi',
            $quantity,
            $productId,
            $quantity
        );

        $stockStmt->execute();

        if ($stockStmt->affected_rows !== 1) {
            throw new Exception(
                'Unable to update product stock.'
            );
        }
    }

    $itemStmt->close();
    $stockStmt->close();

    // --------------------------------------------------
    // 10. Insert payment record
    // --------------------------------------------------

    $stmt = $conn->prepare(
        "INSERT INTO payment
         (Payment_ID, Order_ID, Amount,
          Payment_Method, Payment_Status, Payment_Date)
         VALUES (?, ?, ?, ?, ?, ?)"
    );

    $stmt->bind_param(
        'ssdsss',
        $paymentId,
        $orderId,
        $totalAmount,
        $paymentMethod,
        $paymentStatus,
        $paymentDate
    );

    $stmt->execute();
    $stmt->close();

    // --------------------------------------------------
    // 11. Commit transaction
    // --------------------------------------------------

    $conn->commit();
    $transactionStarted = false;

    // Clear cart only after successful order creation.
    unset($_SESSION['cart']);

    respond(200, [
        'success' => true,
        'message' => 'Order placed successfully.',
        'order_id' => $orderId,
        'payment_id' => $paymentId,
        'total' => number_format($totalAmount, 2, '.', ''),
        'payment_method' => $paymentMethod,
        'payment_status' => $paymentStatus
    ]);

} catch (Throwable $e) {

    if ($transactionStarted) {
        $conn->rollback();
    }

    // Keep technical errors in the server log.
    error_log('Checkout error: ' . $e->getMessage());

    respond(400, [
        'success' => false,
        'message' => 'Unable to place your order. Please try again.'
    ]);
}
