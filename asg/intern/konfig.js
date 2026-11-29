/* Interner Bereich der A.S.G. – wohin „Speichern“ schreibt.
   Umstellen auf einen echten Server: speicher: 'server' setzen und intern/api.php mit hochladen (siehe LIESMICH.md).

   'github' – schreibt events.json und jahresplan.ics direkt ins GitHub-Repo (GitHub Pages, ~1 Minute bis live).
              Braucht einmalig einen GitHub-Zugangsschlüssel, der nur in diesem Browser gespeichert wird.
   'server' – schickt beides an api.php auf dem eigenen Webspace (PHP, ohne Datenbank).
   'datei'  – lädt beide Dateien herunter; man lädt sie selbst hoch (Rückfall, geht immer). */
window.ASG_INTERN = {
    speicher: 'github',
    github: { repo: 'h3m4nn/sites', branch: 'main', ordner: 'asg/' },
    server: { api: 'api.php' }
};
