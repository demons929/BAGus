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

if ($user && hash_equals($user['Password_Hash'], hash('sha256', $password))) {
    session_regenerate_id(true);
    $_SESSION['user_id'] = $user['User_ID'];

    if ($user['is_admin'] !== null) {
        $_SESSION['role']       = 'admin';
        $_SESSION['admin_role'] = $user['Admin_Role'];
        header('Location: ../../admin/html/admin_dashboard.html');
    } elseif ($user['is_member'] !== null) {
        $_SESSION['role'] = 'member';
        header('Location: ../html/main.html');
    } else {
        die('Account is neither admin nor member.');
    }
    exit;
}

$stmt->bind_param('s', $email);
$stmt->execute();
$user = $stmt->get_result()->fetch_assoc();
$stmt->close();

// Pass $pepper here as the 3rd argument if registration uses one
if (!$user || !verifyMemberPassword($password, $user['Password_Hash'])) {
    echo json_encode(['success' => false, 'message' => 'Invalid email or password.']);
    echo  
    exit;
}

session_regenerate_id(true);
$_SESSION['user_id']  = $user['User_ID'];
$_SESSION['username'] = $user['Username'];
$_SESSION['email']    = $user['Email'];

echo json_encode([
    'success' => true,
    'message' => 'Login successful!',
    'user' => [
        'id'       => $user['User_ID'],
        'username' => $user['Username'],
        'email'    => $user['Email']
    ]
]);

/*Hash a newly registered member's (or user's) password using SHA-256. 
Pass a consistent app-level $pepper (or read from config/env) across registration & login.*/
function hashMemberPassword(string $password, string $pepper = ''): string
{
    return hash('sha256', $pepper . $password);
}

function verifyMemberPassword(string $password, string $storedHash, string $pepper = ''): bool
{
    $computed = hashMemberPassword($password, $pepper);
    return hash_equals(strtolower($storedHash), strtolower($computed));
}

