<?php
session_start();
require_once '../../connect.php';

header('Content-Type: application/json');

if (!isset($_SESSION['user_id'], $_SESSION['role']) ||
    $_SESSION['role'] !== 'admin') {

    http_response_code(401);
    echo json_encode([
        'success' => false,
        'message' => 'Unauthorized'
    ]);
    exit;
}

$sql = "SELECT Product_ID, Product_Name, Product_Category,
               Product_Description, Product_Price, Stock_Quantity
        FROM product
        ORDER BY Product_ID ASC";

$result = $conn->query($sql);

if (!$result) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Failed to retrieve products.'
    ]);
    exit;
}

$products = [];

while ($row = $result->fetch_assoc()) {
    $products[] = $row;
}

echo json_encode([
    'success' => true,
    'products' => $products
]);

$result->free();
$conn->close();
?>