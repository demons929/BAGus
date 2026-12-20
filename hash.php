<?php
declare(strict_types=1);

/*Hash a newly registered member's (or user's) password using SHA-256. 
Pass a consistent app-level $pepper (or read from config/env) across registration & login.*/
function hashMemberPassword(string $password, string $pepper = ''): string
{
    return hash('sha256', $pepper . $password);
}

/* Verify a login password against a stored SHA-256 hex hash.*/
function verifyMemberPassword(string $password, string $storedHash, string $pepper = ''): bool
{
    $computed = hashMemberPassword($password, $pepper);
    return hash_equals(strtolower($storedHash), strtolower($computed));
}

