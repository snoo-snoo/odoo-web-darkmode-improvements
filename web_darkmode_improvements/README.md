# Dark Mode UI Improvements (`web_darkmode_improvements`)

Eigenständiges, wartbares UI-Modul für **Odoo 19 Enterprise** (Odoo.sh), das Odoo systemweit um zwei zentrale Qualitätsverbesserungen erweitert – ohne Datenbank-Änderungen und ohne Core-Patches:

1. **Lesbarkeit eingehender HTML-E-Mails im Dark Mode** (Chatter & HTML-Felder, ohne Auswirkung auf Light Mode oder ausgehende E-Mails)
2. **Verbesserter Kontrast editierbarer Eingabefelder** (sowohl im **Light Mode** als auch im **Dark Mode**)

- **Autor:** Michael Plöckinger, MPI GmbH ([mpi-erp.at](https://mpi-erp.at))
- **Version:** `19.0.1.0.0`
- **Lizenz:** `OPL-1`
- **Abhängigkeiten:** `web_enterprise` (keine fachlichen Abhängigkeiten wie `helpdesk`, `crm`, `sale` etc.)

---

## Inhaltsverzeichnis

1. [Funktionsumfang](#1-funktionsumfang)
2. [Installation & Betrieb auf Odoo.sh](#2-installation--betrieb-auf-odoosh)
3. [Modulstruktur](#3-modulstruktur)
4. [Zentrale Farb- & Kontrastkonfiguration](#4-zentrale-farb--kontrastkonfiguration)
5. [Technische Architektur & Entscheidungen](#5-technische-architektur--entscheidungen)
6. [Testanleitung (14-Punkte-Checkliste)](#6-testanleitung-14-punkte-checkliste)
7. [Mögliche Nebenwirkungen & bekannte Grenzen](#7-mögliche-nebenwirkungen--bekannte-grenzen)

---

## 1. Funktionsumfang

### 1.1 Lesbarkeit eingehender HTML-E-Mails (Chatter & HTML-Felder)

- **Chatter-Nachrichten** (Shadow DOM bei E-Mail-Nachrichten sowie Light DOM bei Rich-Body-Nachrichten):
  - Korrigiert explizit schwarzen oder zu dunklen Text (`#000`, `#111`, `#222`, `#333`, `rgb(0,0,0)`, `black`, Outlook `windowtext`, `<font color="...">`).
  - Neutralisiert störende weiße oder sehr helle Hintergründe (`#fff`, `white`, `#f5f5f5`, `bgcolor="#ffffff"`, Outlook `window`) und passt farbige Textmarkierungen / Callout-Boxen (z. B. gelbe Highlights, helle Info-Banner) als dezente Dark-Mode-Tönungen an.
  - Hebt gesättigte dunkle Textfarben (z. B. Outlook-Dunkelblau `#1F4E79`, Dunkelrot `#800000`, Dunkelgrün `#006400`) unter Beibehaltung des Farbtons per WCAG-2.1-Kontrastberechnung (Zielkontrast ≥ 5.5:1) an.
  - Bewahrt dunkle CTA-Buttons (z. B. weißer Text auf blauem Button), Formatierungen (Fett, Kursiv, Schriftgrößen, Listen, Tabellen, Zitate, Bilder, Signaturen) und gut unterscheidbare Links.
  - Verbessert zusätzlich Odoo 19's native Shadow-DOM-Dark-Mode-Darstellung (bessere Linkfarben statt dunklem Violett `#66598f`, sauberer `.o-mail-ellipsis`-Button).
- **HTML-Felder im gesamten System** (z. B. Helpdesk-Ticketbeschreibung `description`, CRM-Leads, Projektaufgaben, Verkaufs-/Einkaufsnotizen, benutzerdefinierte HTML-Felder):
  - Greift sowohl in Readonly-Darstellungen (`div.o_readonly` und gesandboxte `iframe.o_readonly`) als auch im bearbeitbaren Editor (`.o-wysiwyg .note-editable` / `.odoo-editor-editable`).
  - **Keine Veränderung gespeicherter Datenbankinhalte**: Im editierbaren HTML-Editor werden keinerlei DOM-Attribute oder Inline-Styles am Inhalt mutiert; stattdessen werden dynamische, deduplizierte CSS-Regeln im `<head>` erzeugt.
  - **Ausgehende E-Mails bleiben 100 % unberührt**: E-Mail-Composer (`mail.compose.message`), E-Mail-Vorlagen (`mail.template`), Massenmailings (`mass_mailing`) sowie der Chatter-Antwort-Composer (`.o-mail-Composer`) sind explizit ausgeschlossen.

### 1.2 Verbesserter Kontrast editierbarer Eingabefelder (Light Mode & Dark Mode)

- Alle editierbaren Eingabefelder erhalten sowohl im **Light Mode** als auch im **Dark Mode** einen dezent abgesetzten Hintergrund gegenüber der umgebenden Formular-/Dialogfläche (`$o-view-background-color`), kombiniert mit einer subtilen Umrandung und klaren Zuständen:
  - **Light Mode:** weicher, heller Neutralton (`#f4f5f5`) auf weißer Formularfläche (`#ffffff`) mit dezentem Rahmen, bei Fokus klar weiß (`#ffffff`) mit Odoo-Aktionsfarbe & Fokus-Ring.
  - **Dark Mode:** dezent aufgehellte Fläche (`#353944`) auf dunkler Formularfläche (`#262a36`) mit feinem Rahmen und klarem Fokus-Zustand.
  - **Zustände:** Standard (editierbar), Hover, Focus, Required (`.o_required_modifier`), Invalid (`.o_field_invalid` / `.is-invalid`) und Disabled.
- **Readonly-Felder bleiben flach** (kein unnötiger Rahmen oder Kasten-Effekt).
- **Vollständige Abdeckung aller Feldtypen & Ansichten:**
  - Text, Textarea, Numerisch, Monetary (inkl. Overlay-Wrapper ohne Doppelrahmen)
  - Date / DateTime (inkl. unfocused `<button class="o_input">`)
  - Many2one / Autocomplete, Many2many Tags (ohne Doppelkasten um das innere Eingabefeld)
  - Selection / Dropdowns (inkl. Odoo 19 `SelectMenu` & native `<select>`)
  - Checkboxen / Radios / Switches
  - HTML-Editoren & Chatter-Composer
  - Suchleiste (`o_searchview`)
  - Editierbare Listenansichten (`.o_list_renderer .o_selected_row`)
  - Formular-Titel (`.oe_title`), Dialoge, Wizards, Popups, Einstellungsseiten und Standard-Custom-Module

---

## 2. Installation & Betrieb auf Odoo.sh

### Installation

1. Dieses Repository (bzw. den Ordner `web_darkmode_improvements/`) in den Custom-Addons-Branch des Odoo.sh-Projekts aufnehmen und pushen.
2. Auf Odoo.sh den automatischen Build abwarten (Staging oder Production).
3. In Odoo im Entwicklermodus: **Apps → Apps-Liste aktualisieren**.
4. Nach **`Dark Mode UI Improvements`** (`web_darkmode_improvements`) suchen und auf **Installieren** klicken.
5. Browser-Tab einmal neu laden (Asset-Bundles werden automatisch neu generiert).

### Upgrade

- Nach Code-Änderungen auf Odoo.sh das Modul über **Apps → Dark Mode UI Improvements → Aktualisieren** oder via CLI (`odoo-bin -u web_darkmode_improvements`) aktualisieren.
- Da das Modul keine Datenbankmodelle, Felder oder Migrationen anlegt, sind Upgrades vollständig zustandsfrei.

### Deinstallation

- Über **Apps → Dark Mode UI Improvements → Deinstallieren**.
- Alle Änderungen verschwinden rückstandslos; es verbleiben keine Datenreste in der Datenbank.

---

## 3. Modulstruktur

```text
web_darkmode_improvements/
├── __init__.py
├── __manifest__.py
├── README.md
├── static/
│   ├── src/
│   │   ├── scss/
│   │   │   ├── _variables.scss             # Zentrale Light-Mode-Input-Tokens ($wdi-light-* & --wdi-*)
│   │   │   ├── _mixins.scss                # Wiederverwendbare SCSS-Mixins (Light & Dark via var(--wdi-*))
│   │   │   ├── inputs.scss                 # Systemweites Styling editierbarer Eingabefelder (Light & Dark)
│   │   │   ├── _variables.dark.scss        # Zentrale Dark-Mode-Tokens ($wdi-dark-* & --wdi-email-*)
│   │   │   └── email_readability.dark.scss # Zero-Flash-CSS-Basis für HTML-E-Mails & Chatter (nur Dark)
│   │   └── js/
│   │       ├── darkmode_color_utils.js     # Reine Farbanalyse & WCAG-2.1-Kontrastlogik
│   │       └── darkmode_email_readability.js # Odoo-19-Service für Shadow DOM, iframes & Inline-CSS
│   └── tests/
│       └── darkmode_color_utils.test.js    # Odoo-19-Hoot-Unit-Tests für die Farblogik
└── tests/
    ├── __init__.py
    └── test_assets.py                      # Python-Tests für Bundle-Isolation (Light/Dark/Print/Report)
```

---

## 4. Zentrale Farb- & Kontrastkonfiguration

Alle Farben, Flächenabstufungen, Rahmen, Fokus-Ringe und E-Mail-Kontrastwerte sind zentral definiert und aus den nativen Odoo-19-Variablen (`$o-view-background-color`, `$o-gray-900`, `$o-action`, `$o-danger`, `$o-main-text-color`) abgeleitet:

- **Light Mode:** `static/src/scss/_variables.scss` (`$wdi-light-*`, geladen in `web.assets_web`)
- **Dark Mode:** `static/src/scss/_variables.dark.scss` (`$wdi-dark-*` & `$wdi-email-*`, geladen in `web.assets_web_dark`)

Beide Dateien exportieren die einheitlichen CSS Custom Properties (`--wdi-*`) auf `:root`, sodass `inputs.scss` ohne CSS-Duplizierung in beiden Modi greift und die JavaScript-E-Mail-Lesbarkeitslogik exakt dieselbe Farbpalette verwendet (Single Source of Truth):

| CSS-Token (`:root`) | Light Mode (`_variables.scss`) | Dark Mode (`_variables.dark.scss`) |
| --- | --- | --- |
| `--wdi-input-bg` | `mix($o-gray-900, $o-view-background-color, 4.5%)` | `mix($o-gray-900, $o-view-background-color, 8%)` |
| `--wdi-input-bg-hover` | `mix($o-gray-900, $o-view-background-color, 7%)` | `mix($o-gray-900, $o-view-background-color, 11%)` |
| `--wdi-input-bg-focus` | `$o-view-background-color` (`#ffffff`) | `mix($o-gray-900, $o-view-background-color, 13%)` |
| `--wdi-input-bg-disabled` | `mix($o-gray-900, $o-view-background-color, 6%)` | `mix($o-gray-900, $o-view-background-color, 3%)` |
| `--wdi-input-bg-invalid` | `mix($o-danger, $o-view-background-color, 8%)` | `mix($o-danger, $wdi-dark-input-bg, 14%)` |
| `--wdi-editor-bg` | `mix($o-gray-900, $o-view-background-color, 3%)` | `mix($o-gray-900, $o-view-background-color, 5%)` |
| `--wdi-input-border` | `mix($o-gray-900, $o-view-background-color, 18%)` | `mix($o-gray-900, $o-view-background-color, 20%)` |
| `--wdi-input-border-hover` | `mix($o-gray-900, $o-view-background-color, 30%)` | `mix($o-gray-900, $o-view-background-color, 32%)` |
| `--wdi-input-border-focus` | `$o-action` | `$o-action` |
| `--wdi-email-text` | *(nur Dark Mode)* | `#e6eaf0` |
| `--wdi-email-text-muted` | *(nur Dark Mode)* | `#b4bcc8` |
| `--wdi-email-link` | *(nur Dark Mode)* | `#7cc4fa` |

Für kundenspezifische Anpassungen genügt das Überschreiben einzelner `!default`-Variablen (`$wdi-light-*` bzw. `$wdi-dark-*`).

---

## 5. Technische Architektur & Entscheidungen

### Asset-Bundle-Aufteilung (`web.assets_web` + `web.assets_web_dark` + `web.assets_backend`)

In Odoo 19 (`web/views/webclient_templates.xml`) wird im Light Mode `web.assets_web` (CSS) geladen und im Dark Mode `web.assets_web_dark` (CSS), wobei `web.assets_web_dark` zunächst `web.assets_web` inkludiert und anschließend alle `*.dark.scss`-Dateien lädt:

1. **Gemeinsame Input-Styles (`_variables.scss`, `_mixins.scss`, `inputs.scss`) liegen in `web.assets_web`**: Dadurch greifen die editierbaren Eingabefeld-Hintergründe ohne Regel-Duplizierung sowohl im **Light Mode** als auch im **Dark Mode** – und landen **nicht** in `web.assets_web_print`, `web.assets_frontend` oder `web.report_assets_common`.
2. **Dark-Mode-Tokens & E-Mail-Lesbarkeit (`_variables.dark.scss`, `email_readability.dark.scss`) liegen exklusiv in `web.assets_web_dark`**: Sie überschreiben im Dark Mode die `:root`-Variablen (`--wdi-input-*`) und aktivieren die HTML-E-Mail-Lesbarkeitsregeln ausschließlich im Dark Mode.
3. **Die JavaScript-Dateien liegen in `web.assets_backend`**: Der Odoo-19-Service (`web_darkmode_email_readability`) prüft sofort `cookie.get("color_scheme") === "dark"` und bleibt im Light Mode ein **reiner No-Op** (kein Observer, kein DOM-Scan, kein Overhead).

### Warum reicht reines CSS für eingehende HTML-E-Mails in Odoo 19 nicht aus?

Die Analyse des Odoo-19-Quellcodes zeigt drei reale Rendering-Pfade für eingehende HTML-E-Mails:

1. **Shadow DOM im Chatter (`mail/static/src/core/common/message.js`)**: Nachrichten mit `message_type` enthaltend `email` werden in einem `attachShadow({ mode: "open" })` gerendert. Externe Stylesheets aus `web.assets_web_dark` dringen nicht in einen Shadow DOM ein – außerdem überschreibt Odoos natives Dark-Shadow-Stylesheet pauschal alle Farben mit `* { color: white !important; }` und setzt unleserliche Linkfarben (`#66598f`). Unser Service injiziert ein gezieltes `<style data-wdi-isolated="1">` in den Shadow DOM, das lesbare Text-/Linkfarben herstellt und semantische Farben sowie CTA-Buttons bewahrt.
2. **Gesanboxte Readonly-Iframes (`html_editor/static/src/fields/html_viewer.js`)**: Enthält eine eingehende E-Mail in einem HTML-Feld (z. B. Helpdesk-Ticketbeschreibung) einen `<head><style>`-Block, rendert Odoo 19 das Feld im Readonly-Modus in einem `iframe.o_readonly`. Externe Stylesheets erreichen den iframe nicht; unser Service injiziert dort ebenfalls ein isoliertes Dark-Mode-Stylesheet.
3. **Beliebige Inline-Farben in Light-DOM-Editoren (`.note-editable` / `.o_readonly`)**: Reines CSS kann keine beliebigen Hex-/RGB-/HSL-Farben (z. B. `#1f2937`, `rgb(15, 23, 42)`, `#1F4E79`, `#f7f9fc`) nach WCAG-Kontrast bewerten. Um **niemals das DOM innerhalb von `[contenteditable="true"]` zu verändern** (was den Odoo-HTML-Editor als „dirty“ markieren und beim Speichern fremde Farben in die Datenbank schreiben würde!), liest der Service ausschließlich die vorhandenen `style`-/`color`-/`bgcolor`-Attribute aus und schreibt gezielte, deduplizierte CSS-Regeln in ein `<style id="wdi-darkmode-email-rules">` im `document.head`.

### Minimale `!important`-Nutzung & Performance

- `inputs.dark.scss` kommt vollständig mit **0 `!important`** aus.
- `email_readability.dark.scss` nutzt `!important` nur an den technisch unvermeidbaren Stellen zum Übersteuern von Inline-`style`-Attributen (`color` / `background-color`).
- Alle DOM-Beobachtungen werden über `requestAnimationFrame` gebündelt (kein synchroner Layout-Thrash) und auf relevante Knoten gefiltert.

---

## 6. Testanleitung (14-Punkte-Checkliste)

### Automatisierte Tests (Odoo 19)

- **Python-Asset-Tests:**
  ```bash
  odoo-bin --test-tags /web_darkmode_improvements
  ```
- **Odoo Hoot JS-Unit-Tests:** Im Entwicklermodus unter `/web/tests` nach `web_darkmode_improvements` filtern.

### Manuelle Prüfung in Odoo 19 Enterprise

1. **Helpdesk-Ticket aus externer HTML-E-Mail (Outlook / Gmail / Apple Mail):**
   Ticket öffnen und prüfen, dass die Beschreibung (`description`) mit explizitem schwarzem Text und weißem Hintergrund im Dark Mode vollständig lesbar ist; Schriftgrößen, Fett/Kursiv, Listen, Tabellen, Signaturen und Bilder bleiben intakt.
2. **HTML-E-Mail im Chatter (Shadow DOM & Light DOM):**
   Eingehende Kunden-E-Mail im Chatter (Helpdesk, CRM, Verkauf) prüfen: Text lesbar, Links klar unterscheidbar, aufklappbarer Zitat-Button (`...`) gut sichtbar, dunkle CTA-Buttons behalten ihren Hintergrund.
3. **Verschachteltes Inline-CSS & Legacy-HTML:**
   E-Mail mit `<font color="#000000">`, `<td bgcolor="#ffffff">`, `<span style="color: windowtext">`, `<span style="color: #1F4E79">` und `<span style="background: #ffff00">` prüfen: alles lesbar, ohne grelle weiße Kästen.
4. **Datenbank-Integrität (Zero-Mutation-Test):**
   Helpdesk-Ticket mit eingehender HTML-E-Mail im Dark Mode öffnen, ein anderes Feld (z. B. Priorität) ändern und speichern → danach im Light Mode öffnen oder den HTML-Quelltext prüfen: Die Original-HTML-Farben der E-Mail wurden **nicht** verändert.
5. **Ausgehende E-Mails unberührt:**
   - Im Chatter auf **Nachricht senden** klicken und E-Mail senden.
   - Über den E-Mail-Composer (`mail.compose.message` / Vollansicht) eine E-Mail verfassen.
   - Eine E-Mail-Vorlage (`mail.template`) öffnen.
   Prüfen, dass Composer und Vorlagen nicht verfälscht werden und die empfangene E-Mail beim Empfänger im Light Mode normal aussieht.
6. **Formular-Eingabefelder (Standard):**
   Kontakt (`res.partner`), Verkaufsauftrag (`sale.order`), Einkaufsauftrag (`purchase.order`), CRM-Lead (`crm.lead`) und Projektaufgabe (`project.task`) öffnen: Alle editierbaren Felder heben sich dezent, harmonisch und mit feinem Rahmen ab.
7. **Alle Feldtypen einzeln prüfen:**
   Char, Textarea, Integer/Float, Monetary (Währungssymbol sauber ausgerichtet, kein Doppelrahmen), Date/DateTime (inkl. Date-Range), Many2one, Many2many Tags, Selection (`SelectMenu` & `<select>`), Checkbox/Switch, HTML-Editor.
8. **Eingabe-Zustände prüfen:**
   Hover, Focus (Tastatur-Tab & Klick), Pflichtfeld (`.o_required_modifier`), Validierungsfehler (`.o_field_invalid` durch leeres Pflichtfeld beim Speichern auslösen), deaktiviertes Feld (`disabled`).
9. **Readonly-Felder prüfen:**
   Gesperrte / schreibgeschützte Felder (z. B. bestätigter Verkaufsauftrag, berechnete Felder) bleiben flach und sehen nicht wie editierbare Kästen aus.
10. **Editierbare Listenansicht (`editable="bottom"` / `"top"`):**
    Auftragszeilen im Verkaufsauftrag oder Buchungszeilen bearbeiten: Die aktive Zeile zeigt klare, kompakte Eingabefelder ohne Zeilenhöhen-Sprünge.
11. **Dialoge, Wizards & Suchleiste:**
    Modal-Wizard öffnen (z. B. Zahlung registrieren, Aktivität planen) sowie die globale Suchleiste testen: Konsistenter Kontrast auf Modal-Hintergrund.
12. **Einstellungen (`res.config.settings`) & Mobile/Schmales Fenster:**
    Einstellungen öffnen und Browser auf `< 768px` verkleinern: Kein Überlauf, keine abgeschnittenen Rahmen.
13. **Dark ↔ Light Mode Wechsel:**
    Über das Benutzermenü mehrfach zwischen Dark Mode und Light Mode umschalten. In beiden Modi heben sich editierbare Eingabefelder sauber und harmonisch vom Hintergrund ab (im Light Mode dezenter heller Neutralton, bei Fokus weiß; im Dark Mode dezent aufgehellter Dunkelton), während eingehende E-Mail-Anpassungen ausschließlich im Dark Mode aktiv sind.
14. **Saubere Deinstallation:**
    Modul deinstallieren und Seite neu laden: Nativer Odoo Dark Mode ist wieder im Originalzustand, ohne Fehler in der Browser-Konsole.

---

## 7. Mögliche Nebenwirkungen & bekannte Grenzen

- **Inline-`!important` innerhalb bearbeitbarer Light-DOM-HTML-Felder (`.note-editable`):**
  Da der Service aus Sicherheitsgründen keinerlei DOM-Attribute innerhalb von `[contenteditable="true"]` verändert (um niemals Datenbank-HTML zu mutieren), können CSS-Regeln im `<head>` ein inline gesetztes `style="color: #000 !important"` im *editierbaren* Editor technisch nicht übersteuern (CSS-Kaskaden-Spezifikation). In Readonly-Ansichten (`div.o_readonly`, `iframe.o_readonly`) sowie im Chatter-Shadow-DOM werden hingegen auch inline `!important`-Deklarationen zuverlässig korrigiert.
- **Eingebettete `<style>`-Blöcke mit Klassen in Light-DOM-E-Mails:**
  Odoo bereinigt eingehende E-Mails standardmäßig bzw. isoliert E-Mails mit `<head><style>` in einem Shadow DOM (Chatter) oder `iframe.o_readonly` (HTML-Feld), wo unsere isolierten Dark-Mode-Styles greifen. Sollte ein Drittmodul ungefilterte `<style>`-Tags direkt in den Light DOM einfügen, greifen die generellen Element-Regeln, ggf. aber nicht klassenspezifische Farbregeln dieses Fremd-Stylesheets.
- **Komplexe Grafiken / Logos mit schwarzer Schrift auf transparentem PNG:**
  Bilder (`<img>`) werden absichtlich **nicht** pauschal invertiert, da eine pauschale `filter: invert()`-Regel Fotos, Produktbilder und Firmenlogos zerstören würde. Dunkle PNG-Logos mit transparentem Hintergrund können daher auf dunklem Hintergrund kontrastarm erscheinen (gleiches Verhalten wie in Apple Mail, Outlook Dark Mode und Gmail Dark Mode).
- **Stark angepasste Drittanbieter-Themes:**
  Überschreibt ein externes Backend-Theme die nativen Odoo-Dark-Variablen (`$o-view-background-color`, `$o-gray-900`, `$o-action`), passen sich die `$wdi-*`-Werte automatisch an. Sollte ein Drittmodul statische Hardcoded-Farben auf `.o_input` setzen, lassen sich die Tokens zentral in `_variables.dark.scss` nachjustieren.
- **Kein Einfluss auf Website / Portal / PDF-Reports / Druck:**
  Die gemeinsamen Input-SCSS-Dateien liegen in `web.assets_web`, die Dark-Mode-E-Mail-Dateien exklusiv in `web.assets_web_dark`; Druckansichten (`web.assets_web_print`), Portal-Nutzer, Website-Besucher und PDF-Berichte bleiben unberührt.
