// Svenska texter används som nycklar för att koden ska vara lätt att söka i.
// Engelska är standard. Lägg till fler språk här när tjänsten växer.
export const languages = [
  { id: "en", label: "English", locale: "en-GB" },
  { id: "sv", label: "Svenska", locale: "sv-SE" },
];
export const defaultLanguage = "en";
export const isLanguage = (value) => languages.some(({ id }) => id === value);
export const localeFor = (language) =>
  (languages.find(({ id }) => id === language) ?? languages[0]).locale;

// Översätt endast systemtexter och förslag, aldrig användarens produktnamn eller anteckningar.
export const english = {
  "Ditt kreativa företags workspace":
    "The workspace for your creative business",
  "Mer tid att skapa.": "More time to create.",
  "Mindre tid att räkna.": "Less time counting.",
  "Samla produkter, konvent, försäljning och specialbeställningar i en arbetsyta som känns som din egen butik.":
    "Bring products, conventions, sales and commissions together in a workspace that feels like your own shop.",
  Försäljning: "Sales",
  "Registrera på konvent": "Record sales at conventions",
  "Planera nästa kollektion": "Plan your next collection",
  "Håll koll på events": "Keep track of events",
  "Din butik": "Your shop",
  "Egna färger och makers": "Your own colours and makers",
  "Skapat för Artist Alley · Demo utan betalningar":
    "Built for Artist Alley · Demo without payments",
  "Välkommen tillbaka": "Welcome back",
  "Skapa ditt konto": "Create your account",
  "Logga in på ditt testkonto eller prova en exempelbutik.":
    "Sign in to your test account or try a sample shop.",
  "Skapa ett testkonto och välj sedan hur din butik ska fungera.":
    "Create a test account, then choose how your shop works.",
  "Prova demo": "Try demo",
  "eller med testkonto": "or use a test account",
  "Ditt namn": "Your name",
  "E-post": "Email",
  Lösenord: "Password",
  "Använd ett testlösenord": "Use a test password",
  "Laddar…": "Loading…",
  "Logga in": "Sign in",
  "Skapa testkonto": "Create test account",
  "Inget konto än?": "Don't have an account?",
  "Har du ett konto?": "Already have an account?",
  "Skapa konto": "Create account",
  "Testmiljö: använd inte riktiga lösenord eller personuppgifter.":
    "Test environment: do not use real passwords or personal information.",
  Språk: "Language",
  Kontoinställningar: "Account settings",
  "Välj språk för ditt konto. Det påverkar inte andra medlemmar i butiken.":
    "Choose your account language. It does not affect other shop members.",
  "Språket har sparats.": "Language saved.",
  "Kunde inte spara språket.": "Could not save your language.",
  "Nytt event": "New event",
  "Ny uppgift": "New task",
  Namn: "Name",
  Datum: "Date",
  Plats: "Location",
  Beskrivning: "Description",
  "Tilldela maker": "Assign maker",
  "Ingen tilldelning": "Unassigned",
  "Ta bort posten?": "Delete this item?",
  Kalender: "Calendar",
  "Planera konvent och checklistor inför nästa event.":
    "Plan conventions and checklists for your next event.",
  "Föregående månad": "Previous month",
  Idag: "Today",
  "Nästa månad": "Next month",
  Mån: "Mon",
  Tis: "Tue",
  Ons: "Wed",
  Tor: "Thu",
  Fre: "Fri",
  Lör: "Sat",
  Sön: "Sun",
  "uppg.": "tasks",
  "Nytt event för dagen": "New event for this day",
  "Ta bort": "Delete",
  "Inga event": "No events",
  Checklista: "Checklist",
  "Inga uppgifter": "No tasks",
  "Lägg till uppgift": "Add task",
  "Kommande event": "Upcoming events",
  "Inga kommande event": "No upcoming events",
  Ny: "New",
  Pågår: "In progress",
  Klar: "Done",
  Arkiverad: "Archived",
  "Redigera commission": "Edit commission",
  "Ny commission": "New commission",
  Beställning: "Commission",
  "Pris (": "Price (",
  "Håll koll på specialbeställningar från idé till färdig produkt.":
    "Track commissions from idea to finished product.",
  "Aktiva beställningar": "Active commissions",
  "Ej arkiverade": "Not archived",
  Klara: "Completed",
  "Redo att arkiveras": "Ready to archive",
  Beställningsvärde: "Commission value",
  "Aktiva commissions": "Active commissions",
  "Aktiva (": "Active (",
  "Arkiverade (": "Archived (",
  Redigera: "Edit",
  "Ta bort beställningen?": "Delete this commission?",
  "Ingen beskrivning": "No description",
  "Status för": "Status for",
  "Arkivera beställning": "Archive commission",
  "Inga beställningar": "No commissions",
  "Ny försäljning": "New sale",
  "Öppna Inventory": "Open inventory",
  "Planera event": "Plan event",
  "Hej,": "Hi,",
  "Här är din kreativa arbetsyta.": "Here's your creative workspace.",
  "Anpassa arbetsytan": "Customise workspace",
  "Din överblick är tom": "Your overview is empty",
  "Aktivera funktioner och välj vilka kort som ska visas i Inställningar.":
    "Enable features and choose which cards to display in Settings.",
  "Butiksägaren kan välja vilka kort som ska visas.":
    "The shop owner can choose which cards to display.",
  "Anpassa överblick": "Customise overview",
  Lagervärde: "Inventory value",
  "st i lager": "in stock",
  "Kvar att tillverka": "Still to make",
  st: "pcs",
  "produkter med mål kvar": "products with outstanding goals",
  "Aktiv försäljning": "Active sales",
  "Ej arkiverad försäljning": "Unarchived sales",
  "i beställningsvärde": "in commission value",
  "Nästa event": "Next event",
  "Plats inte angiven": "Location not specified",
  "Planera inför eventet": "Prepare for the event",
  "Vad händer härnäst?": "What's next?",
  "Planera nästa konvent i kalendern.":
    "Plan your next convention in the calendar.",
  "Lägg till event": "Add event",
  "dag kvar": "day left",
  "dagar kvar": "days left",
  av: "of",
  klara: "done",
  "Inga uppgifter ännu": "No tasks yet",
  "Lägg till en packlista i kalendern.": "Add a packing list in the calendar.",
  Tillverkningsplan: "Production plan",
  "Ingen tillverkning kvar": "Nothing left to make",
  "Lägg till ett måltal på en lagerprodukt.":
    "Set a target quantity on an inventory product.",
  "Senaste konvent": "Recent conventions",
  Historik: "History",
  "Arkiverade intäkter är försäljningsvärde, inte vinst.":
    "Archived revenue is sales value, not profit.",
  "Ingen historik ännu": "No history yet",
  "Arkivera försäljningen efter ett konvent.":
    "Archive your sales after a convention.",
  "Tillbaka till historik": "Back to history",
  Försäljningsvärde: "Sales value",
  "Arkiverad försäljning": "Archived sales",
  "Sålda produkter": "Products sold",
  registreringar: "entries",
  "Registrerade på försäljningarna": "Recorded on sales",
  Försäljningsdetaljer: "Sales details",
  "Fördelning per maker": "Breakdown by maker",
  Betalsätt: "Payment methods",
  "Se tillbaka på försäljningen från tidigare konvent.":
    "Review sales from previous conventions.",
  "Sök konvent": "Search conventions",
  "sålda produkter": "products sold",
  "Inga konvent i historiken": "No conventions in history",
  "Arkivera en försäljning för att se den här.":
    "Archive your sales to see them here.",
  "Redigera produkt": "Edit product",
  "Ny lagerprodukt": "New inventory product",
  "Produktbild och tillverkningsmål är valfria.":
    "Product images and production goals are optional.",
  "Produktbild är valfri.": "Product image is optional.",
  Produktnamn: "Product name",
  "T.ex. Strawberry Sticker": "E.g. Strawberry Sticker",
  "Produktgrupp (valfritt)": "Product group (optional)",
  "Samma gruppnamn samlar varianter i inventory.":
    "Use the same group name to organise variants in inventory.",
  "T.ex. Garden friends": "E.g. Garden friends",
  Kategori: "Category",
  "Ingen kategori": "No category",
  "Ingen maker": "No maker",
  "Antal i lager": "Quantity in stock",
  "Sätt ett tillverkningsmål": "Set a production goal",
  "Önskat antal i lager": "Target stock quantity",
  "Spara produkt": "Save product",
  "Ta bort produkten?": "Delete this product?",
  "Produkter, varianter och tillverkningsmål.":
    "Products, variants and production goals.",
  "Produkter, varianter och lagersaldo.":
    "Products, variants and stock levels.",
  "Ny produkt": "New product",
  produkter: "products",
  "Pris × lagersaldo": "Price × stock quantity",
  "Utifrån era lagermål": "Based on your stock goals",
  "Sök produkter": "Search products",
  "Sök produkt eller grupp": "Search product or group",
  "Alla kategorier": "All categories",
  "Alla makers": "All makers",
  Lagerstatus: "Stock status",
  "Alla produkter": "All products",
  "Slut i lager": "Out of stock",
  "Finns i lager": "In stock",
  "I lager": "In stock",
  Minska: "Decrease",
  Öka: "Increase",
  "Inga produkter hittades": "No products found",
  "Ändra filter eller lägg till en ny produkt.":
    "Change the filters or add a new product.",
  Funktioner: "Features",
  Utseende: "Appearance",
  Sammanfattning: "Summary",
  "Ange ett butiksnamn.": "Enter a shop name.",
  "Steg i konfigureringen": "Setup steps",
  "Berätta om din butik": "Tell us about your shop",
  "Välj en mall så får du passande kategorier och rekommenderade funktioner.":
    "Choose a template for suggested categories and features.",
  Butiksnamn: "Shop name",
  "Min kreativa studio": "My creative studio",
  Valuta: "Currency",
  "Vad vill du arbeta med?": "What would you like to work with?",
  "Vi har föreslagit funktioner utifrån mallen. Ändra fritt, även efter att butiken skapats.":
    "We've suggested features based on your template. Change them freely, even after creating your shop.",
  "Tillverkningsmål kräver Inventory. Överblick och Inställningar finns alltid.":
    "Production goals require Inventory. Overview and Settings are always available.",
  "Gör arbetsytan till din egen": "Make the workspace your own",
  "Välj ett färgtema. Du kan lägga till din logga och anpassa temat senare.":
    "Choose a colour theme. You can add your logo and customise the theme later.",
  "Din arbetsyta är nästan klar": "Your workspace is almost ready",
  "Kontrollera dina val innan du skapar butiken.":
    "Review your choices before creating your shop.",
  "Aktiva funktioner": "Active features",
  "Inga extra funktioner valda.": "No extra features selected.",
  "Föreslagna produktkategorier": "Suggested product categories",
  "Inga förvalda kategorier.": "No preset categories.",
  "Butiken börjar utan exempelprodukter eller försäljningar. Alla val kan anpassas i Inställningar.":
    "Your shop starts without sample products or sales. All choices can be customised in Settings.",
  Tillbaka: "Back",
  "Skapa arbetsyta": "Create workspace",
  Fortsätt: "Continue",
  "Skapar…": "Creating…",
  "Skapa en ny butik": "Create a new shop",
  "Logga ut": "Sign out",
  "Skapa din arbetsyta": "Create your workspace",
  "Demoläge – data sparas tills servern startas om.":
    "Demo mode – data is retained until the server restarts.",
  Produkt: "Product",
  Antal: "Quantity",
  Belopp: "Amount",
  Åtgärd: "Action",
  Ångra: "Undo",
  "Välj från Inventory": "Choose from inventory",
  "Välj en produkt för att fylla i försäljningen.":
    "Choose a product to fill in the sale.",
  "i lager": "in stock",
  "Inga produkter i lager": "No products in stock",
  "Arkivera försäljning": "Archive sales",
  "Flyttar aktiva försäljningar till historiken. Lagersaldot ändras inte igen.":
    "Moves active sales to history. Stock levels are not changed again.",
  "Konvent eller tillfälle": "Convention or occasion",
  "försäljningar ·": "sales ·",
  Arkivera: "Archive",
  "Registrera köp och arkivera när ni är klara.":
    "Record sales and archive them when you're finished.",
  "Aktivera Historik för att visa arkiverade köp.":
    "Enable History to view archived sales.",
  "Ej arkiverat": "Not archived",
  "Anpassas i inställningar": "Customised in settings",
  "Aktivt konvent": "Active convention",
  "Inget aktivt konvent": "No active convention",
  "st kvar i lager": "left in stock",
  "Byt till fritext": "Switch to manual entry",
  "Skriv produktnamn": "Enter product name",
  "Registrera försäljning": "Record sale",
  "Sök försäljning": "Search sales",
  "Ångra försäljningen och återställ eventuellt lagersaldo?":
    "Undo the sale and restore stock if applicable?",
  Föregående: "Previous",
  Nästa: "Next",
  "Inga försäljningar": "No sales",
  "Registrera en produkt från formuläret.": "Record a sale using the form.",
  Betalningsöversikt: "Payment overview",
  "Ta bort alternativ": "Remove option",
  "Lägg till alternativ": "Add option",
  Inställningar: "Settings",
  "Gör arbetsytan till er egen butik.": "Make the workspace your own shop.",
  "Du är medlem. Endast butiksägaren kan ändra butikens inställningar.":
    "You are a member. Only the shop owner can change shop settings.",
  Inställningsavsnitt: "Settings sections",
  "Profil & utseende": "Profile & appearance",
  "Funktioner & överblick": "Features & overview",
  Anpassning: "Customisation",
  Butiksprofil: "Shop profile",
  "Startmall:": "Starting template:",
  "Butikslogga (valfritt)": "Shop logo (optional)",
  "Valutan är låst eftersom butiken har ekonomiska poster.":
    "Currency is locked because the shop has financial records.",
  Färgtema: "Colour theme",
  Förhandsvisning: "Preview",
  "Välj funktioner för hela butiken. Avstängda funktioner döljs och data finns kvar när du aktiverar dem igen.":
    "Choose features for the entire shop. Disabled features are hidden and their data is retained when you re-enable them.",
  "Tillverkningsmål kräver Inventory. Du kan fortfarande arkivera försäljning om Historik är avstängd, men behöver aktivera Historik för att se arkivet.":
    "Production goals require Inventory. You can still archive sales when History is disabled, but must enable History to view the archive.",
  "Välj vilka kort och sammanfattningar du vill se. Det påverkar inte vilka funktioner ni kan använda.":
    "Choose which cards and summaries to display. This does not affect which features you can use.",
  Kategorier: "Categories",
  "Ändra produktkategorier för er butik.":
    "Change product categories for your shop.",
  "Namn på säljare, kreatörer eller gemensamma makers.":
    "Names of sellers, creators or shared makers.",
  "De betalsätt ni tar emot under event.":
    "Payment methods you accept at events.",
  "Inställningarna har sparats.": "Settings saved.",
  "Spara inställningar": "Save settings",
  "Butikens medlemmar": "Shop members",
  "Testa samarbete genom att lägga till ett befintligt testkonto. Ingen e-post skickas.":
    "Try collaborating by adding an existing test account. No email is sent.",
  Demokonto: "Demo account",
  Ägare: "Owner",
  Medlem: "Member",
  "Ta bort medlemskapet?": "Remove this member?",
  "E-post för testkonto": "Test account email",
  "Lägg till medlem": "Add member",
  Överblick: "Overview",
  "Stäng meny": "Close menu",
  "Skapa butik": "Create shop",
  Huvudmeny: "Main menu",
  Demoläge: "Demo mode",
  "Data återställs vid serveromstart.": "Data resets when the server restarts.",
  Testkonto: "Test account",
  "Öppna meny": "Open menu",
  Butiksinställningar: "Shop settings",
  "Välj…": "Choose…",
  Stäng: "Close",
  Spara: "Save",
  Avbryt: "Cancel",
  "Ingen bild": "No image",
  "Produktbild (valfritt)": "Product image (optional)",
  "Ta bort bild": "Remove image",
  kvar: "left",
  "Målet nått": "Goal reached",
  Tillverkningsmål: "Production goals",
  "Aktivera modulen först": "Enable the feature first",
  "Vänta tills ändringen har sparats.": "Wait until the change has been saved.",
  "Stäng felmeddelande": "Close error message",
  "Kunde inte öppna arbetsytan": "Could not open the workspace",
  "Laddar arbetsytan…": "Loading workspace…",
  "Försök igen": "Try again",
  "Sparar…": "Saving…",
  Salvia: "Sage",
  Rosé: "Rose",
  Lavendel: "Lavender",
  Havsblå: "Ocean blue",
  Terrakotta: "Terracotta",
  "Registrera köp och arkivera konvent.":
    "Record sales and archive conventions.",
  "Planera hur många produkter du behöver tillverka.":
    "Plan how many products you need to make.",
  "Event, deadlines och checklistor.": "Events, deadlines and checklists.",
  "Hantera specialbeställningar.": "Manage commissions.",
  "Visa arkiverade försäljningar.": "View archived sales.",
  "Kvar att tillverka och tillverkningsplan":
    "Still to make and production plan",
  "Prints, stickers och merchandise på konvent.":
    "Prints, stickers and merchandise at conventions.",
  Övrigt: "Other",
  "Hantverk, marknader och handgjorda kollektioner.":
    "Crafts, markets and handmade collections.",
  Smycken: "Jewellery",
  Textil: "Textiles",
  Dekoration: "Decor",
  Accessoarer: "Accessories",
  "Illustrationer och kreativa uppdrag på beställning.":
    "Illustrations and creative work on commission.",
  Digitalt: "Digital",
  Traditionellt: "Traditional",
  Specialbeställningar: "Custom orders",
  "Egen arbetsyta": "Custom workspace",
  "Börja tomt och välj funktioner själv.":
    "Start from scratch and choose your own features.",
  Kort: "Card",
  Kontant: "Cash",
  "Illustrationer och små pappersskatter":
    "Illustrations and little paper treasures",
  "Små handgjorda skatter till Artist Alley":
    "Little handmade treasures for Artist Alley",
  "Artist Alley – Vårmarknad": "Artist Alley – Spring Market",
  "Bord, display och nya produkter.": "Table, display and new products.",
  Sommarcon: "Summer Con",
  "Förbered sortimentet.": "Prepare the product range.",
  "Packa produkter": "Pack products",
  "Skriv ut prislappar": "Print price labels",
  "Kontrollera betalningar": "Check payments",
  "Personlig illustration": "Personal illustration",
  "Specialbeställd kanin": "Custom bunny",
  "Pastelltoner, enligt önskemål.": "Pastel colours, as requested.",
  "Matchande nyckelringar": "Matching keychains",
  "Två stycken.": "Two pieces.",
  Vintermarknaden: "Winter Market",
  Okänd: "Unknown",
  // Felmeddelanden från klient och API.
  "Ange ett giltigt pris.": "Enter a valid price.",
  "Priset är för högt.": "The price is too high.",
  "Ange ett giltigt heltal.": "Enter a valid whole number.",
  "Antalet är ogiltigt.": "The quantity is invalid.",
  "Välj JPG, PNG eller WebP (max 1 MB).":
    "Choose a JPG, PNG or WebP image (max 1 MB).",
  "Kunde inte nå API:t.": "Could not reach the API.",
  "Välj ett giltigt datum.": "Choose a valid date.",
  "Välj en PNG-, JPG- eller WebP-bild på högst 1 MB.":
    "Choose a PNG, JPG or WebP image up to 1 MB.",
  "Posten finns inte.": "The item does not exist.",
  "Ogiltiga funktionsinställningar.": "Invalid feature settings.",
  "Tillverkningsmål kräver Inventory.": "Production goals require Inventory.",
  "Välj en giltig butiksmall.": "Choose a valid shop template.",
  "Ange en giltig e-postadress.": "Enter a valid email address.",
  "Lösenordet behöver vara 8–128 tecken.": "Password must be 8–128 characters.",
  "E-postadressen används redan.": "The email address is already in use.",
  "Kontrollera valuta och tema.": "Check the currency and theme.",
  "Fel e-postadress eller lösenord.": "Incorrect email or password.",
  "Logga in igen.": "Please sign in again.",
  "Butiken finns inte eller är inte tillgänglig.":
    "The shop does not exist or is unavailable.",
  "Testkontot finns inte. Be personen skapa ett konto först.":
    "The test account does not exist. Ask the person to create an account first.",
  "Personen tillhör redan butiken.": "This person already belongs to the shop.",
  "Tillverkningsmål är avstängt.": "Production goals are disabled.",
  "Inventory är avstängt.": "Inventory is disabled.",
  "Det finns inte tillräckligt i lager.": "There is not enough stock.",
  "Kontrollera tema och valuta.": "Check the theme and currency.",
  "Valutan kan inte ändras när butiken har sparade produkter eller försäljningar.":
    "Currency cannot be changed when the shop has saved products or sales.",
  "Inställningslistan är ogiltig.": "The settings list is invalid.",
  "Ogiltigt alternativ.": "Invalid option.",
  "Namnen måste vara unika.": "Names must be unique.",
  "Flytta produkter från kategorin innan du tar bort den.":
    "Move products out of the category before removing it.",
  "Byt maker på berörda produkter först.":
    "Change the maker of affected products first.",
  "Byt maker på tilldelade uppgifter och commissions först.":
    "Change the maker on assigned tasks and commissions first.",
  "Endast butiksägaren kan ändra inställningar.":
    "Only the shop owner can change settings.",
  "Medlemmen kan inte tas bort.": "The member cannot be removed.",
  "Funktionen är avstängd.": "The feature is disabled.",
  "Lagersaldot har ändrats. Öppna produkten igen.":
    "Stock levels have changed. Open the product again.",
  "Arkivera eller ångra aktiva försäljningar för produkten först.":
    "Archive or undo active sales for the product first.",
  "Arkivera den aktiva försäljningen innan du byter konvent.":
    "Archive active sales before switching conventions.",
  "Det finns inga försäljningar att arkivera.":
    "There are no sales to archive.",
  "Avsluta den aktiva försäljningen först.": "Finish active sales first.",
  "Ogiltig uppgift.": "Invalid task.",
  "Ogiltig status.": "Invalid status.",
  "Markera beställningen som klar först.": "Mark the commission as done first.",
  "Något gick fel i servern.": "Something went wrong on the server.",
  "API-routen finns inte.": "The API route does not exist.",
  "Ogiltigt språk.": "Invalid language.",
  Pris: "Price",
  Produktgrupp: "Product group",
  kategori: "category",
  betalsätt: "payment method",
  Ändring: "Change",
  "Nytt lagerantal": "New stock quantity",
  "Återställt lagersaldo": "Restored stock quantity",
  Eventnamn: "Event name",
  Uppgift: "Task",
  "Failed to fetch": "Could not reach the API.",

  // Convention & Finance
  Ekonomi: "Finance",
  Statistik: "Analytics",
  "Konventbudget, utgifter och resultat.":
    "Convention budgets, expenses and results.",
  "Analysera försäljning per produkt, maker och konvent.":
    "Analyse sales by product, maker and convention.",
  "Ekonomisk överblick": "Financial overview",
  Försäljningsstatistik: "Sales analytics",
  "Öppna ekonomi": "Open finance",
  "Öppna statistik": "Open analytics",
  Bordshyra: "Table fee",
  Material: "Materials",
  Transport: "Travel",
  Boende: "Accommodation",
  Förpackning: "Packaging",
  Avgifter: "Fees",
  Marknadsföring: "Marketing",
  Konventfilter: "Convention filter",
  "Alla konvent och övrigt": "All conventions and other sales",
  "Utan konvent": "No convention",
  "Ingen data ännu": "No data yet",
  "Redigera budget": "Edit budget",
  "Ingen budget satt": "No budget set",
  "Sätt budget": "Set budget",
  "Använd budget": "Budget used",
  "Över budget med": "Over budget by",
  "Budget kvar": "Budget remaining",
  "Redigera utgift": "Edit expense",
  "Ny utgift": "New expense",
  "Beloppet måste vara större än noll.": "Amount must be greater than zero.",
  Utgift: "Expense",
  "T.ex. bordshyra": "E.g. table fee",
  "Koppla till konvent": "Link to convention",
  "Anteckning (valfritt)": "Note (optional)",
  Anteckning: "Note",
  "Spara utgift": "Save expense",
  Konventbudget: "Convention budget",
  Budget: "Budget",
  "Lämna tomt för att rensa budgeten. Noll är också en giltig budget.":
    "Leave blank to clear the budget. Zero is also a valid budget.",
  "Spara budget": "Save budget",
  "Planera konventbudgetar och håll koll på dina faktiska utgifter.":
    "Plan convention budgets and track your actual expenses.",
  "Aktiv och arkiverad försäljning": "Active and archived sales",
  "Registrerade utgifter": "Recorded expenses",
  utgifter: "expenses",
  "Resultat efter utgifter": "Result after expenses",
  "Försäljningsvärde minus registrerade utgifter":
    "Sales value minus recorded expenses",
  "Resultatet är en enkel summering av registrerade försäljningar och utgifter, inte bokförd vinst. Moms, skatt och oregistrerade kostnader är inte automatiskt beräknade. Commissions ingår inte.":
    "This result is a simple total of recorded sales and expenses, not accounting profit. VAT, tax and unrecorded costs are not calculated automatically. Commissions are excluded.",
  Konventbudgetar: "Convention budgets",
  "Visa alla": "View all",
  "Budgetar hör till konvent": "Budgets belong to conventions",
  "Välj ett konvent för att jämföra budget och utgifter.":
    "Choose a convention to compare budget and expenses.",
  "Inga konvent ännu": "No conventions yet",
  "Skapa ett event i kalendern för att lägga till en budget.":
    "Create an event in the calendar to add a budget.",
  "Utgifter per kategori": "Expenses by category",
  "Inga registrerade utgifter": "No recorded expenses",
  Utgifter: "Expenses",
  "Sök utgift": "Search expenses",
  Konvent: "Convention",
  "Ta bort utgiften?": "Delete this expense?",
  "Inga utgifter hittades": "No expenses found",
  "Registrera en utgift eller ändra filtret.":
    "Record an expense or change the filter.",
  "Se vilka produkter, konvent och betalsätt som står för din försäljning.":
    "See which products, conventions and payment methods contribute to your sales.",
  "Från datum": "From date",
  "Till datum": "To date",
  "Rensa filter": "Clear filters",
  "Startdatum får inte vara efter slutdatum.":
    "Start date must not be after end date.",
  "Totalt antal produkter": "Total product quantity",
  "Registrerade försäljningar": "Recorded sales",
  "Antal försäljningsposter": "Number of sales entries",
  "Snitt per försäljningspost": "Average per sales entry",
  "Inte per kund eller order": "Not per customer or order",
  "Försäljning per månad": "Sales by month",
  "Bästsäljande produkter": "Top-selling products",
  "Visar de tio produkterna med högst försäljningsvärde.":
    "Showing the ten products with the highest sales value.",
  "Försäljning per konvent": "Sales by convention",
  "Statistiken visar registrerade försäljningar, inte vinst eller commissions. Arkiverad försäljning räknas bara en gång.":
    "Analytics show recorded sales, not profit or commissions. Archived sales are counted only once.",
  "Resultatet visar registrerade belopp, inte bokförd vinst.":
    "The result shows recorded amounts, not accounting profit.",
  "Kopplingen används för konventets budget och statistik.":
    "This link is used for the convention's budget and analytics.",
  "Arkivet måste kopplas till det aktiva konventet.":
    "The archive must be linked to the active convention.",
  "Konventet har budget, utgifter eller arkiverad försäljning kopplad till sig.":
    "The convention has a budget, expenses or archived sales linked to it.",
  "Välj en giltig utgiftskategori.": "Choose a valid expense category.",
  "Valutan kan inte ändras när butiken har ekonomiska poster.":
    "Currency cannot be changed while the shop has financial records.",

  "Exportera CSV": "Export CSV",
  Styckepris: "Unit price",
  "Redigera event": "Edit event",

  // Abonnemang
  Abonnemang: "Subscription",
  "Hantera abonnemang": "Manage subscription",
  "Arbetsytan är skrivskyddad": "Workspace is read-only",
  "Din provperiod eller ditt abonnemang har gått ut. Du kan fortfarande visa och exportera dina uppgifter.":
    "Your trial or subscription has ended. You can still view and export your data.",
  "Butiksägarens abonnemang har gått ut. Kontakta ägaren för att återställa skrivåtkomsten.":
    "The shop owner's subscription has ended. Contact the owner to restore write access.",
  "Provperioden eller abonnemanget har gått ut. Arbetsytan är skrivskyddad.":
    "Your trial or subscription has ended. The workspace is read-only.",
  "Butikens ägare finns inte.": "The shop owner was not found.",
  "Ogiltig abonnemangsåtgärd.": "Invalid subscription action.",
  "Ett enkelt abonnemang för dina egna butiker.":
    "One simple subscription for your own shops.",
  "Till arbetsytan": "Back to workspace",
  "Aktivt demoabonnemang": "Active demo subscription",
  Provperiod: "Free trial",
  "Åtkomst har gått ut": "Access has expired",
  månad: "month",
  "30 dagar gratis, därefter ett månadsabonnemang. Inga betalningar genomförs i den här demonstrationen.":
    "30 days free, then a monthly subscription. No payments are processed in this demo.",
  "Provperioden slutar": "Trial ends",
  "Åtkomst till": "Access until",
  "Dagar kvar": "Days remaining",
  "Alla dina egna butiker": "All your own shops",
  "Försäljning och inventory": "Sales and inventory",
  "Planering, commissions och statistik": "Planning, commissions and analytics",
  "Anpassningsbar arbetsyta och team": "Customisable workspace and team",
  "Avsluta demoabonnemanget vid periodens slut?":
    "Cancel the demo subscription at the end of the period?",
  "Avslutas vid periodens slut. Du behåller åtkomsten tills dess.":
    "Ends at the close of the period. You keep access until then.",
  "Återaktivera demoabonnemang": "Reactivate demo subscription",
  "Avsluta demoabonnemang": "Cancel demo subscription",
  "Aktivera demoabonnemang": "Activate demo subscription",
  "Ingen debitering, inget kortnummer och ingen automatisk förnyelse i demoläget.":
    "No charge, card details or automatic renewal in demo mode.",
  "Abonnemanget har uppdaterats.": "Subscription updated.",
  "Testa betalväggen": "Test the paywall",
  "Simulera en utgången provperiod utan att radera butikens data. Återställ när du är klar.":
    "Simulate an expired trial without deleting shop data. Reset when you are done.",
  "Simulera utgången provperiod": "Simulate expired trial",
  "Återställ provperiod": "Reset trial",
  "30 dagar gratis, sedan 49 kr/mån. Demoversionen tar inte betalt.":
    "30 days free, then SEK 49 per month. The demo does not charge.",

  // Convention toolkit
  "CSV-verktyg": "CSV tools",
  "Exportera kö": "Export queue",
  "Visa varukorg": "View cart",
  Snabbkassa: "Quick checkout",
  "Vanlig försäljning": "Standard sales",
  "Väntande synkning": "Pending sync",
  "Offline – snabbkassan fungerar lokalt":
    "Offline – quick checkout saves locally",
  "Köp i kön finns på den här enheten tills servern har bekräftat dem. Arkivera först när kön är tom.":
    "Queued purchases stay on this device until the server confirms them. Archive only when the queue is empty.",
  "Synkar…": "Syncing…",
  "Synka köp": "Sync purchases",
  "Ta bort från kön": "Remove from queue",
  "Ta bort köposten lokalt? Kontrollera först om köpet redan finns på servern. Detta ångrar inte en sparad försäljning.":
    "Remove the local queue entry? First check whether the purchase is already on the server. This does not undo a saved sale.",
  "Välj produkter": "Choose products",
  Varukorg: "Cart",
  "Varukorgen är tom": "Your cart is empty",
  "Tryck på en produkt för att lägga till den.": "Tap a product to add it.",
  Totalt: "Total",
  "Köpet sparas på enheten och synkas när nätet är tillbaka.":
    "The purchase is saved on this device and will sync when the connection returns.",
  "Köpet registrerades i snabbkassan.": "Purchase recorded in quick checkout.",
  "Bekräfta köp": "Confirm purchase",
  "Registrerar försäljningen – tar inte emot eller verifierar betalning.":
    "Records the sale – does not process or verify payment.",
  "Kontrollera pris, maker och tillgängligt lagersaldo.":
    "Check the price, maker and available stock.",
  "Kön kunde inte läsas.": "The queue could not be read.",
  "Kön kunde inte läsas. Kontrollera webbläsarens lagring.":
    "The queue could not be read. Check your browser storage.",
  "Synkningen misslyckades. Köpen finns kvar på den här enheten.":
    "Sync failed. Purchases remain on this device.",
  "Synka väntande köp innan du registrerar fler.":
    "Sync pending purchases before recording more.",
  "Köpet kunde inte sparas lokalt. Varukorgen behålls.":
    "The purchase could not be stored locally. Your cart has been kept.",
  "Ogiltig varukorg.": "Invalid cart.",
  "Försäljnings-ID har redan använts.": "The sale ID has already been used.",
  "Konventet eller valutan har ändrats. Kontrollera den väntande försäljningen.":
    "The convention or currency has changed. Check the pending purchase.",
  "Ogiltig försäljningstid.": "Invalid sale time.",
  "Välj en lagerprodukt.": "Choose an inventory product.",
  "Importera CSV": "Import CSV",
  "Importera produkter": "Import products",
  "Lägg till produkter från en CSV-fil. Befintliga produkter skrivs aldrig över.":
    "Add products from a CSV file. Existing products are never overwritten.",
  "Spara ditt kalkylblad från Excel eller Google Sheets som CSV (UTF-8). Ange namn, pris och antal. Grupp, kategori, maker och tillverkningsmål är valfria.":
    "Save your Excel or Google Sheets spreadsheet as CSV (UTF-8). Enter name, price and quantity. Group, category, maker and production goal are optional.",
  "Ladda ned CSV-mall": "Download CSV template",
  "Välj CSV-fil": "Choose CSV file",
  "Max 500 produkter och 500 KB. Priser anges i butikens valuta:":
    "Up to 500 products and 500 KB. Prices use the shop currency:",
  Förhandsgranskning: "Preview",
  "Rätta felen i filen och ladda upp den igen.":
    "Fix the errors in the file and upload it again.",
  Rad: "Row",
  "Visar de första 20 felen.": "Showing the first 20 errors.",
  "Förhandsgranskningen visar de första 30 produkterna. Alla giltiga rader importeras.":
    "The preview shows the first 30 products. All valid rows will be imported.",
  "CSV-filen får vara högst 500 KB.": "The CSV file must be at most 500 KB.",
  "CSV-filen kunde inte läsas.": "The CSV file could not be read.",
  "Importera högst 500 produkter åt gången.":
    "Import at most 500 products at a time.",
  "CSV-formatet är ogiltigt.": "Invalid CSV format.",
  "CSV-filen behöver rubrikerna produktnamn, pris och antal samt minst en produkt.":
    "The CSV file needs product name, price and quantity headers and at least one product.",
  "Raden har fel antal kolumner.": "The row has the wrong number of columns.",
  "Produktnamn eller grupp är ogiltig.": "Invalid product name or group.",
  "Kategorin finns inte. Skapa den i inställningar först.":
    "The category does not exist. Create it in settings first.",
  "Makern finns inte. Skapa den i inställningar först.":
    "The maker does not exist. Create it in settings first.",
  "Produkten finns redan i butiken eller i filen.":
    "The product already exists in the shop or the file.",
  "CSV-filen innehåller fel. Kontrollera förhandsgranskningen.":
    "The CSV file contains errors. Check the preview.",

  // Editable Overview
  "Redigera widgets": "Edit widgets",
  "Anpassa din överblick": "Customise your overview",
  "Dra ett kort dit du vill ha det och släpp. På mobil drar du i rubriken. Du kan också använda pilarna.":
    "Drag a widget where you want it and drop it. On mobile, drag from the heading. You can also use the arrows.",
  "Återställ standard": "Reset defaults",
  "Spara layout": "Save layout",
  "Widgetlayouten har sparats.": "Widget layout saved.",
  "Lägg till widgets": "Add widgets",
  "Aktivera en funktion i Inställningar för att få fler widgets.":
    "Enable a feature in Settings to get more widgets.",
  "Lägg till widgets från listan ovan.": "Add widgets from the list above.",
  "Välj vilka widgets du vill se. Avstängda funktioner aktiveras i Inställningar.":
    "Choose which widgets you want to see. Enable disabled features in Settings.",
  "Dra för att flytta widget": "Drag to move widget",
  "Dölj widget": "Hide widget",
  "Flytta tidigare": "Move earlier",
  "Flytta senare": "Move later",
  Storlek: "Size",
  Liten: "Small",
  Mellan: "Medium",
  "Hel bredd": "Full width",
  "Ogiltig widgetlayout.": "Invalid widget layout.",
};

// Bevara blanksteg runt textfragment (t.ex. antal + " st").
export function translate(language, value) {
  if (typeof value !== "string") return value;
  const key = value.trim();
  if (!key) return value;
  if (language === "sv")
    return key === "Failed to fetch" ? "Kunde inte nå API:t." : value;
  let result = Object.hasOwn(english, key) ? english[key] : key;
  // Valideringsfel innehåller ibland ett fältnamn (t.ex. "Pris är ogiltigt.").
  if (key.endsWith(" är ogiltigt.") && !Object.hasOwn(english, key)) {
    const field = key.slice(0, -" är ogiltigt.".length);
    result = translate(language, field) + " is invalid.";
  } else if (
    key.startsWith("Välj ") &&
    key.endsWith(".") &&
    !Object.hasOwn(english, key)
  ) {
    result = "Choose " + translate(language, key.slice(5, -1)) + ".";
  }
  return (
    value.slice(0, value.length - value.trimStart().length) +
    result +
    value.slice(value.trimEnd().length)
  );
}
