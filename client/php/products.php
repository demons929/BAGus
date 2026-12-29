<?php
header('Content-Type: application/json');
require_once '../../connect.php';

$category = $_GET['category'] ?? 'All';
$sortDir  = (isset($_GET['sort']) && strtolower($_GET['sort']) === 'desc') ? 'DESC' : 'ASC';

// 1. Fetch distinct categories
$catResult = $conn->query("SELECT DISTINCT Product_Category FROM product ORDER BY Product_Category ASC");
if (!$catResult) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to load categories.']);
    exit;
}
$categories = [];
while ($row = $catResult->fetch_assoc()) {
    $categories[] = $row['Product_Category'];
}

// 2. Fetch filtered & sorted bags
if ($category !== 'All' && $category !== '') {
    $stmt = $conn->prepare(
        "SELECT Product_ID, Product_Name, Product_Category, Product_Description, Product_Price, Stock_Quantity
         FROM product
         WHERE Product_Category = ?
         ORDER BY Product_Price $sortDir"
    );
    $stmt->bind_param('s', $category);
    $stmt->execute();
    $products = $stmt->get_result()->fetch_all(MYSQLI_ASSOC);
} else {
    $res = $conn->query(
        "SELECT Product_ID, Product_Name, Product_Category, Product_Description, Product_Price, Stock_Quantity
         FROM product
         ORDER BY Product_Price $sortDir"
    );
    $products = $res->fetch_all(MYSQLI_ASSOC);
}

echo json_encode([
    'categories' => $categories,
    'products'   => $products
]);