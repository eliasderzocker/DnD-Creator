# DnD-Creator Importer (Foundry VTT)

Importiert Charaktere aus DnD-Creator in das **dnd5e**-System (v4 oder neuer, getestet gegen das Datenmodell von 6.x; Foundry v12–v14).

## Installation
- **Foundry VTT:** *Add-on Modules → Install Module →* Manifest-URL einfügen:
  `https://eliasderzocker.github.io/DnD-Creator/foundry/module.json`
- **The Forge:** *My Foundry → Bazaar/Manage → Install via Manifest URL* (gleiche URL).
- Danach in der Welt unter *Manage Modules* aktivieren.

## Nutzung
1. In DnD-Creator: Charakter → *Übersicht & Export* → **Foundry VTT (dnd5e)** herunterladen.
2. In Foundry im *Actors*-Tab auf **Import DnD-Creator** klicken und die Datei wählen.
3. Zauber, Waffen, Rüstungen, Klassen, Spezies usw. werden – sofern ein gleichnamiger Eintrag in einem Compendium existiert – mit diesem verknüpft (inkl. Aktivitäten und Icons). Gewählte Stufen, Mengen, angelegte Gegenstände und vorbereitete Zauber bleiben erhalten.
4. Importierst du denselben Charakter erneut, fragt das Modul, ob der vorhandene Actor aktualisiert werden soll.

Einstellungen (Modul-Einstellungen): Compendium-Verknüpfung an/aus, Klassenmerkmale ebenfalls ersetzen.

**Ohne Modul** funktioniert der Import auch: neuen Actor (Typ *character*) erstellen → Rechtsklick → *Import Data* → Datei wählen.
