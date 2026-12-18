# DnD-Creator

Ein Charakter-Builder für **D&D 5e (2014)** und **5.5e (2024)**, der im Browser läuft – mit umschaltbaren Quellen, geführter Hintergrundgeschichte, KI-Rollenspieltraining und Export nach **Foundry VTT / The Forge**.

## Funktionen
- **Quellen-Pakete an/aus:** SRD 5.1 (5e Core), SRD 5.2 (5.5e Core), offen lizenzierte Drittanbieter (Kobold Press: Tome of Heroes, Deep Magic, Black Flag …; EN Publishing: Level Up A5e; Green Ronin: Tal'Dorei) und Homebrew. Warnung, wenn 2014- und 2024-Regeln gemischt werden.
- **Eigene Pakete importieren:** DnD-Creator-JSON (Vorlage in der App) oder **Homebrew im 5etools-Format** (z. B. aus Community-Sammlungen). Kategorien: Core, Expanded, Legacy/Noncore, Drittanbieter, Homebrew.
- **Builder Schritt für Schritt:** Spezies → Klasse (inkl. Multiclass, Unterklassen, Merkmale) → Hintergrund & Feats → Attribute (Point Buy, Standard Array, 4W6, manuell; 5.5e-Hintergrundboni) → Ausrüstung → Zauber (mit Limits und Zauberplätzen). Live-Werte: HP, AC, Rettungswürfe, Fertigkeiten, Zauber-SG.
- **Geschichte & Persönlichkeit:** Leitfragen zu Herkunft, Familie, Wendepunkt, Idealen, Bindungen, Makeln, Geheimnis, Zielen, Ängsten, Stimme – mit Zufallsideen.
- **KI-Begleiter (optional, eigener Claude-API-Schlüssel):** Rückfragen zur Geschichte, Lücken & Widersprüche, und **In-Character-Training**: kurze Szenen mit einem KI-Spielleiter plus Bewertung, wie konsistent du deinen Charakter spielst.
- **Build-Check:** Hinweise wie schwaches Zauberattribut, Rüstung ohne Übung, offene Fertigkeiten/Zauber, fehlende Unterklasse.
- **Extras:** Namens- und Konzept-Generator, druckbarer Charakterbogen (PDF über den Browser), Backup als Datei.
- **Export nach Foundry VTT (dnd5e)** + Foundry-Modul mit Import-Button und Compendium-Verknüpfung → siehe [`foundry-module/README.md`](foundry-module/README.md).

## Starten
```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Tests
npm run build      # statische Seite in dist/
```
Online: Nach Aktivieren von GitHub Pages (Settings → Pages → Source: *GitHub Actions*) wird bei jedem Push auf `main` unter `https://eliasderzocker.github.io/DnD-Creator/` veröffentlicht – inklusive Foundry-Modul unter `/foundry/module.json`.

Alle Daten (Charaktere, importierte Pakete, API-Schlüssel) bleiben im lokalen Speicher deines Browsers.

## Inhalte & Lizenzen
- Mitgelieferte Regeln stammen aus dem **System Reference Document 5.1 und 5.2** von Wizards of the Coast LLC, lizenziert unter [CC-BY-4.0](https://creativecommons.org/licenses/by/4.0/legalcode), sowie aus offen lizenzierten Werken (CC-BY-4.0 / OGL 1.0a) über die [Open5e-API](https://open5e.com). Jedes Paket zeigt seine Lizenz und Attribution in der App.
- Geschützte Bücher (Player's Handbook, Tasha's, Xanathar's, das WoW-Quellenbuch usw.) sind **nicht** enthalten. Du kannst Inhalte, die du selbst besitzt oder die frei geteilt werden dürfen, als Paket importieren.
- Programmcode: MIT-Lizenz ([`LICENSE`](LICENSE)). Spielinhalte: vollständige Attributionen, OGL-1.0a-Text und Copyright-Hinweise in [`LICENSE-CONTENT.md`](LICENSE-CONTENT.md).
- Pakete neu bauen: `npm run build-packs` (lädt aus der Open5e-API, Zwischenspeicher in `.cache/`).

## Paketformat
Siehe *Quellen → Vorlage herunterladen* in der App oder `src/packs/template.ts`. Pflichtfelder: `id`, `name`, `edition` (`2014`/`2024`), `category` (`core`/`expanded`/`legacy`/`thirdparty`/`homebrew`), `license`, `attribution`; dazu Listen `species`, `classes`, `subclasses`, `backgrounds`, `feats`, `spells`, `items`. Unterklassen verweisen per `classId` auf eine Klasse (z. B. `srd_fighter`, `srd-2024_wizard`).

## Ideen für später
Homebrew-Editor direkt in der App, Level-up-Assistent mit Trefferpunkt-Würfen, Gruppenübersicht, Kampagnen-Notizen.
