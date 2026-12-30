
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

if (!is_array($data) ||
    !isset($data['Product_ID']) ||
    trim((string)$data['Product_ID']) === '') {

    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Product ID is required.'
    ]);
    exit;
}

$productID = trim($data['Product_ID']);

// Prepare DELETE query
$sql = "DELETE FROM product WHERE Product_ID = ?";

$stmt = $conn->prepare($sql);

if (!$stmt) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Failed to prepare delete query.'
    ]);
    exit;
}

$stmt->bind_param("s", $productID);

// Execute DELETE query
try {

    if ($stmt->execute()) {

        if ($stmt->affected_rows > 0) {

            echo json_encode([
                'success' => true,
                'message' => 'Product deleted successfully.'
            ]);

        } else {

            http_response_code(404);

            echo json_encode([
                'success' => false,
                'message' => 'Product not found.'
            ]);
        }
    }

} catch (mysqli_sql_exception $e) {

    if ($e->getCode() == 1451) {

        http_response_code(409);

        echo json_encode([
            'success' => false,
            'message' => 'This product cannot be deleted because it is associated with existing orders.'
        ]);

    } else {

        http_response_code(500);

        echo json_encode([
            'success' => false,
            'message' => 'A database error occurred while deleting the product.'
        ]);
    }
}

$stmt->close();
$conn->close();
?>
