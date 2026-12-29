<?php
    session_start();
    header("Content-Type: application/json");

    require_once '../../connect.php';

    // Check for authorization
    if(!isset($_SESSION['user_id']) || $_SESSION['role'] != 'admin'){
        http_response_code(401);
        echo json_encode(['success' => false, 'message' => "Unauthorized"]);
        exit;
    }
    // 1. Total Orders
    $totalOrdersQuery = "
        SELECT COUNT(*) AS total_orders
        FROM orders
    ";

    $totalOrdersResult = mysqli_query($conn, $totalOrdersQuery);
    $totalOrders = mysqli_fetch_assoc($totalOrdersResult)['total_orders'];


    // 2. Total Sales (Paid Payments)
    $totalSalesQuery = "
        SELECT COALESCE(SUM(Amount), 0) AS total_sales
        FROM payment
        WHERE Payment_Status = 'Paid'
    ";

    $totalSalesResult = mysqli_query($conn, $totalSalesQuery);
    $totalSales = mysqli_fetch_assoc($totalSalesResult)['total_sales'];


    // 3. Registered Users
    $registeredUsersQuery = "
        SELECT COUNT(*) AS registered_users
        FROM member
    ";

    $registeredUsersResult = mysqli_query($conn, $registeredUsersQuery);
    $registeredUsers = mysqli_fetch_assoc($registeredUsersResult)['registered_users'];


    // 4. Recent Orders
    $ordersQuery = "
        SELECT
            Order_ID,
            Total_Amount,
            Order_Status,
            Order_Date
        FROM orders
        ORDER BY Order_Date DESC
        LIMIT 8
    ";

    $ordersResult = mysqli_query($conn, $ordersQuery);

    $orders = [];

    while ($row = mysqli_fetch_assoc($ordersResult)) {
        $orders[] = $row;
    }


    // Return everything as JSON
    echo json_encode([
        "total_orders" => $totalOrders,
        "total_sales" => $totalSales,
        "registered_users" => $registeredUsers,
        "orders" => $orders
    ]);
?>