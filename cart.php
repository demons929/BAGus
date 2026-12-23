<?php
/* Before login */
/* During login */
/* After login */
/* Logout */

/* Before login (guest on index.html): Adding a bag saves it into $_SESSION['cart'][$productId] += $qty.

During login (client/php/login.php): Because login.php calls session_regenerate_id(true) (and not session_destroy()), 
everything in $_SESSION['cart'] is automatically kept when the guest becomes a member. Nothing gets overwritten.

After login (member on main.html): Adding more bags increments/adds into the exact same $_SESSION['cart'].

On logout: Destroying the session clears $_SESSION['cart'] automatically.*/

declare(strict_types=1);
session_start();
header('Content-Type: application/json');
require_once __DIR__ . '../../connect.php'; 
  
if (!isset($_SESSION['cart']) || !is_array($_SESSION['cart'])) {
    $_SESSION['cart'] = [];
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $productId = trim($_POST['product_id'] ?? '');
    $qty = max(1, (int)($_POST['qty'] ?? 1));

    if ($productId === '') {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Missing product ID.']);
        exit;
    }

    $stmt = $conn->prepare('SELECT Product_ID, Stock_Quantity FROM product WHERE Product_ID = ? LIMIT 1');
    $stmt->bind_param('s', $productId);
    $stmt->execute();
    $product = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if (!$product) {
        http_response_code(404);
        echo json_encode(['success' => false, 'message' => 'Product not found.']);
        exit;
    }

    $newQty = ($_SESSION['cart'][$productId] ?? 0) + $qty;
    if ($newQty > (int)$product['Stock_Quantity']) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Not enough stock.']);
        exit;
    }

    $_SESSION['cart'][$productId] = $newQty;
    echo json_encode(['success' => true, 'count' => array_sum($_SESSION['cart'])]);
    exit;
}

// GET: return cart items + total
$items = [];
$total = 0.0;
if (!empty($_SESSION['cart'])) {
    $ids = array_keys($_SESSION['cart']);
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $types = str_repeat('s', count($ids));

    $stmt = $conn->prepare(
        "SELECT Product_ID, Product_Name, Product_Price, Stock_Quantity
         FROM product WHERE Product_ID IN ($placeholders)"
    );
    $stmt->bind_param($types, ...$ids);
    $stmt->execute();
    $res = $stmt->get_result();

    while ($row = $res->fetch_assoc()) {
        $pid = $row['Product_ID'];
        $qty = (int)$_SESSION['cart'][$pid];
        $subtotal = $qty * (float)$row['Product_Price'];
        $total += $subtotal;
        $items[] = [
            'id'       => $pid,
            'name'     => $row['Product_Name'],
            'price'    => (float)$row['Product_Price'],
            'qty'      => $qty,
            'subtotal' => $subtotal,
        ];
    }
    $stmt->close();
}

echo json_encode(['success' => true, 'items' => $items, 'total' => $total]);
 