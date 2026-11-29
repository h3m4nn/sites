# A.S.G. Intern – Jahresprogramm

Adresse: `…/asg/intern/` (Link „Intern“ im Fuß der Seite). Termine anlegen, Serien („jeden 2. Mittwoch“) erzeugen,
bearbeiten, kopieren, löschen; „Veröffentlichen“ schreibt `events.json` (Website) und `jahresplan.ics` (Kalender-Abo).
Ungespeicherte Änderungen bleiben als Entwurf im Browser.

## Speicherort (`konfig.js`, im Editor unter „Speicherort“ umstellbar)
- **github** (jetzt, GitHub Pages): Anmeldung mit einem gemeinsamen Passwort. Beim ersten Aufruf „Zugang einrichten“:
  Fine-grained Token (nur Repo `h3m4nn/sites`, *Contents: Read and write*) plus Passwort. Der Token wird mit dem
  Passwort verschlüsselt (PBKDF2-SHA-256, 600 000 Runden, AES-GCM) als `intern/zugang.json` ins Repo geschrieben;
  danach reicht auf jedem Gerät das Passwort. Ohne Passwort lässt sich nichts veröffentlichen. Weil die Datei öffentlich
  abrufbar ist, ein langes Passwort wählen (Satz). Passwort oder Token ändern: „Speicherort“ → „Passwort oder Schlüssel ändern“.
  Nach dem Veröffentlichen ist die Seite in etwa einer Minute aktuell.
- **server** (eigener Webspace mit PHP): `speicher: 'server'` in `konfig.js`, Ordner `asg/` komplett hochladen,
  dann `intern/` schützen, z. B. per `.htaccess`:
  ```
  AuthType Basic
  AuthName "A.S.G. intern"
  AuthUserFile /absoluter/pfad/.htpasswd
  Require valid-user
  ```
  Optional Ordner `intern/daten/` anlegen (nicht öffentlich): dorthin legt `api.php` vor jedem Speichern Sicherungen.
  Außerdem in `assets/kalender.js` `oeffentlicheAdresse` auf die neue Domain setzen.
- **datei**: lädt beide Dateien herunter, man lädt sie selbst hoch.

## Kalender-Abo
`jahresplan.ics` liegt öffentlich neben der Seite. Google Kalender holt Abos selbst (alle paar Stunden),
deshalb muss die Datei unter einer öffentlichen Adresse erreichbar sein, nicht nur lokal.
