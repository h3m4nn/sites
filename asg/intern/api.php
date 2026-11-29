<?php
// A.S.G. Intern – Speichern auf dem eigenen Webspace (wird erst mit speicher: 'server' in konfig.js benutzt).
// Schreibt events.json und jahresplan.ics in den Ordner darüber. Den Ordner intern/ per Passwort schützen
// (.htaccess + .htpasswd, siehe LIESMICH.md) – dieses Skript prüft selbst kein Passwort.
declare(strict_types=1);
header('Content-Type: text/plain; charset=utf-8');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['HTTP_X_ASG'] ?? '') !== '1') { http_response_code(405); exit('nur POST'); }
$herkunft = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($herkunft !== '' && parse_url($herkunft, PHP_URL_HOST) !== ($_SERVER['HTTP_HOST'] ?? '')) { http_response_code(403); exit('fremde Herkunft'); }
if (empty($_SERVER['PHP_AUTH_USER']) && empty($_SERVER['REMOTE_USER'])) { http_response_code(401); exit('intern/ ist nicht geschützt'); }

$roh = file_get_contents('php://input', false, null, 0, 2_000_000);
$daten = json_decode((string)$roh, true);
if (!is_array($daten) || !is_string($daten['json'] ?? null) || !is_string($daten['ics'] ?? null)) { http_response_code(400); exit('Daten fehlen'); }
$programm = json_decode($daten['json'], true);
if (!is_array($programm) || !is_array($programm['events'] ?? null)) { http_response_code(400); exit('events.json ungültig'); }
if (!str_starts_with($daten['ics'], 'BEGIN:VCALENDAR')) { http_response_code(400); exit('Kalender ungültig'); }

$ziel = dirname(__DIR__);
foreach (['events.json' => $daten['json'], 'jahresplan.ics' => $daten['ics']] as $name => $inhalt) {
    $pfad = "$ziel/$name";
    if (is_file($pfad)) @copy($pfad, __DIR__ . "/daten/$name." . date('Ymd-His'));   // Sicherung, falls daten/ existiert
    $tmp = "$pfad.tmp";
    if (file_put_contents($tmp, $inhalt, LOCK_EX) === false || !rename($tmp, $pfad)) { http_response_code(500); exit("$name nicht geschrieben"); }
}
echo 'ok';
