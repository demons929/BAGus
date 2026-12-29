<?php
session_start();
require_once '../../connect.php';

header('Content-Type: application/json');

if(!isset($_SESSION['user_id']) || $_SESSION['role'] != 'admin'){
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => "Unauthorized"]);
    exit;
}

$userID = $_SESSION['user_id'];

$stmt = $conn->prepare(
    "SELECT u.User_ID, u.Username 
    FROM `user` u
    INNER JOIN `admin` a ON u.User_ID = a.User_ID
    WHERE u.User_ID = ?"
);

$stmt->bind_param('s', $userID);
$stmt->execute();

$result =  $stmt->get_result();
$admin = $result->fetch_assoc();

echo json_encode([
    'success' => true,
    'admin' => $admin
]);

$stmt->close();
?>