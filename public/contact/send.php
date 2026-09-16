<?php
declare(strict_types=1);

const FCI_TO = 'france.cleantech.industries@gmail.com';
const FCI_CC = 'ft@ft4c.fr, anael.baulard@gmail.com';

function respond(int $status, bool $ok, string $message, string $locale): never
{
    http_response_code($status);
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store');

    $accept = strtolower((string) ($_SERVER['HTTP_ACCEPT'] ?? ''));
    if (str_contains($accept, 'application/json')) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'message' => $message], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    $target = $locale === 'en' ? '/en/contact/' : '/contact/';
    header('Location: ' . $target . ($ok ? '?sent=1' : '?error=1'), true, 303);
    exit;
}

function clean_line(string $value, int $maxLength): string
{
    $value = trim(preg_replace('/[\r\n]+/', ' ', $value) ?? '');
    return mb_substr($value, 0, $maxLength);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    respond(405, false, 'Method not allowed.', 'fr');
}

$origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
$originHost = $origin !== '' ? strtolower((string) parse_url($origin, PHP_URL_HOST)) : '';
$allowedHosts = ['france-cleantech-industries.com', 'www.france-cleantech-industries.com'];
$fetchSite = strtolower((string) ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? ''));
if (($originHost !== '' && !in_array($originHost, $allowedHosts, true)) || $fetchSite === 'cross-site') {
    respond(403, false, 'Forbidden.', 'fr');
}

$locale = ($_POST['locale'] ?? '') === 'en' ? 'en' : 'fr';
$failure = $locale === 'en'
    ? 'Your message could not be sent.'
    : 'Votre message n’a pas pu être envoyé.';

if (trim((string) ($_POST['company'] ?? '')) !== '') {
    respond(200, true, $locale === 'en' ? 'Message sent.' : 'Message envoyé.', $locale);
}

$name = clean_line((string) ($_POST['name'] ?? ''), 120);
$email = clean_line((string) ($_POST['mail'] ?? ''), 254);
$phone = clean_line((string) ($_POST['phone'] ?? ''), 60);
$message = trim((string) ($_POST['message'] ?? ''));
$captcha = trim((string) ($_POST['captcha'] ?? ''));

if (
    $name === ''
    || !filter_var($email, FILTER_VALIDATE_EMAIL)
    || $phone === ''
    || $message === ''
    || mb_strlen($message) > 5000
    || $captcha !== '10'
) {
    respond(422, false, $failure, $locale);
}

$subject = 'Contact FCI - ' . $name;
$body = "Nouvelle demande depuis france-cleantech-industries.com\n\n"
    . "Nom : {$name}\n"
    . "Adresse e-mail : {$email}\n"
    . "Téléphone : {$phone}\n\n"
    . "Message :\n{$message}\n";

$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'From: France Cleantech Industries <no-reply@france-cleantech-industries.com>',
    'Reply-To: ' . $email,
    'Cc: ' . FCI_CC,
    'X-Mailer: PHP/' . PHP_VERSION,
];

$sent = mail(FCI_TO, $subject, $body, implode("\r\n", $headers));
if (!$sent) {
    respond(500, false, $failure, $locale);
}

respond(
    200,
    true,
    $locale === 'en' ? 'Your message has been sent.' : 'Votre message a bien été envoyé.',
    $locale,
);
