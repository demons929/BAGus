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

try {
    $sql = "SELECT u.User_ID, u.Username, u.Email, u.Phone_No,
                   m.Member_FName, m.Member_LName, m.Member_Gender, m.Member_DOB, m.Member_Address
            FROM `user` u
            JOIN member m ON m.User_ID = u.User_ID
            ORDER BY u.User_ID ASC";
    $res = $conn->query($sql);
    $members = $res ? $res->fetch_all(MYSQLI_ASSOC) : [];

    echo json_encode([
        'success' => true,
        'total'   => count($members),
        'members' => $members,
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to load members.']);
}
