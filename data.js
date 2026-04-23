// Content: Phishing-Beispiele, Quiz-Fragen, Szenarien, Achievements
// Alle Texte auf Deutsch.

const PHISHING_EMAILS = [
  {
    from: 'service@amaz0n-sicherheit.de',
    fromName: 'Amazon Sicherheit',
    to: 'du@example.com',
    subject: 'Dringend: Ihr Konto wurde gesperrt!',
    body: `Sehr geehrter Kunde,

wir haben ungewöhnliche Aktivitäten auf Ihrem Konto festgestellt. Zu Ihrer Sicherheit wurde Ihr Konto GESPERRT.

Bitte bestätigen Sie Ihre Daten innerhalb von 24 Stunden, sonst wird Ihr Konto dauerhaft gelöscht:

https://amaz0n-sicherheit.de/verify-account

Mit freundlichen Grüßen,
Amazon Support Team`,
    isPhishing: true,
    reasons: [
      'Absenderdomain ist falsch geschrieben („amaz0n" mit Null statt „o")',
      'Dringlichkeit + Drohung („innerhalb 24h gelöscht") ist eine klassische Manipulationstaktik',
      'Link zeigt auf eine verdächtige Domain statt auf amazon.de',
      'Unpersönliche Anrede „Sehr geehrter Kunde"',
    ],
  },
  {
    from: 'newsletter@spiegel.de',
    fromName: 'DER SPIEGEL',
    to: 'du@example.com',
    subject: 'Ihre SPIEGEL Wochenübersicht',
    body: `Hallo,

hier sind die wichtigsten Nachrichten der Woche im Überblick. Sie erhalten diesen Newsletter, weil Sie sich angemeldet haben.

- Wirtschaft: Neue Entwicklungen am Aktienmarkt
- Politik: Bundestag diskutiert Reform
- Wissenschaft: Durchbruch in der Forschung

Alle Artikel lesen: https://www.spiegel.de/newsletter

Newsletter abbestellen: https://www.spiegel.de/abo/newsletter-abmelden`,
    isPhishing: false,
    reasons: [
      'Absender-Domain ist korrekt (spiegel.de)',
      'Kein Zeitdruck, keine Drohung',
      'Links zeigen auf die echte Domain',
      'Abmelde-Link ist vorhanden (typisch für legitime Newsletter)',
    ],
  },
  {
    from: 'it-support@firma-intern.com',
    fromName: 'IT-Support',
    to: 'mitarbeiter@firma.de',
    subject: 'Passwort läuft heute ab – Jetzt verlängern',
    body: `Hallo,

Ihr Firmen-Passwort läuft heute um 23:59 ab. Um Unterbrechungen zu vermeiden, verlängern Sie es bitte sofort hier:

http://firma-intern.com/pw-reset?u=mitarbeiter

Bei Problemen antworten Sie auf diese E-Mail.

IT-Support`,
    isPhishing: true,
    reasons: [
      'Externe Domain (firma-intern.com) statt interner Firmen-Domain',
      'HTTP statt HTTPS – unverschlüsselt',
      'Zeitdruck („heute 23:59")',
      'Generische Anrede und Absender ohne Namen',
    ],
  },
  {
    from: 'no-reply@github.com',
    fromName: 'GitHub',
    to: 'dev@example.com',
    subject: '[GitHub] Ein neuer SSH-Schlüssel wurde deinem Konto hinzugefügt',
    body: `Hallo dev,

ein neuer SSH-Schlüssel mit dem Namen „MacBook-Work" wurde zu deinem GitHub-Konto hinzugefügt.

Wenn du das warst, ist alles in Ordnung. Andernfalls besuche deine Einstellungen:
https://github.com/settings/keys

Gruß,
Das GitHub-Team`,
    isPhishing: false,
    reasons: [
      'Domain ist korrekt (github.com)',
      'Informiert nur, fordert keine Aktion mit Druck',
      'Enthält Details (Name des Schlüssels) – typisch für echte Benachrichtigungen',
      'Link zeigt direkt auf echte GitHub-Einstellungen',
    ],
  },
  {
    from: 'paypal.kundenservice@secure-paypal-de.info',
    fromName: 'PayPal',
    to: 'du@example.com',
    subject: 'Ungewöhnliche Anmeldung – Bestätigung erforderlich',
    body: `Sehr geehrte/r Nutzer/in,

wir haben eine Anmeldung aus Russland bei Ihrem PayPal-Konto erkannt.

Falls Sie das nicht waren, bestätigen Sie Ihre Identität JETZT:

>> https://secure-paypal-de.info/konto-bestaetigen <<

Andernfalls wird Ihr Konto gesperrt.

PayPal Sicherheit`,
    isPhishing: true,
    reasons: [
      'Falsche Domain (secure-paypal-de.info statt paypal.de/paypal.com)',
      'Angst-Trigger („Anmeldung aus Russland")',
      'Dringlichkeits-Trigger („JETZT")',
      'Unpersönliche Anrede',
    ],
  },
  {
    from: 'rechnung@stromwerke-beispiel.de',
    fromName: 'Stromwerke',
    to: 'kunde@example.com',
    subject: 'Ihre monatliche Rechnung (Kd.-Nr. 77342)',
    body: `Sehr geehrter Herr Müller,

anbei erhalten Sie Ihre Stromrechnung für den Abrechnungszeitraum März 2026.
Rechnungsbetrag: 84,23 €
Fälligkeit: 05.04.2026

Sie können Ihre Rechnungen jederzeit in Ihrem Kundenportal einsehen:
https://www.stromwerke-beispiel.de/kundenportal

Bei Fragen erreichen Sie uns unter 030 1234 5678.

Mit freundlichen Grüßen,
Stromwerke Beispiel GmbH`,
    isPhishing: false,
    reasons: [
      'Persönliche Anrede mit Namen',
      'Konkrete Details (Kundennummer, Betrag, Zeitraum)',
      'Keine künstliche Dringlichkeit, keine Drohung',
      'Telefonnummer und richtige Domain',
    ],
  },
  {
    from: 'hr@firma.de',
    fromName: 'Personalabteilung',
    to: 'team@firma.de',
    subject: 'Gehaltserhöhung – PDF im Anhang',
    body: `Hallo Kolleg*innen,

im Anhang findet Ihr das offizielle Dokument zur Gehaltsanpassung für 2026.

Bitte öffnet die PDF und bestätigt den Erhalt per E-Mail.

Anhang: Gehaltserhoehung_2026.pdf.exe

Viele Grüße
HR`,
    isPhishing: true,
    reasons: [
      'Doppelte Dateiendung „.pdf.exe" – tatsächlich eine ausführbare Datei',
      'Emotionaler Trigger (Gehaltserhöhung) lockt zum Öffnen',
      'Bitte um Aktion (Anhang öffnen) ohne Kontext',
      'Eine HR-Abteilung schickt Gehaltsinfos in der Regel nie pauschal an alle',
    ],
  },
  {
    from: 'team@notion.so',
    fromName: 'Notion',
    to: 'du@example.com',
    subject: 'Anna hat dich zu „Team-Workspace" eingeladen',
    body: `Hallo,

Anna Schmidt (anna@firma.de) hat dich eingeladen, ihrem Workspace „Team-Workspace" auf Notion beizutreten.

Einladung annehmen: https://www.notion.so/invite/abc123

Du kannst die Einladung ignorieren, wenn du sie nicht erwartet hast.

— Das Notion-Team`,
    isPhishing: false,
    reasons: [
      'Korrekte Domain (notion.so)',
      'Name der einladenden Person ist enthalten',
      'Kein Druck, klarer Opt-Out-Hinweis',
      'Typisches Verhalten bekannter SaaS-Tools',
    ],
  },
];

const QUIZ_QUESTIONS = [
  {
    q: 'Du bekommst eine SMS mit einem Link zum Paketstatus. Was tust du?',
    options: [
      'Link antippen, um den Status zu sehen.',
      'Die App des Paketdienstes direkt öffnen und dort prüfen.',
      'Auf die SMS mit "STOP" antworten.',
      'Den Link an Freunde weiterleiten.',
    ],
    correct: 1,
    explain: 'Smishing (SMS-Phishing) ist extrem verbreitet. Öffne Apps immer direkt, nie über Links.',
  },
  {
    q: 'Welches Passwort ist am sichersten?',
    options: [
      'Sommer2026!',
      'P@ssw0rd123',
      'KorrektBatterie-PferdHeftklammer',
      'MeinName1987',
    ],
    correct: 2,
    explain: 'Länge schlägt Komplexität. Eine Passphrase aus zufälligen Wörtern (~25+ Zeichen) ist extrem stark.',
  },
  {
    q: 'Was bedeutet 2FA (Zwei-Faktor-Authentifizierung)?',
    options: [
      'Zwei unterschiedliche Passwörter.',
      'Ein Passwort + ein zweiter Nachweis (z.B. App-Code).',
      'Zweimalige Eingabe des Passworts.',
      'Zwei Fragen als Sicherheitsabfrage.',
    ],
    correct: 1,
    explain: '2FA kombiniert "etwas, das du weißt" (Passwort) mit "etwas, das du hast" (Token/App/Hardware).',
  },
  {
    q: 'Ein Anrufer gibt sich als IT-Admin aus und möchte dein Passwort zur "Prüfung". Reaktion?',
    options: [
      'Passwort nennen – Admins brauchen das manchmal.',
      'Höflich ablehnen und den Vorfall an die echte IT melden.',
      'Ein falsches Passwort nennen.',
      'Auflegen ohne Rückmeldung.',
    ],
    correct: 1,
    explain: 'Echte Admins fragen nie nach Passwörtern. Immer melden, damit die Firma andere warnen kann.',
  },
  {
    q: 'Du bist im Café und willst ins Online-Banking. Was ist sicher?',
    options: [
      'Offenes WLAN nutzen – ist ja nur kurz.',
      'Mobile Daten oder ein VPN verwenden.',
      'WLAN des Cafés und inkognito-Modus.',
      'Bluetooth-Tethering vom fremden Laptop.',
    ],
    correct: 1,
    explain: 'Inkognito schützt nicht vor Netzwerk-Angriffen. Mobile Daten / VPN sind die sichere Wahl.',
  },
  {
    q: 'Welche URL gehört mit höherer Wahrscheinlichkeit zu einer Phishing-Seite?',
    options: [
      'https://www.sparkasse.de/login',
      'https://sparkasse.de.secure-login.info',
      'https://meine.sparkasse.de',
      'https://www.sparkasse.de/online-banking',
    ],
    correct: 1,
    explain: 'Alles vor dem letzten Punkt kann beliebig sein. Entscheidend ist die Domain direkt vor der TLD: secure-login.info.',
  },
  {
    q: 'Was tust du mit einem USB-Stick, den du auf dem Parkplatz findest?',
    options: [
      'Anstecken, um den Besitzer zu ermitteln.',
      'Bei der IT abgeben, nicht selbst öffnen.',
      'Zu Hause an deinen privaten Rechner stecken.',
      'Formatieren und nutzen.',
    ],
    correct: 1,
    explain: 'USB-Drops sind ein bekannter Angriffsvektor (BadUSB, Malware). Nie einen unbekannten Stick anschließen.',
  },
  {
    q: 'Dein Passwort steht in einem geleakten Datensatz. Was ist am wichtigsten?',
    options: [
      'Nichts tun – nur eines von Millionen.',
      'Sofort überall ändern, wo du es genutzt hast.',
      'Rechner formatieren.',
      'Die Seite verklagen.',
    ],
    correct: 1,
    explain: 'Angreifer probieren geleakte Passwörter auf vielen Seiten (Credential Stuffing). Also überall wechseln — und Passwörter nie wiederverwenden.',
  },
  {
    q: 'Was ist "Shoulder Surfing"?',
    options: [
      'Sportart im Büro.',
      'Jemand beobachtet dich beim Eingeben von Daten.',
      'Heimliches Installieren von Software.',
      'Phishing über Schulter-Emojis.',
    ],
    correct: 1,
    explain: 'Klassischer physischer Angriff – oft unterschätzt im Zug, Café oder Großraumbüro. Blickschutzfolie hilft.',
  },
  {
    q: 'Du bekommst eine Mail mit ZIP-Anhang von einem unbekannten Absender. Reaktion?',
    options: [
      'Öffnen, aber nur die ZIP – die ist harmlos.',
      'Nicht öffnen, E-Mail löschen oder an IT melden.',
      'Antworten und nachfragen.',
      'Herunterladen, dann später öffnen.',
    ],
    correct: 1,
    explain: 'ZIP-Anhänge verstecken gern Malware. Öffnen = Risiko. Bei Unsicherheit immer melden.',
  },
  {
    q: 'HTTPS in der Adresszeile bedeutet…',
    options: [
      'Die Seite ist vertrauenswürdig.',
      'Die Verbindung ist verschlüsselt – über die Seite sagt es nichts aus.',
      'Die Seite ist von Google geprüft.',
      'Die Seite ist werbefrei.',
    ],
    correct: 1,
    explain: 'Auch Phishing-Seiten haben oft HTTPS. Das Schloss sagt nur: Verbindung verschlüsselt – nicht: Inhalt sicher.',
  },
  {
    q: 'Welche Information solltest du NIE per E-Mail versenden?',
    options: [
      'Urlaubsgrüße.',
      'Unverschlüsselte Passwörter oder TANs.',
      'Eine To-do-Liste.',
      'Einen Kalendertermin.',
    ],
    correct: 1,
    explain: 'E-Mail ist wie eine Postkarte. Sensibles gehört in verschlüsselte Kanäle (Passwortmanager, verschlüsselte Nachricht).',
  },
];

const SCENARIOS = [
  {
    title: 'Der CEO-Trick',
    intro: 'Du arbeitest in der Buchhaltung. Dein Chef ist im Urlaub. Du erhältst folgende E-Mail…',
    steps: [
      {
        situation: 'Von: "Geschäftsführer Peter Weber" <p.weber.extern@gmail.com>\nBetreff: Dringende Überweisung – vertraulich\n\n"Hallo, ich bin in einem wichtigen Meeting und brauche, dass du sofort 14.800 € an einen neuen Lieferanten überweist. Details folgen. KEINE Rückfragen an andere – ist strategisch vertraulich. Danke, Peter."',
        choices: [
          { text: 'Überweisung vorbereiten wie gewünscht.', good: false, feedback: 'Klassischer CEO-Fraud. Niemals unter Zeitdruck und Geheimhaltung Überweisungen ausführen.' },
          { text: 'Auf die private Gmail-Adresse antworten und Details erfragen.', good: false, feedback: 'Du würdest mit dem Angreifer weiter kommunizieren. Die externe Adresse ist bereits ein Warnsignal.' },
          { text: 'Chef direkt über bekannte Nummer / offiziellen Kanal anrufen und Vorfall an IT melden.', good: true, feedback: 'Genau richtig: Kanalwechsel auf einen vertrauenswürdigen Weg. Vier-Augen-Prinzip anwenden.' },
        ],
      },
      {
        situation: 'Du erreichst den echten Chef — er weiß nichts davon. Was als Nächstes?',
        choices: [
          { text: 'E-Mail löschen und vergessen.', good: false, feedback: 'Andere Mitarbeiter könnten dieselbe Mail bekommen. Vorfall muss gemeldet werden.' },
          { text: 'Vorfall an IT-Sicherheit / CISO melden, Kollegen informieren, E-Mail als Beweis sichern.', good: true, feedback: 'Perfekt. Meldung hilft der IT, Filter zu schärfen und andere zu warnen.' },
          { text: 'Im Team-Chat öffentlich posten: "Schaut euch diesen Phishing-Versuch an!"', good: false, feedback: 'Teilweise ok – aber erst formell melden. Unkontrollierte Weiterleitung kann Links versehentlich klickbar machen.' },
        ],
      },
    ],
  },
  {
    title: 'Öffentliches WLAN',
    intro: 'Du arbeitest im Zug und hast eine wichtige Deadline.',
    steps: [
      {
        situation: 'Dein Handy zeigt "ICE_WiFi_Free" und "ICE_WiFi" als Netzwerke. Welches wählst du?',
        choices: [
          { text: '"ICE_WiFi_Free" — das klingt kostenlos und schneller.', good: false, feedback: 'Klassischer "Evil Twin" — Angreifer imitieren Netzwerknamen. Immer das offiziell kommunizierte Netz wählen.' },
          { text: 'Das offiziell ausgewiesene Bahn-WLAN oder mobile Daten / VPN.', good: true, feedback: 'Bestens! Offizieller Name steht im Zug aus, VPN schützt gegen Man-in-the-Middle.' },
          { text: 'Erst eines, dann das andere — zum Testen.', good: false, feedback: 'Verbindung zu einem gefälschten Netz kann schon reichen, um Traffic mitzulesen.' },
        ],
      },
      {
        situation: 'Dein Bank-Browser zeigt: "Zertifikat nicht vertrauenswürdig". Du musst dringend eine Überweisung machen.',
        choices: [
          { text: 'Warnung ignorieren und fortfahren.', good: false, feedback: 'Warnung = jemand könnte deine Verbindung manipulieren. Niemals ignorieren.' },
          { text: 'Verbindung trennen, Mobile Daten nutzen, oder bis zum sicheren Netz warten.', good: true, feedback: 'Richtig: Sicherheit vor Bequemlichkeit.' },
          { text: 'Browser wechseln und erneut versuchen.', good: false, feedback: 'Browser-Wechsel löst das Problem nicht — die Bedrohung liegt im Netz.' },
        ],
      },
    ],
  },
  {
    title: 'Social-Media-Stalking',
    intro: 'Du hast ein persönliches LinkedIn-Profil. Eine unbekannte Person schickt dir eine Anfrage.',
    steps: [
      {
        situation: '„Hallo, ich bin Recruiter bei einer Top-Firma. Ich hätte eine Stelle für Sie — könnten Sie mir Ihr aktuelles Gehalt, Ihre interne E-Mail-Adresse und den Namen Ihres Teamleiters nennen, damit ich das Angebot abstimmen kann?"',
        choices: [
          { text: 'Alle Infos senden, das ist ein normales Recruiting-Gespräch.', good: false, feedback: 'Recruiter fragen NIE nach interner E-Mail oder Teamleiter-Namen zu Beginn. Klassische Aufklärungsphase von Social Engineering.' },
          { text: 'Antworten, höflich nach Firmennamen & Stelle fragen, keine internen Infos preisgeben.', good: true, feedback: 'Richtig: offene Kommunikation, aber minimale Datenfreigabe.' },
          { text: 'Profil blockieren, ohne nachzufragen.', good: false, feedback: 'Übervorsichtig — nicht falsch, aber du verpasst die Chance, den Versuch zu verifizieren und zu melden.' },
        ],
      },
    ],
  },
  {
    title: 'Der Update-Alarm',
    intro: 'Beim Surfen erscheint ein Pop-up: „Ihr Browser ist veraltet. Jetzt updaten!" mit Download-Button.',
    steps: [
      {
        situation: 'Was tust du?',
        choices: [
          { text: 'Auf "Jetzt updaten" klicken — Updates sind wichtig.', good: false, feedback: 'Webseiten können keine Browser-Updates anbieten. Fast immer Scareware / Malware.' },
          { text: 'Pop-up schließen und direkt in den Browser-Einstellungen nach Updates suchen.', good: true, feedback: 'Sehr gut! Updates immer über die offiziellen Einstellungen oder den Paketmanager.' },
          { text: 'Neustart und hoffen, dass es weg ist.', good: false, feedback: 'Neustart entfernt keine Malware. Falls du geklickt hast: IT informieren.' },
        ],
      },
    ],
  },
];

const ACHIEVEMENTS = [
  { id: 'first_steps', icon: '👣', title: 'Erste Schritte', desc: 'Spiele dein erstes Spiel.' },
  { id: 'phishing_master', icon: '🎣', title: 'Phishing-Meister', desc: '10 Phishing-Mails korrekt erkannt.' },
  { id: 'password_pro', icon: '🔐', title: 'Passwort-Profi', desc: 'Baue ein Passwort mit >100 Jahren Crack-Zeit.' },
  { id: 'quiz_rookie', icon: '🎓', title: 'Quiz-Rookie', desc: '5 Quizfragen richtig beantwortet.' },
  { id: 'quiz_sage', icon: '🧠', title: 'Quiz-Weise', desc: '25 Quizfragen richtig beantwortet.' },
  { id: 'scenario_hero', icon: '🎭', title: 'Szenario-Held', desc: 'Ein Szenario ohne Fehler gemeistert.' },
  { id: 'level_5', icon: '⭐', title: 'Aufsteiger', desc: 'Erreiche Level 5.' },
  { id: 'level_10', icon: '🌟', title: 'Security-Star', desc: 'Erreiche Level 10.' },
  { id: 'streak_3', icon: '🔥', title: 'Warmgelaufen', desc: '3 Tage Streak.' },
  { id: 'streak_7', icon: '🚀', title: 'Wochen-Champ', desc: '7 Tage Streak.' },
  { id: 'perfect_round', icon: '💯', title: 'Makellos', desc: 'Eine Runde ohne einen einzigen Fehler.' },
  { id: 'all_games', icon: '🏅', title: 'Allrounder', desc: 'Mindestens einmal jedes Spiel gespielt.' },
];

const COMMON_WEAK_PASSWORDS = new Set([
  'passwort', 'password', '123456', '123456789', 'qwertz', 'qwerty',
  'hallo', 'admin', 'letmein', 'willkommen', 'welcome', 'iloveyou',
  'sommer', 'winter', 'frühling', 'herbst', 'fussball',
]);

window.CA_DATA = {
  PHISHING_EMAILS,
  QUIZ_QUESTIONS,
  SCENARIOS,
  ACHIEVEMENTS,
  COMMON_WEAK_PASSWORDS,
};
