<?php
// Enforce strict parameter and return types
declare(strict_types=1);
// Return response in JSON format for frontend fetch() calls
header('Content-Type: application/json');
// Start or resume the active login session
session_start();
// Include the shared MySQLi database connection ($conn)
require_once '../../connect.php';

// Allow only HTTP POST requests for updating data
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
    exit;
}

// Block access if no member account is currently logged in
if (!isset($_SESSION['user_id']) || ($_SESSION['role'] ?? '') !== 'member') {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Not logged in.']);
    exit;
}

/**
 * Retrieve all column names from a database table.
 * Keys are stored in lowercase for case-insensitive matching,
 * while values keep the exact column spelling used in MySQL.
 */
function getTableColumns(mysqli $conn, string $table): array
{
    $cols = [];
    $res = $conn->query("SHOW COLUMNS FROM `{$table}`");
    if ($res) {
        while ($row = $res->fetch_assoc()) {
            $cols[strtolower($row['Field'])] = $row['Field'];
        }
    }
    return $cols;
}

/**
 * Search a table's column list against a list of possible column names.
 * Returns the exact matching column name, or null if none exist.
 */
function findColumn(array $cols, array $candidates): ?string
{
    foreach ($candidates as $candidate) {
        $key = strtolower($candidate);
        if (isset($cols[$key])) {
            return $cols[$key];
        }
    }
    return null;
}

// Read incoming JSON request body; fall back to standard form $_POST if needed
$raw = file_get_contents('php://input');
$data = json_decode($raw ?: '', true);
if (!is_array($data)) {
    $data = $_POST;
}

// Extract and trim all submitted profile fields
$userId    = (string)$_SESSION['user_id'];
$firstName = trim((string)($data['first_name'] ?? ''));
$lastName  = trim((string)($data['last_name'] ?? ''));
$username  = trim((string)($data['username'] ?? ''));
$email     = trim((string)($data['email'] ?? ''));
$phone     = trim((string)($data['phone'] ?? ''));
$gender    = trim((string)($data['gender'] ?? ''));
$dob       = trim((string)($data['dob'] ?? ''));
$address   = trim((string)($data['address'] ?? ''));
// Store NULL in MySQL when date of birth is left empty
$dobVal    = $dob === '' ? null : $dob;

// Validate required fields (username and email)
if ($username === '' || $email === '') {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Username and email are required.']);
    exit;
}

// Validate email syntax
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid email address format.']);
    exit;
}

// Validate gender against allowed options (prevents empty/placeholder values)
$allowedGenders = ['Female', 'Male', 'Prefer not to say'];
if ($gender === '' || !in_array($gender, $allowedGenders, true)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Please select a valid gender.']);
    exit;
}

// Validate date of birth format (YYYY-MM-DD) and block future dates
if ($dobVal !== null) {
    $dobDate = DateTime::createFromFormat('Y-m-d', $dobVal);
    $today = new DateTime('today');
    if (!$dobDate || $dobDate->format('Y-m-d') !== $dobVal) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid date of birth format.']);
        exit;
    }
    if ($dobDate > $today) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Date of birth cannot be in the future.']);
        exit;
    }
}

// Validate phone number format: XXX-XXXXXXX (allows 7 or 8 trailing digits for 011 numbers)
if ($phone !== '') {
    if (!preg_match('/^\d{3}-\d{7,8}$/', $phone)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Phone number must follow XXX-XXXXXXX format (e.g. 012-3456789).']);
        exit;
    }
}

// Check if another account already uses the same username or email
$checkStmt = $conn->prepare(
    "SELECT User_ID FROM `user` WHERE (Username = ? OR Email = ?) AND User_ID <> ? LIMIT 1"
);
if (!$checkStmt) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Database error.']);
    exit;
}
$checkStmt->bind_param('sss', $username, $email, $userId);
$checkStmt->execute();
$duplicate = $checkStmt->get_result()->fetch_assoc();
$checkStmt->close();

// Return HTTP 409 Conflict if a duplicate is found
if ($duplicate) {
    http_response_code(409);
    echo json_encode(['success' => false, 'message' => 'Username or email is already in use.']);
    exit;
}

// Read existing column names from both tables at runtime
$userCols   = getTableColumns($conn, 'user');
$memberCols = getTableColumns($conn, 'member');

// Base columns updated in the `user` table (SQL placeholders, bind types, values)
$userSets   = ['`Username` = ?', '`Email` = ?', '`Phone_No` = ?'];
$userTypes  = 'sss';
$userParams = [$username, $email, $phone];

// Base columns updated in the `member` table (SQL placeholders, bind types, values)
$memberSets   = ['`Member_FName` = ?', '`Member_LName` = ?'];
$memberTypes  = 'ss';
$memberParams = [$firstName, $lastName];

// Optional profile fields and their candidate column names
$optionalFields = [
    [
        'candidates' => ['Member_Gender', 'Gender', 'Sex'],
        'value'      => $gender,
        'type'       => 's',
    ],
    [
        'candidates' => ['Member_DOB', 'DOB', 'Date_Of_Birth', 'Birth_Date', 'Birthday', 'Member_Birth_Date', 'Member_Date_Of_Birth'],
        'value'      => $dobVal,
        'type'       => 's',
    ],
    [
        'candidates' => ['Member_Address', 'Address', 'Home_Address', 'Shipping_Address', 'Delivery_Address', 'Residential_Address'],
        'value'      => $address,
        'type'       => 's',
    ],
];

// Dynamically add each optional column to whichever table (`member` or `user`) defines it
foreach ($optionalFields as $field) {
    $memberCol = findColumn($memberCols, $field['candidates']);
    if ($memberCol !== null) {
        $memberSets[]   = "`{$memberCol}` = ?";
        $memberTypes   .= $field['type'];
        $memberParams[] = $field['value'];
        continue;
    }

    $userCol = findColumn($userCols, $field['candidates']);
    if ($userCol !== null) {
        $userSets[]   = "`{$userCol}` = ?";
        $userTypes   .= $field['type'];
        $userParams[] = $field['value'];
    }
}

// Start a database transaction so both table updates succeed or fail together
$conn->begin_transaction();

try {
    // Update the `user` table using a prepared statement
    $userSql = "UPDATE `user` SET " . implode(', ', $userSets) . " WHERE `User_ID` = ?";
    $userStmt = $conn->prepare($userSql);
    if (!$userStmt) {
        throw new Exception('Failed to prepare user update.');
    }
    $userTypes   .= 's';
    $userParams[] = $userId;
    $userStmt->bind_param($userTypes, ...$userParams);
    $userStmt->execute();
    $userStmt->close();

    // Update the `member` table using a prepared statement
    $memberSql = "UPDATE `member` SET " . implode(', ', $memberSets) . " WHERE `User_ID` = ?";
    $memberStmt = $conn->prepare($memberSql);
    if (!$memberStmt) {
        throw new Exception('Failed to prepare member update.');
    }
    $memberTypes   .= 's';
    $memberParams[] = $userId;
    $memberStmt->bind_param($memberTypes, ...$memberParams);
    $memberStmt->execute();
    $memberStmt->close();

    // Save both updates permanently
    $conn->commit();

    // Keep session values aligned with the updated account details
    $_SESSION['username'] = $username;
    $_SESSION['email']    = $email;

    // Return success flag and the refreshed profile data to the frontend
    echo json_encode([
        'success' => true,
        'message' => 'Profile updated.',
        'user' => [
            'User_ID'      => $userId,
            'Username'     => $username,
            'Email'        => $email,
            'Phone_No'     => $phone,
            'Member_FName' => $firstName,
            'Member_LName' => $lastName,
            'Gender'       => $gender,
            'DOB'          => $dobVal ?? '',
            'Address'      => $address,
        ],
    ]);
} catch (Throwable $e) {
    // Undo all partial changes if either update fails
    $conn->rollback();
    // Log the technical error on the server instead of exposing it to clients
    error_log('Profile update failed: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'message' => 'Failed to save profile changes.',
    ]);
}
