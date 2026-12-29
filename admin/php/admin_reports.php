<?php

header('Content-Type: application/json');
require_once '../../connect.php';

try {

    // Get report filters from JavaScript
    $startDate = $_GET['start_date'] ?? date('Y-m-01');
    $endDate = $_GET['end_date'] ?? date('Y-m-d');

    $groupBy = $_GET['group_by'] ?? 'daily';
    $paymentMethod = $_GET['payment_method'] ?? 'all';
    $orderStatus = $_GET['order_status'] ?? 'all';

    // Validate dates
    $start = DateTime::createFromFormat('Y-m-d', $startDate);
    $end = DateTime::createFromFormat('Y-m-d', $endDate);

    if (
        !$start || $start->format('Y-m-d') !== $startDate ||
        !$end || $end->format('Y-m-d') !== $endDate ||
        $startDate > $endDate
    ) {
        throw new Exception("Invalid report dates.");
    }

    // Validate grouping option
    if (!in_array($groupBy, ['daily', 'weekly', 'monthly', 'yearly'])) {
        throw new Exception("Invalid grouping option.");
    }

    // Payment method filter
    $methodCondition = "";

    if ($paymentMethod === 'card') {
        $methodCondition = " AND p.Payment_Method IN ('Debit Card', 'Credit Card')";
    }
    elseif ($paymentMethod === 'fpx') {
        $methodCondition = " AND p.Payment_Method = 'FPX'";
    }
    elseif ($paymentMethod === 'ewallet') {
        $methodCondition = " AND p.Payment_Method IN ('GrabPay', 'Boost', 'Touch n Go')";
    }

    // Order status filter
    $statusCondition = "";

    $statusMap = [
        'processing' => 'Processing',
        'shipped' => 'Shipped',
        'delivered' => 'Completed',
        'cancelled' => 'Cancelled'
    ];

    if ($orderStatus !== 'all') {

        if (!isset($statusMap[$orderStatus])) {
            throw new Exception("Invalid order status.");
        }

        $status = $conn->real_escape_string($statusMap[$orderStatus]);

        $statusCondition = " AND o.Order_Status = '$status'";
    }

    // Common filters
    $baseCondition = "
        WHERE p.Payment_Date BETWEEN ? AND ?
        $methodCondition
        $statusCondition
    ";

    // Paid payments only
    $paidCondition = $baseCondition . "
        AND p.Payment_Status = 'Paid'
    ";

    // Helper function to execute queries
    function executeReportQuery($conn, $sql, $startDate, $endDate) {

        $stmt = $conn->prepare($sql);

        if (!$stmt) {
            throw new Exception($conn->error);
        }

        $stmt->bind_param("ss", $startDate, $endDate);
        $stmt->execute();

        return $stmt->get_result();
    }


    // 1. Total Orders
    $sql = "
        SELECT COUNT(DISTINCT o.Order_ID) AS total_orders
        FROM orders o
        INNER JOIN payment p ON o.Order_ID = p.Order_ID
        $paidCondition
    ";

    $result = executeReportQuery($conn, $sql, $startDate, $endDate);
    $totalOrders = $result->fetch_assoc()['total_orders'];


    // 2. Total Sales
    $sql = "
        SELECT COALESCE(SUM(p.Amount), 0) AS total_sales
        FROM orders o
        INNER JOIN payment p ON o.Order_ID = p.Order_ID
        $paidCondition
    ";

    $result = executeReportQuery($conn, $sql, $startDate, $endDate);
    $totalSales = $result->fetch_assoc()['total_sales'];


    // 3. Total Items Sold
    $sql = "
        SELECT COALESCE(SUM(oi.Quantity), 0) AS total_items
        FROM orders o
        INNER JOIN payment p ON o.Order_ID = p.Order_ID
        INNER JOIN order_item oi ON o.Order_ID = oi.Order_ID
        $paidCondition
    ";

    $result = executeReportQuery($conn, $sql, $startDate, $endDate);
    $totalItems = $result->fetch_assoc()['total_items'];


    // 4. Sales Trend
    switch ($groupBy) {

        case 'daily':
            $groupExpression = "DATE(p.Payment_Date)";
            $labelExpression = "DATE_FORMAT(p.Payment_Date, '%d %b %Y')";
            break;

        case 'weekly':
            $groupExpression = "YEARWEEK(p.Payment_Date, 1)";
            $labelExpression = "CONCAT('Week ', WEEK(p.Payment_Date, 1))";
            break;

        case 'monthly':
            $groupExpression = "DATE_FORMAT(p.Payment_Date, '%Y-%m')";
            $labelExpression = "DATE_FORMAT(p.Payment_Date, '%b %Y')";
            break;

        case 'yearly':
            $groupExpression = "YEAR(p.Payment_Date)";
            $labelExpression = "YEAR(p.Payment_Date)";
            break;
    }

    $sql = "
        SELECT
            $labelExpression AS period,
            SUM(p.Amount) AS sales
        FROM orders o
        INNER JOIN payment p ON o.Order_ID = p.Order_ID
        $paidCondition
        GROUP BY $groupExpression
        ORDER BY MIN(p.Payment_Date) ASC
    ";

    $result = executeReportQuery($conn, $sql, $startDate, $endDate);

    $salesTrend = [];

    while ($row = $result->fetch_assoc()) {
        $salesTrend[] = $row;
    }


    // 5. Top Selling Products
    $sql = "
        SELECT
            pr.Product_ID,
            pr.Product_Name,
            SUM(oi.Quantity) AS units_sold,
            SUM(oi.Quantity * oi.Unit_Price) AS revenue
        FROM orders o
        INNER JOIN payment p ON o.Order_ID = p.Order_ID
        INNER JOIN order_item oi ON o.Order_ID = oi.Order_ID
        INNER JOIN product pr ON oi.Product_ID = pr.Product_ID
        $paidCondition
        GROUP BY pr.Product_ID, pr.Product_Name
        ORDER BY units_sold DESC
        LIMIT 2
    ";

    $result = executeReportQuery($conn, $sql, $startDate, $endDate);

    $topProducts = [];

    while ($row = $result->fetch_assoc()) {
        $topProducts[] = $row;
    }


    // 6. Transactions
    $sql = "
        SELECT
            p.Payment_ID,
            o.Order_ID,
            o.User_ID,
            p.Payment_Date,
            p.Payment_Method,
            p.Amount,
            p.Payment_Status
        FROM payment p
        INNER JOIN orders o ON p.Order_ID = o.Order_ID
        $baseCondition
        ORDER BY p.Payment_Date DESC
    ";

    $result = executeReportQuery($conn, $sql, $startDate, $endDate);

    $transactions = [];

    while ($row = $result->fetch_assoc()) {
        $transactions[] = $row;
    }


    // Return report data
    echo json_encode([
        "success" => true,
        "total_orders" => (int)$totalOrders,
        "total_sales" => (float)$totalSales,
        "total_items_sold" => (int)$totalItems,
        "sales_trend" => $salesTrend,
        "top_products" => $topProducts,
        "transactions" => $transactions
    ]);

}
catch (Exception $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => $e->getMessage()
    ]);

}

$conn->close();

?>