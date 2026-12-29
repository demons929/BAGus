<?php
declare(strict_types=1);
session_start();
header('Content-Type: application/json');
require_once __DIR__ . '/../../connect.php';

if (!isset($_SESSION['user_id']) || ($_SESSION['role'] ?? '') !== 'admin') {
    http_response_code(403);
    echo json_encode(['error' => 'Unauthorized']);
    exit;
}

$period = strtolower(trim((string)($_GET['period'] ?? 'daily')));
if (!in_array($period, ['daily', 'weekly', 'monthly'], true)) {
    $period = 'daily';
}

try {
    // KPI totals
    $ordersRow = $conn->query('SELECT COUNT(*) AS cnt, COALESCE(SUM(Total_Amount), 0) AS sales FROM orders')->fetch_assoc();
    $membersRow = $conn->query('SELECT COUNT(*) AS cnt FROM member')->fetch_assoc();

    // Recent orders
    $recentRes = $conn->query(
        'SELECT Order_ID, User_ID, Order_Date, Total_Amount, Order_Status
         FROM orders
         ORDER BY Order_Date DESC, Order_ID DESC
         LIMIT 10'
    );
    $recentOrders = $recentRes ? $recentRes->fetch_all(MYSQLI_ASSOC) : [];

    // Chart & summary series by period
    if ($period === 'monthly') {
        $sql = "SELECT DATE_FORMAT(Order_Date, '%Y-%m') AS label,
                       COUNT(*) AS order_count,
                       COALESCE(SUM(Total_Amount), 0) AS total_sales
                FROM orders
                GROUP BY label
                ORDER BY label ASC
                LIMIT 12";
    } elseif ($period === 'weekly') {
        $sql = "SELECT CONCAT(YEAR(Order_Date), '-W', LPAD(WEEK(Order_Date, 1), 2, '0')) AS label,
                       COUNT(*) AS order_count,
                       COALESCE(SUM(Total_Amount), 0) AS total_sales
                FROM orders
                GROUP BY label
                ORDER BY label ASC
                LIMIT 12";
    } else {
        $sql = "SELECT DATE_FORMAT(Order_Date, '%Y-%m-%d') AS label,
                       COUNT(*) AS order_count,
                       COALESCE(SUM(Total_Amount), 0) AS total_sales
                FROM orders
                GROUP BY label
                ORDER BY label ASC
                LIMIT 14";
    }

    $seriesRes = $conn->query($sql);
    $series = [];
    if ($seriesRes) {
        while ($row = $seriesRes->fetch_assoc()) {
            $series[] = [
                'label'       => (string)$row['label'],
                'order_count' => (int)$row['order_count'],
                'total_sales' => (float)$row['total_sales'],
            ];
        }
    }

    echo json_encode([
        'success'         => true,
        'period'          => $period,
        'total_orders'    => (int)($ordersRow['cnt'] ?? 0),
        'total_sales'     => (float)($ordersRow['sales'] ?? 0),
        'registered_users'=> (int)($membersRow['cnt'] ?? 0),
        'recent_orders'   => $recentOrders,
        'series'          => $series,
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to load dashboard statistics.']);
}
