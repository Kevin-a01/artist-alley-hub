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
