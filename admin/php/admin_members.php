<?php

header('Content-Type: application/json');

require_once '../../connect.php';

try {

    // Retrieve all members
    $sql = "SELECT
                u.User_ID,
                u.Username,
                u.Email
            FROM user u
            INNER JOIN member m
                ON u.User_ID = m.User_ID
            ORDER BY u.User_ID ASC";

    $result = $conn->query($sql);

    if (!$result) {
        throw new Exception($conn->error);
    }

    // Store member records
    $members = [];

    while ($row = $result->fetch_assoc()) {
        $members[] = $row;
    }

    // Return JSON response
    echo json_encode([
        "success" => true,
        "total_members" => count($members),
        "members" => $members
    ]);

} catch (Exception $e) {

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to retrieve members."
    ]);

}

$conn->close();

?>