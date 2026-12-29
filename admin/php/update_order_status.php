<?php
declare(strict_types=1);
session_start();
header('Content-Type: application/json');
require_once __DIR__ . '/../../connect.php';

if (!isset($_SESSION['user_id']) || ($_SESSION['role'] ?? '') !== 'admin') {
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) {
    $input = $_POST;
}

$orderId = trim((string)($input['order_id'] ?? ''));
$status  = trim((string)($input['status'] ?? ''));

$allowed = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
if ($orderId === '' || !in_array($status, $allowed, true)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid order ID or status.']);
    exit;
}

try {
    $stmt = $conn->prepare('UPDATE orders SET Order_Status = ? WHERE Order_ID = ?');
    $stmt->bind_param('ss', $status, $orderId);
    $stmt->execute();
    $stmt->close();

    echo json_encode(['success' => true, 'message' => 'Order status updated.']);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Unable to update order status.']);
}
