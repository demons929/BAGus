<?php
declare(strict_types=1);

session_start();
header('Content-Type: application/json');

require_once __DIR__ . '/../../connect.php';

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
$userId = $_SESSION['user_id'] ?? $_SESSION['User_ID'] ?? null;

if (!$userId) {
    respond(401, [
        'success' => false,
        'message' => 'Please log in before placing an order.'
    ]);
}

$userId = (string)$userId;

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

$rawPaymentMethod = trim((string)($input['payment_method'] ?? ''));

$paymentMethodMap = [
    'FPX'         => 'FPX',
    'E-wallet'    => 'E-Wallet',
    'E-Wallet'    => 'E-Wallet',
    'card'        => 'Credit/Debit Card',
    'Credit Card' => 'Credit Card',
    'Debit Card'  => 'Debit Card',
    'GrabPay'     => 'GrabPay',
    'Boost'       => 'Boost',
    'Touch n Go'  => 'Touch n Go',
];

if (!isset($paymentMethodMap[$rawPaymentMethod])) {
    respond(400, [
        'success' => false,
        'message' => 'Please select a valid payment method.'
    ]);
}

$paymentMethod = $paymentMethodMap[$rawPaymentMethod];

// --------------------------------------------------
// 4. Validate delivery method
// --------------------------------------------------
$deliveryMethod = (string)($input['delivery_method'] ?? 'standard');

if (!in_array($deliveryMethod, ['standard', 'express'], true)) {
    respond(400, [
        'success' => false,
        'message' => 'Invalid delivery method.'
    ]);
}

$deliveryFee = 0.00;
if ($deliveryMethod === 'express') {
    $deliveryFee = 10.00;
}

// --------------------------------------------------
// 5. Create order in a transaction (dummy payment)
// --------------------------------------------------
$transactionStarted = false;

try {
    $conn->begin_transaction();
    $transactionStarted = true;

    // Fetch member + email + address for receipt and email notification
    $stmt = $conn->prepare(
        "SELECT u.User_ID, u.Username, u.Email, m.Member_Address
         FROM `user` u
         JOIN member m ON m.User_ID = u.User_ID
         WHERE u.User_ID = ?
         LIMIT 1"
    );
    $stmt->bind_param('s', $userId);
    $stmt->execute();
    $member = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if (!$member) {
        throw new Exception('Customer account not found.');
    }

    $deliveryAddress = trim((string)($input['delivery_address'] ?? ''));
    if ($deliveryAddress === '') {
        $deliveryAddress = trim((string)($member['Member_Address'] ?? ''));
    }

    // --------------------------------------------------
    // 6. Retrieve products and validate stock
    // --------------------------------------------------
    $orderItems = [];
    $receiptItems = [];
    $subtotal = 0.00;

    foreach ($cart as $productId => $quantity) {
        $productId = (string)$productId;

        if (filter_var($quantity, FILTER_VALIDATE_INT) === false || (int)$quantity < 1) {
            throw new Exception('Invalid product quantity.');
        }

        $quantity = (int)$quantity;

        $stmt = $conn->prepare(
            "SELECT Product_ID, Product_Name, Product_Price, Stock_Quantity
             FROM product
             WHERE Product_ID = ?
             FOR UPDATE"
        );
        $stmt->bind_param('s', $productId);
        $stmt->execute();
        $product = $stmt->get_result()->fetch_assoc();
        $stmt->close();

        if (!$product) {
            throw new Exception('A product in your cart no longer exists.');
        }

        if ($quantity > (int)$product['Stock_Quantity']) {
            throw new Exception($product['Product_Name'] . ' has insufficient stock.');
        }

        $unitPrice = (float)$product['Product_Price'];
        $itemSubtotal = $unitPrice * $quantity;
        $subtotal += $itemSubtotal;

        $orderItems[] = [
            'Product_ID' => $productId,
            'Quantity'   => $quantity,
            'Unit_Price' => $unitPrice,
        ];

        $receiptItems[] = [
            'id'       => $productId,
            'name'     => $product['Product_Name'],
            'price'    => $unitPrice,
            'qty'      => $quantity,
            'subtotal' => $itemSubtotal,
        ];
    }

    $totalAmount = $subtotal + $deliveryFee;

    // --------------------------------------------------
    // 7. Generate order and payment IDs
    // --------------------------------------------------
    $orderId   = 'ORD-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(4)));
    $paymentId = 'PAY-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(4)));

    $orderDate     = date('Y-m-d');
    $paymentDate   = date('Y-m-d');
    $orderStatus   = 'Processing';
    $paymentStatus = 'Paid'; // Dummy transaction succeeds immediately

    // --------------------------------------------------
    // 8. Insert order into orders table
    // --------------------------------------------------
    $stmt = $conn->prepare(
        "INSERT INTO orders (Order_ID, User_ID, Order_Date, Order_Status, Total_Amount)
         VALUES (?, ?, ?, ?, ?)"
    );
    $stmt->bind_param('ssssd', $orderId, $userId, $orderDate, $orderStatus, $totalAmount);
    $stmt->execute();
    $stmt->close();

    // --------------------------------------------------
    // 9. Insert order items and deduct stock
    // --------------------------------------------------
    $itemStmt = $conn->prepare(
        "INSERT INTO order_item (Order_ID, Product_ID, Quantity, Unit_Price)
         VALUES (?, ?, ?, ?)"
    );

    $stockStmt = $conn->prepare(
        "UPDATE product
         SET Stock_Quantity = Stock_Quantity - ?
         WHERE Product_ID = ? AND Stock_Quantity >= ?"
    );

    foreach ($orderItems as $item) {
        $productId = $item['Product_ID'];
        $quantity  = $item['Quantity'];
        $unitPrice = $item['Unit_Price'];

        $itemStmt->bind_param('ssid', $orderId, $productId, $quantity, $unitPrice);
        $itemStmt->execute();

        $stockStmt->bind_param('isi', $quantity, $productId, $quantity);
        $stockStmt->execute();

        if ($stockStmt->affected_rows !== 1) {
            throw new Exception('Unable to update product stock.');
        }
    }

    $itemStmt->close();
    $stockStmt->close();

    // --------------------------------------------------
    // 10. Insert payment record
    // --------------------------------------------------
    $stmt = $conn->prepare(
        "INSERT INTO payment (Payment_ID, Order_ID, Amount, Payment_Method, Payment_Status, Payment_Date)
         VALUES (?, ?, ?, ?, ?, ?)"
    );
    $stmt->bind_param('ssdsss', $paymentId, $orderId, $totalAmount, $paymentMethod, $paymentStatus, $paymentDate);
    $stmt->execute();
    $stmt->close();

    // --------------------------------------------------
    // 11. Commit transaction and clear cart
    // --------------------------------------------------
    $conn->commit();
    $transactionStarted = false;
    unset($_SESSION['cart']);

    // --------------------------------------------------
    // 12. Send email notification (best-effort)
    // --------------------------------------------------
    $emailSent = false;
    $recipientEmail = trim((string)($member['Email'] ?? ''));
    if ($recipientEmail !== '' && filter_var($recipientEmail, FILTER_VALIDATE_EMAIL)) {
        $subject = "BAGus Order Confirmation - {$orderId}";
        $lines = [
            "Hi {$member['Username']},",
            "",
            "Thank you for shopping with BAGus! Your order has been confirmed.",
            "Order ID: {$orderId}",
            "Payment ID: {$paymentId}",
            "Order Date: {$orderDate}",
            "Payment Method: {$paymentMethod} ({$paymentStatus})",
            "Delivery Method: " . ($deliveryMethod === 'express' ? 'Express Delivery' : 'Standard Delivery'),
            "Delivery Address: " . ($deliveryAddress !== '' ? $deliveryAddress : 'Not provided'),
            "",
            "Items:"
        ];
        foreach ($receiptItems as $ri) {
            $lines[] = sprintf("- %s x%d (RM%.2f)", $ri['name'], $ri['qty'], $ri['subtotal']);
        }
        $lines[] = "";
        $lines[] = sprintf("Total Paid: RM%.2f", $totalAmount);
        $lines[] = "";
        $lines[] = "Note: This is a simulated (dummy) transaction for the BAGus prototype.";

        $headers = "From: no-reply@bagus.local\r\nContent-Type: text/plain; charset=UTF-8";
        $emailSent = @mail($recipientEmail, $subject, implode("\r\n", $lines), $headers);
    }

    respond(200, [
        'success'          => true,
        'message'          => 'Order placed successfully.',
        'order_id'         => $orderId,
        'payment_id'       => $paymentId,
        'order_date'       => $orderDate,
        'order_status'     => $orderStatus,
        'subtotal'         => number_format($subtotal, 2, '.', ''),
        'delivery_fee'     => number_format($deliveryFee, 2, '.', ''),
        'total'            => number_format($totalAmount, 2, '.', ''),
        'payment_method'   => $paymentMethod,
        'payment_status'   => $paymentStatus,
        'delivery_method'  => $deliveryMethod,
        'delivery_address' => $deliveryAddress,
        'email_sent'       => $emailSent,
        'items'            => $receiptItems,
    ]);
} catch (Throwable $e) {
    if ($transactionStarted) {
        $conn->rollback();
    }

    error_log('Checkout error: ' . $e->getMessage());

    respond(400, [
        'success' => false,
        'message' => $e->getMessage() ?: 'Unable to place your order. Please try again.'
    ]);
}
