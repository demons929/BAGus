<?php
session_start();
require_once '../../connect.php';

function redirectWithError(string $message): void {
    header('Location: ../../member_registration.html?error=' . urlencode($message));
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Location: ../../member_registration.html');
    exit;
}

// 1. Collect & sanitize form inputs
$username        = trim($_POST['username'] ?? '');
$email           = trim($_POST['email'] ?? '');
$phone           = trim($_POST['phone'] ?? '');
$fname           = trim($_POST['fname'] ?? '');
$lname           = trim($_POST['lname'] ?? '');
$dob             = trim($_POST['dob'] ?? '');
$gender          = trim($_POST['gender'] ?? '');
$address         = trim($_POST['address'] ?? '');
$password        = $_POST['password'] ?? '';
$confirmPassword = $_POST['confirm_password'] ?? '';

$phoneValue = ($phone !== '') ? $phone : null;

// 2. Server-side validation
if (
    $username === '' || $email === '' || $fname === '' || $lname === '' ||
    $dob === '' || $gender === '' || $address === '' || $password === ''
) {
    redirectWithError('Please fill in all required fields.');
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    redirectWithError('Please enter a valid email address.');
}

if ($password !== $confirmPassword) {
    redirectWithError('Passwords do not match.');
}

if (!preg_match('/^(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9\s])\S{6,8}$/', $password)) {
    redirectWithError('Password must be 6-8 characters with at least 1 uppercase letter, 1 number, 1 special character, and no spaces.');
}

if (!in_array($gender, ['Male', 'Female', 'Prefer not to say'], true)) {
    redirectWithError('Please select a valid gender.');
}

// 3. Check if Email or Username already exists
$checkStmt = $conn->prepare("SELECT User_ID FROM `user` WHERE Email = ? OR Username = ? LIMIT 1");
$checkStmt->bind_param('ss', $email, $username);
$checkStmt->execute();
if ($checkStmt->get_result()->num_rows > 0) {
    $checkStmt->close();
    redirectWithError('An account with this email or username already exists.');
}
$checkStmt->close();

// 4. Generate next User_ID (e.g., U051)
$idResult = $conn->query("SELECT User_ID FROM `user` ORDER BY CAST(SUBSTRING(User_ID, 2) AS UNSIGNED) DESC LIMIT 1");
$nextNumber = 1;
if ($idResult && $row = $idResult->fetch_assoc()) {
    $nextNumber = ((int) substr($row['User_ID'], 1)) + 1;
}
$newUserId = 'U' . str_pad((string) $nextNumber, 3, '0', STR_PAD_LEFT);

// 5. Hash password (matches 64-char SHA-256 format in bagus_database.sql) & set today's date
$passwordHash = hash('sha256', $password);
$createdDate  = date('Y-m-d');

// 6. Insert into `user` and `member` atomically using a transaction
$conn->begin_transaction();

try {
    $userStmt = $conn->prepare(
        "INSERT INTO `user` (User_ID, Username, Email, Password_Hash, Phone_No, Created_Date)
         VALUES (?, ?, ?, ?, ?, ?)"
    );
    $userStmt->bind_param('ssssss', $newUserId, $username, $email, $passwordHash, $phoneValue, $createdDate);
    $userStmt->execute();
    $userStmt->close();

    $memberStmt = $conn->prepare(
        "INSERT INTO `member` (User_ID, Member_FName, Member_LName, Member_DOB, Member_Gender, Member_Address)
         VALUES (?, ?, ?, ?, ?, ?)"
    );
    $memberStmt->bind_param('ssssss', $newUserId, $fname, $lname, $dob, $gender, $address);
    $memberStmt->execute();
    $memberStmt->close();

    $conn->commit();

    // 7. Auto-login the new member and redirect directly to client/html/main.html
    $_SESSION['user_id']  = $newUserId;
    $_SESSION['username'] = $username;
    $_SESSION['role']     = 'member';

    header('Location: ../html/main.html');
    exit;

} catch (Exception $e) {
    $conn->rollback();
    redirectWithError('Registration failed. Please try again later.');
}
?>