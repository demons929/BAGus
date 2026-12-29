<?php
session_start();
header("Content-Type: application/json");
require_once '../../connect.php';

if(!isset($_SESSION['user_id']) || $_SESSION['role'] != 'admin'){
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => "Unauthorized"]);
    exit;
}

try{
    // Get total number of orders
    $totalQuery = "SELECT COUNT(*) AS total_orders FROM orders";

    $totalResult = $conn->query($totalQuery);
    $totalRow = $totalResult->fetch_assoc();

    $totalOrders = $totalRow['total_orders'];

    // Get all orders
    $orderQuery = 
    "SELECT Order_ID, Total_Amount, Order_Status, Order_Date 
    FROM orders 
    ORDER BY Order_Date DESC";

    $stmt = $conn->query($orderQuery);
    $orders = $stmt->fetch_all(MYSQLI_ASSOC);

    echo json_encode([
        "total_orders" => $totalOrders,
        "orders" => $orders
    ]);

}catch (mysqli_sql_exception $e){

    http_response_code(500);

    echo json_encode([
        "error" => "Failed to retrieve orders."
    ]);
}

?>