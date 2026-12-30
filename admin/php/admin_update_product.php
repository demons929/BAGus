<?php
session_start();
require_once '../../connect.php';

header('Content-Type: application/json');

// Verify admin access
if (!isset($_SESSION['user_id'], $_SESSION['role']) ||
    $_SESSION['role'] !== 'admin') {

    http_response_code(401);
    echo json_encode([
        'success' => false,
        'message' => 'Unauthorized'
    ]);
    exit;
}

// Only accept POST requests
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'message' => 'Invalid request method.'
    ]);
    exit;
}

// Retrieve JSON data
$data = json_decode(file_get_contents('php://input'), true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Invalid JSON data.'
    ]);
    exit;
}

// Validate required fields
$requiredFields = [
    'Product_ID',
    'Product_Name',
    'Product_Category',
    'Product_Description',
    'Product_Price',
    'Stock_Quantity'
];

foreach ($requiredFields as $field) {
    if (!isset($data[$field]) || trim((string)$data[$field]) === '') {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'message' => "Missing or empty field: $field"
        ]);
        exit;
    }
}

// Assign values
$productID = trim($data['Product_ID']);
$productName = trim($data['Product_Name']);
$productCategory = trim($data['Product_Category']);
$productDescription = trim($data['Product_Description']);
$productPrice = (float)$data['Product_Price'];
$productStock = filter_var(
    $data['Stock_Quantity'],
    FILTER_VALIDATE_INT
);

// Validate numeric values
if (!is_numeric($data['Product_Price']) || $productPrice <= 0 ||
    $productStock === false || $productStock < 0) {

    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Invalid price or stock quantity.'
    ]);
    exit;
}

// Update product
$sql = "UPDATE product
        SET Product_Name = ?,
            Product_Category = ?,
            Product_Description = ?,
            Product_Price = ?,
            Stock_Quantity = ?
        WHERE Product_ID = ?";

$stmt = $conn->prepare($sql);

if (!$stmt) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Failed to prepare update query.'
    ]);
    exit;
}

$stmt->bind_param(
    "sssdis",
    $productName,
    $productCategory,
    $productDescription,
    $productPrice,
    $productStock,
    $productID
);

if ($stmt->execute()) {
    echo json_encode([
        'success' => true,
        'message' => 'Product updated successfully.'
    ]);
} else {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Failed to update product.'
    ]);
}

$stmt->close();
$conn->close();
?>