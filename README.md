# Heapdumb Status

Zeigt, ob unsere Seiten und der Bot gerade laufen: https://status.heapdumb.de/

Die Daten kommen von der Teamseite (`https://team.heapdumb.de/api/status`). Dort schreibt man auch Mitteilungen und ändert die Dienste, hier im Repository gibt es dafür nichts zu tun. Antwortet die Teamseite nicht, prüft der Browser die anderen Seiten selbst. Die Liste dafür steht oben in `js/app.js`.

| Datei | Inhalt |
|---|---|
| `index.html` | die Seite mit den englischen Texten |
| `js/language.js` | die deutschen Texte, Sprache und Darkmode |
| `js/app.js` | holt den Stand und zeichnet ihn |

## Online stellen (einmalig)

1. Zuerst die neue Teamseite pushen, sonst gibt es noch keine Daten.
2. Öffentliches Repository `status` anlegen und alles pushen.
3. Bei der Domain einen DNS-Eintrag anlegen: Typ `CNAME`, Name `status`, Ziel `heapdumb.github.io`.
4. Auf GitHub: *Settings → Pages*, bei *Source* **Deploy from a branch** und den Branch mit `/ (root)` wählen. Bei *Custom domain* muss `status.heapdumb.de` stehen.
5. Sobald es anklickbar ist, **Enforce HTTPS** einschalten.
