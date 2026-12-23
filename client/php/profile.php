<?php
// Enforce strict parameter and return types
declare(strict_types=1);
// Return response in JSON format for frontend fetch() calls
header('Content-Type: application/json');
// Start or resume the active login session
session_start();
// Include the shared MySQLi database connection ($conn)
require_once '../../connect.php';

// Block access if no member account is currently logged in
if (!isset($_SESSION['user_id']) || ($_SESSION['role'] ?? '') !== 'member') {
    http_response_code(401);
    echo json_encode(['error' => 'Not logged in']);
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

/**
 * Safely read a column value from a fetched row.
 * Returns an empty string if the column is missing or null.
 */
function pickValue(array $row, ?string $col): string
{
    if ($col === null || !array_key_exists($col, $row) || $row[$col] === null) {
        return '';
    }
    return (string)$row[$col];
}

// Get the logged-in member's ID from the session
$userId = (string)$_SESSION['user_id'];

// Fetch account data from the `user` table using a prepared statement
// (Prepared statements prevent SQL injection attacks)
$userStmt = $conn->prepare("SELECT * FROM `user` WHERE User_ID = ? LIMIT 1");
if (!$userStmt) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error']);
    exit;
}
$userStmt->bind_param('s', $userId);
$userStmt->execute();
$userRow = $userStmt->get_result()->fetch_assoc();
$userStmt->close();

// Stop early if the user record does not exist
if (!$userRow) {
    echo json_encode(null);
    exit;
}

// Fetch member-specific data from the `member` table
$memberStmt = $conn->prepare("SELECT * FROM `member` WHERE User_ID = ? LIMIT 1");
if (!$memberStmt) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error']);
    exit;
}
$memberStmt->bind_param('s', $userId);
$memberStmt->execute();
$memberRow = $memberStmt->get_result()->fetch_assoc() ?: [];
$memberStmt->close();

// Read existing column names from both tables at runtime
$userCols   = getTableColumns($conn, 'user');
$memberCols = getTableColumns($conn, 'member');

// Possible column names for optional profile fields (checked in `member` first, then `user`)
$genderCandidates  = ['Member_Gender', 'Gender', 'Sex'];
$dobCandidates     = ['Member_DOB', 'DOB', 'Date_Of_Birth', 'Birth_Date', 'Birthday', 'Member_Birth_Date', 'Member_Date_Of_Birth'];
$addressCandidates = ['Member_Address', 'Address', 'Home_Address', 'Shipping_Address', 'Delivery_Address', 'Residential_Address'];

// Locate the actual column name used in the database for each optional field
$genderCol  = findColumn($memberCols, $genderCandidates)  ?? findColumn($userCols, $genderCandidates);
$dobCol     = findColumn($memberCols, $dobCandidates)     ?? findColumn($userCols, $dobCandidates);
$addressCol = findColumn($memberCols, $addressCandidates) ?? findColumn($userCols, $addressCandidates);

// Select which fetched row (`member` or `user`) holds each optional field
$genderSource  = ($genderCol  !== null && array_key_exists($genderCol, $memberRow))  ? $memberRow : $userRow;
$dobSource     = ($dobCol     !== null && array_key_exists($dobCol, $memberRow))     ? $memberRow : $userRow;
$addressSource = ($addressCol !== null && array_key_exists($addressCol, $memberRow)) ? $memberRow : $userRow;

// Trim date of birth to YYYY-MM-DD so HTML <input type="date"> can display it
$rawDob = pickValue($dobSource, $dobCol);
$dob    = $rawDob !== '' ? substr($rawDob, 0, 10) : '';

// Return a consistent JSON object for profile.html and the account drawer
echo json_encode([
    'User_ID'      => $userRow['User_ID'] ?? $userId,
    'Username'     => $userRow['Username'] ?? '',
    'Email'        => $userRow['Email'] ?? '',
    'Phone_No'     => $userRow['Phone_No'] ?? '',
    'Member_FName' => $memberRow['Member_FName'] ?? '',
    'Member_LName' => $memberRow['Member_LName'] ?? '',
    'Gender'       => pickValue($genderSource, $genderCol),
    'DOB'          => $dob,
    'Address'      => pickValue($addressSource, $addressCol),
]);
