# Create the first administrator in the running local Compose database.
$ErrorActionPreference = 'Stop'

$email = (Read-Host 'Administrator email').Trim()
if ($email.Length -gt 100 -or $email -notmatch '^[^\s@]+@[^\s@]+\.[^\s@]+$') {
    throw 'Enter a valid email address with at most 100 characters.'
}

$password = Read-Host 'Choose an administrator password' -AsSecureString
$passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($password)
try {
    $passwordBytes = [Text.Encoding]::UTF8.GetBytes(
        [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    )
    if ($password.Length -lt 8 -or $passwordBytes.Length -gt 72) {
        throw 'Use at least 8 characters and at most 72 UTF-8 bytes.'
    }
    $encodedPassword = [Convert]::ToBase64String($passwordBytes)
} finally {
    if ($passwordBytes) { [Array]::Clear($passwordBytes, 0, $passwordBytes.Length) }
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
    $password.Dispose()
}
$encodedEmail = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($email))

# COPY carries the credentials separately from SQL. The temporary table only lives in this session.
$sql = @"
BEGIN;
LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TEMP TABLE admin_input (email_b64 text, password_b64 text) ON COMMIT DROP;
COPY admin_input FROM STDIN WITH (FORMAT csv);
$encodedEmail,$encodedPassword
\.
DO `$bootstrap`$
BEGIN
    IF EXISTS (SELECT 1 FROM users WHERE role = 'ROLE_ADMIN') THEN
        RAISE EXCEPTION 'An administrator already exists.';
    END IF;
    IF EXISTS (
        SELECT 1 FROM users u, admin_input i
        WHERE lower(u.email) = lower(convert_from(decode(i.email_b64, 'base64'), 'UTF8'))
    ) THEN
        RAISE EXCEPTION 'This email already belongs to an account.';
    END IF;
END
`$bootstrap`$;
INSERT INTO users (name, email, password, role, is_activated, is_suspended, created_at, updated_at)
SELECT 'Administrator', convert_from(decode(email_b64, 'base64'), 'UTF8'),
       crypt(convert_from(decode(password_b64, 'base64'), 'UTF8'), gen_salt('bf', 12)),
       'ROLE_ADMIN', true, false, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM admin_input;
COMMIT;
"@

Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    $sql | docker compose exec -T db sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
    if ($LASTEXITCODE -ne 0) { throw 'Administrator creation failed. See the database message above.' }
    Write-Host "Administrator created. Sign in as $email at http://localhost:4200/auth/login."
} finally {
    $sql = $null
    $encodedPassword = $null
    Pop-Location
}
