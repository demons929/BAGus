<?php
declare(strict_types=1);
session_start();
header('Content-Type: application/json');
require_once __DIR__ . '/../../connect.php';

if (!isset($_SESSION['user_id']) || ($_SESSION['role'] ?? '') !== 'admin') {
    http_response_code(403);
    echo json_encode(['error' => 'Unauthorized']);
    exit;
}

try {
    $status = trim((string)($_GET['status'] ?? ''));

    // Get total number of orders
    $totalResult = $conn->query('SELECT COUNT(*) AS total_orders FROM orders');
    $totalOrders = $totalResult ? (int)($totalResult->fetch_assoc()['total_orders'] ?? 0) : 0;

    if ($status !== '' && strtoupper($status) !== 'ALL') {
        $stmt = $conn->prepare(
            'SELECT Order_ID, User_ID, Total_Amount, Order_Status, Order_Date
             FROM orders
             WHERE LOWER(Order_Status) = LOWER(?)
             ORDER BY Order_Date DESC, Order_ID DESC'
        );
        $stmt->bind_param('s', $status);
        $stmt->execute();
        $orders = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
        $stmt->close();
    } else {
        $res = $conn->query(
            'SELECT Order_ID, User_ID, Total_Amount, Order_Status, Order_Date
             FROM orders
             ORDER BY Order_Date DESC, Order_ID DESC'
        );
        $orders = $res ? $res->fetch_all(MYSQLI_ASSOC) : [];
    }

    echo json_encode([
        'total_orders' => $totalOrders,
        'orders'       => $orders,
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to retrieve orders.']);
}
