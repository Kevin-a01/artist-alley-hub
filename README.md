# Artist Alley Hub

En fristående SaaS-prototyp för Artist Alley-säljare. React/Vite + Express. Inga kopplingar till Pawsisters, Railway, Cloudinary eller verkliga produktionsdata.

## Starta lokalt

Installera Node.js (version 22 eller nyare rekommenderas) och kör från rotmappen:

```bash
npm install
```

Öppna två terminaler:

```bash
npm run server
```

```bash
npm run dev
```

Öppna http://localhost:5173. Klicka på **Prova demo** för två exempelbutiker med olika teman, eller skapa ett eget testkonto och en tom butik. API:t kör på port 5062. Node startar om vid kodändringar, vilket också nollställer alla in-memory-data.

```bash
npm test
npm run build
npm start
```

Vid byggd frontend serverar Express även dist-mappen på http://localhost:5062.

## Kodstruktur

- `client/src/pages/` – sidorna, formulär och funktioner.
- `client/src/components/` – layout, gemensamma kort, dialoger.
- `client/src/api.js` – anrop till Express.
- `client/src/utils.js` – datum, valuta och summeringar.
- `client/src/styles.css` – gemensam responsiv design och butikens valda tema.
- `server/store.js` – in-memory-data, konton, butiker, demodata och validering.
- `server/app.js` – API och medlemskapskontroll.
- `test/` – API-tester med isolerad testserver.

## Personal Workspace (0.2)

Efter registrering skapar användaren sin första butik i fyra steg:
butiksnamn, valuta och mall → valbara funktioner → färgtema → sammanfattning.
Guiden öppnas även när en befintlig användare skapar ytterligare en butik.
Mallarna Artist Alley, Handmade & Crafts, Commissions och Egen arbetsyta föreslår
olika funktioner och produktkategorier, men lägger inte in fiktiv försäljning.

- I Inställningar kan butikens ägare ändra aktiva moduler och välja dashboardkort.
- Tillverkningsmål kräver Inventory. Överblick och Inställningar visas alltid.
- Avstängda moduler döljs utan att radera tidigare data. API:t spärrar ändringar i avstängda moduler; arkivering tillhör Försäljning och Historik styr visningen av arkiven.
- `shared/workspace.js` innehåller gemensamma butiksmallar, modulnycklar och dashboardval. De sparas i respektive butiks `template`, `modules` och `dashboard`.
- `client/src/pages/Onboarding.jsx` innehåller guiden, och `client/src/components/WorkspaceOptions.jsx` innehåller val som återanvänds i Inställningar.
- Demobutikerna har fortfarande alla befintliga funktioner aktiva.

## Språk (English / Svenska)

- Engelska är standardspråk vid första besöket. Välj English eller Svenska på inloggnings- och registreringssidan.
- Språkvalet sparas på **kontot** (`user.language`), inte i butikens inställningar. Ändra det under Settings/Inställningar → Account settings/Kontoinställningar. Även medlemmar kan ändra sitt eget språk.
- `shared/i18n.js` innehåller språk, översättningar och datum-/valutalocale. Svenska källtexter används som sökbara nycklar; använd `tr("Svensk text")` via `useTranslation()` i React-komponenter.
- `client/src/i18n.jsx` innehåller språkcontexten och den gemensamma språkväxlaren. `PATCH /api/me/language` sparar kontopreferensen.
- Förslag på kategorier och betalmetoder skapas på kontots valda språk. Befintliga produktnamn, kategorier, belopp, kalenderposter och annan butiksdata ändras inte när en användare byter språk.
- Datum och valutaformat följer användarens språk; butikens valuta ändras inte. Kontots språk sparas fortfarande i arbetsminnet i demoläget.

## Funktioner i första versionen

- Testkonton och butiksväxling. Varje butik har separat data, färgtema och inställningar.
- Överblick inför konvent: aktiv försäljning, lagervärde, tillverkningsbehov, event.
- Försäljning från inventory eller fritext, val av maker och betalsätt, arkivering.
- Inventory med valfri bild, noll i lager, tillverkningsmål, gruppnamn och redigering.
- Kalender, checklista, commissions och historik.
- Anpassa namn, tema, valuta för tomma butiker, kategorier, makers och betalsätt.
- Roller för ägare och medlem och lokala inbjudningar till redan existerande testkonton.
- Alla butiksspecifika endpoints validerar medlemskap på servern.

## Viktigt: endast demo

Konton, sessioner, butiker, testinbjudningar och bilder lagras i serverns arbetsminne. Ingen e-post skickas. Använd inte riktiga lösenord, personuppgifter eller betalningar. Valuta ändrar inte befintliga belopp; den är låst när butiken har ekonomiska poster. Det här är inte ett färdigt autentiserings-, bokförings- eller betalningssystem. Försäljningsvärde är inte vinst.

## Nästa steg: eget Railway-projekt

Skapa en **ny** PostgreSQL-databas och en separat Railway-app först när prototypen är godkänd. Byt in-memory-lagret mot persistenta tabeller, transaktioner och shop_id på butiksspecifika rader. Inför produktionsautentisering, e-postverifiering, säker sessionhantering, rate limiting, loggning, backuper, integritet och tester för behörigheter. Betalning/prenumeration och e-postinbjudan tillkommer senare. Inga produktionsdeployment- eller betalningsuppgifter finns i detta repo.
