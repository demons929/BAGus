<?php
declare(strict_types=1);
session_start();
header('Content-Type: application/json');
require_once __DIR__ . '/../../connect.php';

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Please log in to view your orders.']);
    exit;
}

$userId = (string)$_SESSION['user_id'];

try {
    $stmt = $conn->prepare(
        "SELECT o.Order_ID, o.Order_Date, o.Order_Status, o.Total_Amount,
                p.Payment_ID, p.Payment_Method, p.Payment_Status, p.Payment_Date
         FROM orders o
         LEFT JOIN payment p ON p.Order_ID = o.Order_ID
         WHERE o.User_ID = ?
         ORDER BY o.Order_Date DESC, o.Order_ID DESC"
    );
    $stmt->bind_param('s', $userId);
    $stmt->execute();
    $orders = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
    $stmt->close();

    $itemStmt = $conn->prepare(
        "SELECT oi.Product_ID, pr.Product_Name, oi.Quantity, oi.Unit_Price
         FROM order_item oi
         LEFT JOIN product pr ON pr.Product_ID = oi.Product_ID
         WHERE oi.Order_ID = ?"
    );

    foreach ($orders as &$order) {
        $oid = $order['Order_ID'];
        $itemStmt->bind_param('s', $oid);
        $itemStmt->execute();
        $items = $itemStmt->get_result()->fetch_all(MYSQLI_ASSOC);
        foreach ($items as &$item) {
            $item['Quantity'] = (int)$item['Quantity'];
            $item['Unit_Price'] = (float)$item['Unit_Price'];
            $item['Subtotal'] = $item['Quantity'] * $item['Unit_Price'];
        }
        $order['items'] = $items;
        $order['Total_Amount'] = (float)$order['Total_Amount'];
    }
    $itemStmt->close();

    echo json_encode(['success' => true, 'orders' => $orders]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Unable to load orders.']);
}
