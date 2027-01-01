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

## Convention & Finance (0.3)

Två nya valbara moduler under Inställningar: **Finance / Ekonomi** och **Analytics / Statistik**.

- Budget per konvent, utgifter med kategori, datum, anteckning och valfri konventkoppling. Utgifter kan skapas, redigeras och tas bort. Event kan redigeras utan att budget eller ekonomiska länkar försvinner.
- Filtrera ekonomisidan på alla konvent, ett enskilt konvent eller utgifter/försäljning utan konvent. Budgeten jämförs med registrerade kostnader, och resultatet är försäljningsvärde minus registrerade utgifter. Det är inte bokförd vinst; moms, skatt, commissions och oregistrerade kostnader ingår inte automatiskt.
- Vid arkivering sparas `eventId` för att koppla försäljningssnapshot till konventets ekonomi. Arkiv utan konvent förblir okopplade; ingen automatisk matchning på namn. Konvent med ekonomiska länkar får inte tas bort.
- Statistik: filtrera efter konvent och försäljningsdatum, se säljsummor, antal produkter, antal poster, genomsnitt per post och uppdelning per månad, produkt, maker, betalsätt och konvent.
- CSV-export av filtrerade försäljningar respektive utgifter. Exporten sker lokalt, skyddar textfält mot formelinjektion, och använder semikolon/decimalkomma för svenska och komma/decimalpunkt för engelska. CSV-import av lagerprodukter finns från 0.4.
- `shared/finance.js` samlar beräkningar och kategorier. `server/store.js` validerar utgifter och låser valuta vid befintliga ekonomiska poster. `server/app.js` hanterar `/expenses`, `/budgets/:eventId` och konventkopplade arkiv.
- `client/src/pages/Finance.jsx`, `Analytics.jsx` och `components/FinanceUI.jsx` innehåller vyerna. Båda språk stöds. Alla belopp lagras i minsta valutaenhet och data är separerad per butik i dummy-servern.

## Redigerbar Overview (0.3.2)

Butiksägaren kan välja **Edit widgets / Redigera widgets** direkt på Overview:
- Dra själva kortet med musen eller dra i rubriken på mobilen. Kortet följer pekaren, släppmålet markeras och sidan scrollar nära kanterna. Escape eller släpp utanför rutnätet avbryter. Pilknappar fungerar fortfarande.
- Välja bredd (små statistikkort har även kompakt storlek), dölja/lägga tillbaka kort individuellt och återställa standard.
- Se en förhandsvisning under redigering. Spara layout eller avbryt utan att ändra butikens sparade layout.
- Tillverkningsmål och tillverkningsplan är separata widgets. Avstängda moduler döljer ändå sina kort; den tidigare ordningen och storleken finns kvar.

Layouten tillhör butiken, inte användarens enhet. `shared/dashboard.js` innehåller standardlayout, validering och ren logik för ordning/storlek. `client/src/components/DashboardLayout.jsx` innehåller redigeraren; `Dashboard.jsx` renderar innehållet i korten. `client/src/hooks/useWidgetDrag.js` hanterar pekarhändelser, förhandsvisning, släppmål och scroll utan extra beroenden. `PATCH /api/shops/:shopId/dashboard` validerar ägarbehörighet, synlighet och komplett widgetlayout. `dashboard` sparar synlighet och `dashboardLayout` sparar ordning/bredd. Alla inställningar ligger ännu i dummy-serverns arbetsminne.

## Convention Toolkit (0.4)

- Nya Artist Alley-/Handmade-arbetsytor får en mindre förvald uppsättning moduler och ett överblickskort per aktiv funktion. Ägaren kan aktivera Finance, Analytics, Commissions och fler widgets senare. Befintliga butiker och demobutiker ändras inte. CSV-verktygen använder en samlad knapp så Inventory förblir enkel.

- **Sales → Quick checkout / Snabbkassa:** visuellt produkturval, sök/kategori, varukorg med flera varianter, antal, valfri justering av styckepris, maker per rad och gemensamt betalsätt. Bekräfta först efter att kunden betalat via din befintliga betalmetod. Appen processar inte betalningar. Standardformuläret finns kvar.
- **Offline i snabbkassan:** öppna butiken och Sales medan uppkoppling finns. Om anslutningen försvinner köas bekräftade köp i webbläsarens localStorage separat per konto och butik. Väntande köp räknas av från snabbkassans tillgängliga lager; de ingår inte i serverns försäljningsstatistik förrän de bekräftas. Synkning sker när Sales öppnas eller nätet återkommer medan sidan är öppen, och kan också startas manuellt. Köposterna går att exportera som CSV för manuell avstämning. Vänta med arkivering tills kön är tom. Vid konflikt (t.ex. annan enhet har sålt slut/arkiverat) stannar kön med felmeddelande i stället för att gissa.
- Offlinekö är **inte en full offline-PWA**: inloggning, första sidladdning, omladdning utan serverkontakt, övriga ändringar och synk i bakgrunden när webbplatsen är stängd stöds ännu inte. Ködata är lokal, inte krypterad på enheten, och kan försvinna om webbläsarens lagring rensas. Demokonton och serverdata nollställs vid serveromstart – använd endast testdata.
- **Inventory → CSV tools / CSV-verktyg:** mall och förhandsgranskning. Importera upp till 500 nya produkter åt gången med rubrikerna name, price och quantity (svenska alternativ fungerar); group, category, maker och goal är valfria. Kategori/maker måste finnas i butiken. Excel/Google Sheets-filen ska sparas som CSV UTF-8 (inte direkt .xlsx). Priser anges i butikens valuta. Svensk semikolon/decimalkomma och engelsk komma/decimalpunkt stöds, liksom tabbar. Dubbletter (namn, grupp, maker) och felaktiga rader stoppar hela importen; inget skrivs över. Exporten innehåller produktfält, inte produktbilder eller all butiksdata.
- Kod: `client/src/components/QuickCheckout.jsx`, `client/src/hooks/useCheckoutQueue.js`, `server/checkout.js`, `shared/inventoryCsv.js` och `client/src/components/InventoryImport.jsx`. `POST /sales/checkout` validerar hela varukorgen innan lager och försäljning ändras; ett klient-ID och serverkvitto skyddar mot dubbelregistrering. `salesRoundId` förhindrar att gamla offlineköp hamnar i en ny omgång. `POST /inventory/import` förhandsvaliderar samtliga rader på servern.
- Vid Railway/PostgreSQL-migreringen behöver köp-ID/kvitton, lager och försäljningsrader sparas i samma databastransaktion med unika nycklar; in-memory-kvitton är endast avsedda för den här demoversionen.

## Funktioner i första versionen

- Testkonton och butiksväxling. Varje butik har separat data, färgtema och inställningar.
- Överblick inför konvent: aktiv försäljning, lagervärde, tillverkningsbehov, event.
- Försäljning från inventory eller fritext, val av maker och betalsätt, arkivering.
- Inventory med valfri bild, noll i lager, tillverkningsmål, gruppnamn och redigering.
- Kalender, checklista, commissions och historik.
- Anpassa namn, tema, valuta för tomma butiker, kategorier, makers och betalsätt.
- Roller för ägare och medlem och lokala inbjudningar till redan existerande testkonton.
- Alla butiksspecifika endpoints validerar medlemskap på servern.

## Prenumeration och betalvägg (0.5, demo)

- 30 dagars provperiod från registrering, därefter en plan på 49 SEK/månad. En plan per ägarkonto täcker kontots egna butiker; medlemmar behöver inget eget abonnemang för att delta i en aktiv butik.
- Inställningar → Abonnemang visar provperiod, pris, dagar kvar och planstatus. Demoknappen aktiverar en testperiod om 30 dagar (efter eventuell kvarvarande provperiod); den tar **inte** betalt och förnyas inte automatiskt.
- Efter utgång spärrar Express alla butiksmutationer med HTTP 402 och nya butiker kan inte skapas. Data, inloggning, läsning och export bevaras. Abonnemang kan aktiveras igen från samma konto. Medlemmar följer ägarens åtkomst.
- På demokontot går det att expandera "Testa betalväggen" och simulera utgång/återställa provperioden. Vanliga testkonton kan inte återställa provperioden via API:t.
- `shared/billing.js` definierar pris och status, `server/billing.js` innehåller demoövergångar, `server/store.js` och `server/app.js` kontrollerar åtkomst. `Billing.jsx` innehåller den enda nya betalvyn.
- Ingen Stripe, ingen kortdata, ingen riktig prenumeration. Innan produktionsrelease måste demo-endpointen tas bort och ersättas med verifierad betalningsstatus från betalningsleverantören (inklusive signerade webhooks, idempotens, uppsägning och hantering av misslyckade betalningar). Provperiod, kund-/abonnemangs-ID och status ska lagras i separat PostgreSQL, inte i klienten. Ingen koppling till Pawsisters.

## Viktigt: endast demo

Konton, sessioner, butiker, testinbjudningar och bilder lagras i serverns arbetsminne. Ingen e-post skickas. Använd inte riktiga lösenord, personuppgifter eller betalningar. Valuta ändrar inte befintliga belopp; den är låst när butiken har ekonomiska poster. Det här är inte ett färdigt autentiserings-, bokförings- eller betalningssystem. Försäljningsvärde är inte vinst.

## Nästa steg: eget Railway-projekt

Skapa en **ny** PostgreSQL-databas och en separat Railway-app först när prototypen är godkänd. Byt in-memory-lagret mot persistenta tabeller, transaktioner och shop_id på butiksspecifika rader. Inför produktionsautentisering, e-postverifiering, säker sessionhantering, rate limiting, loggning, backuper, integritet och tester för behörigheter. Betalning/prenumeration och e-postinbjudan tillkommer senare. Inga produktionsdeployment- eller betalningsuppgifter finns i detta repo.
