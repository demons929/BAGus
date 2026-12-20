<?php
declare(strict_types=1);
session_start();
header('Content-Type: application/json');
require_once '../../connect.php';
require_once '../../hash.php';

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
    'SELECT User_ID, Username, Email, Password_Hash
     FROM user
     WHERE Email = ?
     LIMIT 1'
);

if (!$stmt) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server error.']);
    exit;
}

$stmt->bind_param('s', $email);
$stmt->execute();
$user = $stmt->get_result()->fetch_assoc();
$stmt->close();

// Pass your $pepper here as the 3rd argument if registration uses one
if (!$user || !verifyMemberPassword($password, $user['Password_Hash'])) {
    echo json_encode(['success' => false, 'message' => 'Invalid email or password.']);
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