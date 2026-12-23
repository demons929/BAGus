<?php
declare(strict_types=1);
session_start();
require_once '../../connect.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
    exit;
}

$email = trim($_POST['email'] ?? '');
$password = $_POST['psw'] ?? '';

if ($email === '' || $password === '') {
    echo json_encode(['success' => false, 'message' => 'Please enter email and password.']);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(['success' => false, 'message' => 'Please enter a valid email address.']);
    exit;
}

$stmt = $conn->prepare(
    "SELECT u.User_ID, u.Username, u.Email, u.Password_Hash,
            a.User_ID AS is_admin, a.Admin_Role,
            m.User_ID AS is_member
     FROM `user` u
     LEFT JOIN `admin`  a ON u.User_ID = a.User_ID
     LEFT JOIN `member` m ON u.User_ID = m.User_ID
     WHERE u.Email = ?
     LIMIT 1"
);

if (!$stmt) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server error.']);
    exit;
}

$stmt->bind_param('s', $email);
$stmt->execute();
$user = $stmt->get_result()->fetch_assoc();

if ($user && hash_equals(strtolower($user['Password_Hash']), hash('sha256', $password))) {
    session_regenerate_id(true);
    $_SESSION['user_id']  = $user['User_ID'];
    $_SESSION['username'] = $user['Username'];
    $_SESSION['email']    = $user['Email'];

    if ($user['is_admin'] !== null) {
        $_SESSION['role']       = 'admin';
        $_SESSION['admin_role'] = $user['Admin_Role'];
        header('Location: ../../admin/html/admin_dashboard.html');
    } elseif ($user['is_member'] !== null) {
        $_SESSION['role'] = 'member';
        header('Location: ../html/main.html');
    } else {
        header('Location: ../../index.html?error=invalid_role');
    }
    exit;
}

$stmt->close();
header('Location: ../../index.html?error=invalid_credentials');
exit;