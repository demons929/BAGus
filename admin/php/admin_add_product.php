
<?php
session_start();
require_once '../../connect.php';

header('Content-Type: application/json');

// Check admin authentication
if (!isset($_SESSION['user_id'], $_SESSION['role']) ||
    $_SESSION['role'] !== 'admin') {

    http_response_code(401);
    echo json_encode([
        'success' => false,
        'message' => 'Unauthorized'
    ]);
    exit;
}

// Accept POST requests only
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode([
        'success' => false,
        'message' => 'Invalid request method.'
    ]);
    exit;
}

// Retrieve JSON data from JavaScript
$data = json_decode(file_get_contents('php://input'), true);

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
            'message' => "Missing required field: $field"
        ]);
        exit;
    }
}

// Assign product values
$productID = trim($data['Product_ID']);
$productName = trim($data['Product_Name']);
$productCategory = trim($data['Product_Category']);
$productDescription = trim($data['Product_Description']);
$productPrice = $data['Product_Price'];
$productStock = $data['Stock_Quantity'];

// Validate price and stock
if (!is_numeric($productPrice) ||
    $productPrice <= 0 ||
    !is_numeric($productStock) ||
    (int)$productStock != $productStock ||
    $productStock < 0) {

    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Invalid price or stock quantity.'
    ]);
    exit;
}

// Check whether Product ID already exists
$checkSQL = "SELECT Product_ID FROM product WHERE Product_ID = ?";
$checkStmt = $conn->prepare($checkSQL);

$checkStmt->bind_param("s", $productID);
$checkStmt->execute();

$result = $checkStmt->get_result();

if ($result->num_rows > 0) {
    http_response_code(409);
    echo json_encode([
        'success' => false,
        'message' => 'Product ID already exists.'
    ]);

    $checkStmt->close();
    $conn->close();
    exit;
}

$checkStmt->close();

// Insert new product
$sql = "INSERT INTO product
        (Product_ID, Product_Name, Product_Category,
         Product_Description, Product_Price, Stock_Quantity)
        VALUES (?, ?, ?, ?, ?, ?)";

$stmt = $conn->prepare($sql);

if (!$stmt) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Failed to prepare product insertion.'
    ]);
    exit;
}

$stmt->bind_param(
    "ssssdi",
    $productID,
    $productName,
    $productCategory,
    $productDescription,
    $productPrice,
    $productStock
);

if ($stmt->execute()) {

    echo json_encode([
        'success' => true,
        'message' => 'Product added successfully.'
    ]);

} else {

    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Failed to add product.'
    ]);
}

$stmt->close();
$conn->close();
?>
