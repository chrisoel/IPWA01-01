# Kleiderspendenportal (IPWA01-01)

[![CI](https://github.com/chrisoel/IPWA01-01/actions/workflows/ci.yml/badge.svg)](https://github.com/chrisoel/IPWA01-01/actions/workflows/ci.yml)
[![Coverage](https://img.shields.io/badge/Coverage-100%25-brightgreen)](vite.config.js)
[![Linter](https://img.shields.io/badge/Linter-ESLint%20%2B%20Prettier-blue)](eslint.config.js)

> **Studienprojekt:** Dieses Projekt ist im Rahmen meines Studiums entstanden.

Dieses Projekt ist eine Fallstudien-Webanwendung zur Registrierung von Kleiderspenden. Spendende können zwischen persönlicher Übergabe an der Geschäftsstelle und Abholung wählen. Bei Abholung wird die Adresse clientseitig geprüft, inklusive PLZ-Präfix-Regel für das Einzugsgebiet. Nach erfolgreicher Registrierung zeigt die Anwendung eine Bestätigungsseite mit allen erfassten Daten an.

## Inhalt des Repositories

- `src/`: Vue-Komponenten, Formularlogik, Routing, Store und Styles
- `tests/`: automatisierte Unit- und Komponententests mit Vitest
- `docs/`: PDF-Dokumentation sowie Diagramme/Modelle
- `public/`: statische öffentliche Assets
- `Dockerfile`, `nginx.conf`: Container-Setup zur Auslieferung des Produktionsbuilds
- `test-report.xml`, `test-report.md`: Testnachweise aus dem automatisierten Testlauf
- `sbom.cdx.json`: Software Bill of Materials (SBOM) im Format CycloneDX 1.7

## Lokal testen

### Variante 1: VS Code Live Server

Wenn du die Anwendung über VS Code starten willst, nutze das Plugin `Live Server`.

Wichtig: Für die eigentliche Entwicklung sollte die App über Vite laufen, weil `.vue`-Dateien nicht direkt von einem einfachen Static Server verarbeitet werden.

1. Abhängigkeiten installieren:
   `npm ci`
2. Entwicklungsserver starten:
   `npm run dev`
3. Die in der Konsole angezeigte lokale URL im Browser öffnen (standardmäßig `http://127.0.0.1:5173/`)

Für einen reinen Static-Check mit Live Server zuerst den Produktionsbuild erzeugen:

1. `npm run build`
2. Den Inhalt von `dist/` mit dem VS Code Plugin `Live Server` ausliefern

### Variante 2: Docker

Die Anwendung kann auch als Produktionsbuild in einem Container gestartet werden.

1. Image bauen:
   `docker build -t kleiderspendenportal:review .`
2. Container starten:
   `docker run -d --name kleiderspendenportal-review -p 8080:80 kleiderspendenportal:review`
3. Im Browser öffnen:
   `http://127.0.0.1:8080/`

Wenn du im selben WLAN bist, kannst du die Anwendung auch über die lokale IP des Rechners auf dem Handy testen, z. B. `http://<deine-lokale-ip>:8080/`.

Container wieder stoppen:

1. `docker stop kleiderspendenportal-review`
2. `docker rm kleiderspendenportal-review`

## Automatisierte Prüfungen

- Tests ausführen: `npm test`
- JUnit-Testreport erzeugen: `npm run test:report`
- Tests mit Abdeckung ausführen: `npm run test:coverage`
- Linting ausführen: `npm run lint`
- Formatierung prüfen: `npm run format:check`
- Produktionsbuild erzeugen: `npm run build`
- SBOM neu erzeugen: `npm run sbom`

Die Tests müssen den Code unter `src/` vollständig abdecken (Schwellenwerte in `vite.config.js`), sonst schlägt `npm run test:coverage` fehl. GitHub Actions führt Linting, Formatprüfung, Tests mit Abdeckung und Produktionsbuild bei jedem Push und Pull Request mit Node.js 22 und 24 aus.

## SBOM

Die Datei `sbom.cdx.json` listet alle Abhängigkeiten des Projekts (Laufzeit- und Entwicklungsabhängigkeiten, inklusive transitiver Pakete) gemäß [CycloneDX 1.7](https://cyclonedx.org/docs/1.7/json/). Sie wird mit `@cyclonedx/cyclonedx-npm` aus dem installierten Abhängigkeitsbaum erzeugt und sollte nach jeder Änderung an `package.json` oder `package-lock.json` aktualisiert werden:

1. `npm ci`
2. `npm run sbom`
