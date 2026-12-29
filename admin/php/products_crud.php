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

function respondJson(int $status, array $payload): void
{
    http_response_code($status);
    echo json_encode($payload);
    exit;
}

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $res = $conn->query(
            'SELECT Product_ID, Product_Name, Product_Category, Product_Description, Product_Price, Stock_Quantity
             FROM product
             ORDER BY Product_ID ASC'
        );
        $products = $res ? $res->fetch_all(MYSQLI_ASSOC) : [];
        respondJson(200, ['success' => true, 'products' => $products]);
    }

    $input = json_decode(file_get_contents('php://input'), true);
    if (!is_array($input)) {
        $input = $_POST;
    }

    $action = strtolower(trim((string)($input['action'] ?? '')));

    if ($action === 'delete') {
        $productId = trim((string)($input['Product_ID'] ?? ''));
        if ($productId === '') {
            respondJson(400, ['success' => false, 'message' => 'Missing Product_ID.']);
        }
        $stmt = $conn->prepare('DELETE FROM product WHERE Product_ID = ?');
        $stmt->bind_param('s', $productId);
        $stmt->execute();
        $deleted = $stmt->affected_rows > 0;
        $stmt->close();

        if (!$deleted) {
            respondJson(404, ['success' => false, 'message' => 'Product not found.']);
        }
        respondJson(200, ['success' => true, 'message' => 'Product deleted.']);
    }

    $name     = trim((string)($input['Product_Name'] ?? ''));
    $category = trim((string)($input['Product_Category'] ?? ''));
    $desc     = trim((string)($input['Product_Description'] ?? ''));
    $price    = (float)($input['Product_Price'] ?? -1);
    $stock    = (int)($input['Stock_Quantity'] ?? -1);

    if ($name === '' || $category === '' || $price < 0 || $stock < 0) {
        respondJson(400, ['success' => false, 'message' => 'Please fill in valid product name, category, price, and stock.']);
    }

    if ($action === 'create') {
        $productId = trim((string)($input['Product_ID'] ?? ''));
        if ($productId === '') {
            // Auto-generate next P## ID
            $maxRes = $conn->query("SELECT MAX(CAST(SUBSTRING(Product_ID, 2) AS UNSIGNED)) AS max_num FROM product");
            $nextNum = (int)(($maxRes ? ($maxRes->fetch_assoc()['max_num'] ?? 0) : 0)) + 1;
            $productId = 'P' . str_pad((string)$nextNum, 2, '0', STR_PAD_LEFT);
        }

        $stmt = $conn->prepare(
            'INSERT INTO product (Product_ID, Product_Name, Product_Category, Product_Description, Product_Price, Stock_Quantity)
             VALUES (?, ?, ?, ?, ?, ?)'
        );
        $stmt->bind_param('ssssdi', $productId, $name, $category, $desc, $price, $stock);
        $stmt->execute();
        $stmt->close();

        respondJson(201, ['success' => true, 'message' => 'Product created.', 'Product_ID' => $productId]);
    }

    if ($action === 'update') {
        $productId = trim((string)($input['Product_ID'] ?? ''));
        if ($productId === '') {
            respondJson(400, ['success' => false, 'message' => 'Missing Product_ID.']);
        }

        $stmt = $conn->prepare(
            'UPDATE product
             SET Product_Name = ?, Product_Category = ?, Product_Description = ?, Product_Price = ?, Stock_Quantity = ?
             WHERE Product_ID = ?'
        );
        $stmt->bind_param('sssdis', $name, $category, $desc, $price, $stock, $productId);
        $stmt->execute();
        $stmt->close();

        respondJson(200, ['success' => true, 'message' => 'Product updated.']);
    }

    respondJson(400, ['success' => false, 'message' => 'Invalid action.']);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database error: ' . $e->getMessage()]);
}
