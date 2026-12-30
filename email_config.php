<?php

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

require_once __DIR__ . '/vendor/autoload.php';

function sendOrderConfirmationEmail(
    $recipientEmail,
    $customerName,
    $orderId,
    $paymentId,
    $orderDate,
    $paymentMethod,
    $paymentStatus,
    $deliveryLabel,
    $deliveryAddress,
    $receiptItems,
    $totalAmount
) {
    $mail = new PHPMailer(true);

    try {
        // SMTP configuration
        $mail->isSMTP();
        $mail->Host = 'smtp.gmail.com';
        $mail->SMTPAuth = true;
        $mail->Username = 'bag0101us@gmail.com';
        $mail->Password = 'hgpj oozw zuwc ipql';
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port = 587;

        $mail->setFrom('bag0101us@gmail.com', 'BAGus');
        $mail->addAddress($recipientEmail, $customerName);

        // Email content
        $mail->isHTML(true);
        $mail->Subject = "BAGus Order Confirmation - Order #$orderId";

        $mail->Body = "
            <h2>Thank you for your order, {$customerName}!</h2>
            <p>Your BAGus order has been successfully placed.</p>
            <p><strong>Order ID:</strong> {$orderId}</p>
            <p><strong>Payment ID:</strong> {$paymentId}</p>
            <p><strong>Order Date:</strong> {$orderDate}</p>
            <p><strong>Payment Method:</strong> {$paymentMethod}</p>
            <p><strong>Payment Status:</strong> {$paymentStatus}</p>
            <p><strong>Delivery Method:</strong> {$deliveryLabel}</p>
            <p><strong>Delivery Address:</strong> {$deliveryAddress}</p>
            <h3>Total: RM " . number_format((float)$totalAmount, 2) . "</h3>
            <p>Thank you for shopping with BAGus!</p>
        ";

        $mail->AltBody = "Thank you for your BAGus order. Order ID: $orderId. Total: RM " . number_format((float)$totalAmount, 2);

        $mail->send();
        return true;

    } catch (Exception $e) {
        error_log("BAGus email error: " . $mail->ErrorInfo);
        return false;
    }
}