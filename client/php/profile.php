<?php
header('Content-Type: application/json');
require_once '../../connect.php';

// Optional ?user_id=U006; defaults to the first member row for testing
session_start();
if (!isset($_SESSION['user_id']) || $_SESSION['role'] !== 'member') {
    http_response_code(401);
    echo json_encode(['error' => 'Not logged in']);
    exit;
}

$userId = $_SESSION['user_id'];

if ($userId !== '') {
    $stmt = $conn->prepare(
        "SELECT u.User_ID, u.Username, u.Email, u.Phone_No,
                m.Member_FName, m.Member_LName
         FROM `user` u
         INNER JOIN member m ON u.User_ID = m.User_ID
         WHERE u.User_ID = ?
         LIMIT 1"
    );
    $stmt->bind_param('s', $userId);
    $stmt->execute();
    $profile = $stmt->get_result()->fetch_assoc();
} else {
    $res = $conn->query(
        "SELECT u.User_ID, u.Username, u.Email, u.Phone_No,
                m.Member_FName, m.Member_LName
         FROM `user` u
         INNER JOIN member m ON u.User_ID = m.User_ID
         ORDER BY u.User_ID ASC
         LIMIT 1"
    );
    $profile = $res->fetch_assoc();
}

echo json_encode($profile ?: null);
