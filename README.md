<p align="center">
  <img src="assets/icon.png" width="112" alt="Money icon">
</p>

<h1 align="center">Money</h1>

<p align="center">
  Reads your bank statements, bills and payslips on your own PC, sorts every expense and shows where the money goes.<br>
  <a href="#english">English</a> · <a href="#italiano">Italiano</a> · <a href="https://davide-mariotti.github.io/apps/money">Website</a>
</p>

<p align="center">
  <a href="https://ko-fi.com/Z0X32ATNHL"><img src="https://ko-fi.com/img/githubbutton_sm.svg" alt="Buy me a coffee on Ko-fi"></a>
</p>

<p align="center">
  <img src="docs/screenshots/overview.webp" width="760" alt="Money's overview: spending, income and savings of the month, the last 12 months as a chart, where the money goes by category">
</p>
<p align="center">
  <img src="docs/screenshots/category.webp" width="375" alt="One category in Money: total, month by month, subcategories, movements and merchants"> <img src="docs/screenshots/bills.webp" width="375" alt="Home and bills in Money: utilities month by month, consumption and the real price per kWh, Smc and cubic metre">
</p>

---

## English

### What it does

- Reads the documents your bank and your suppliers already give you: Nexi credit card statements, Crédit Agricole account statements and CSV lists, Hype, Revolut and PayPal exports, Eni Plenitude electricity and gas bills, Acque SpA water bills, Zucchetti payslips.
- Checks every file against the totals printed on it. If the movements don't add up to the total, or the closing balance doesn't follow from the opening one, the file is not imported and Money says why.
- Recognises each document by its content, renames it, compresses it and files it in the right folder (`carta/2026-01_nexi.pdf`, `bollette/2026-09_luce.pdf`). Importing the same file twice changes nothing.
- Sorts every movement into categories on three levels (Home › Utilities › Electricity). You pick the category of an unknown merchant once: it becomes a rule, and the same merchant is sorted by itself from then on.
- Shows the month against the 12 before it, where the money goes, where you're spending more than usual, your subscriptions, budgets and a savings goal. Then comparisons by month, quarter and year, home and bills (consumption and the real price per kWh, Smc and cubic metre), car, salary (raises, taxes, holidays, severance pay), mortgage, tags for things like a trip, and an estimate of the deductions for the Italian tax return.
- Counts nothing twice: the card's monthly debit on the account, top-ups between your own accounts and the capital of a mortgage are kept out of spending.

### What it doesn't do

- It doesn't connect to your bank. No credentials, no open banking: you download the statements, Money reads them.
- It doesn't send your data anywhere. No cloud, no account, no telemetry, and no server either: the window calls Python directly, inside the app, without opening a single port. The one exception is optional and yours: `drive.py` copies the PDFs and a backup to your own Google Drive and can fetch bill attachments from your Gmail, with your own Google client, only if you set it up.
- It doesn't read every bank in the world: only the formats above, for now. A new one is a reader function in `money.py`, checked against the totals the document prints.
- It isn't in English yet: the interface speaks Italian.
- It doesn't give financial advice. It tells you where the money went; getting it back is up to you.

### Download

- **[Money.exe](https://github.com/davide-mariotti/Money/releases/latest/download/Money.exe)**: the app, Windows 10 or 11, 64-bit. Nothing to install: double-click it and its window opens. Your data goes in `%LOCALAPPDATA%\Money`.
- **[Money-portable.zip](https://github.com/davide-mariotti/Money/releases/latest/download/Money-portable.zip)**: the same exe with a `Money.ini` next to it: the data stays in a `data` folder beside the exe (a USB stick, a synced folder).

The exe isn't signed: the first time Windows SmartScreen may complain, *More info* → *Run anyway*. The window is WebView2, already part of Windows 11 and of an up-to-date Windows 10.

### How to use it

1. Drag the PDFs and CSV files onto the window, or click the box in **Importa** to pick them. Money reads, checks and files a copy: your files stay where they are. Files put by hand in the `nuovi` folder of the data are read at every start. Money starts from 1 January 2020.
2. **Da categorizzare**: one row per unknown merchant. Pick a category: it becomes a rule. Shorten the rule to make it broader (`coffeevending` instead of `abcdefghijcoffeevendingcity`).
3. **Panoramica**: at the top, what is still to load to cover last month (card statement, account and PayPal movements, payslip, a bill that should have arrived), then the month you pick against the 12 before, where the money goes (click a category to go down a level), where you can cut back, budgets, the savings goal. **Confronti**, **Casa e bollette**, **Auto**, **Stipendio**, **Mutuo**, **Etichette**, **Detrazioni 730**: one page each.
4. **Movimenti**: search, filter, fix the category of one movement (rules leave it alone from then on), add a tag. **Categorie e regole**: categories, their icons ([Material Symbols](https://fonts.google.com/icons) names) and the rules.

Your data lives in one folder (the SQLite database `money.db` and the filed PDFs): `%LOCALAPPDATA%\Money` for the exe, next to it for the portable one, `data/` (ignored by git) from the source code. The environment variable `MONEY_DATA` points both at a folder of your choice. Copy that folder to keep a backup; **Importa** opens it.

### How it works

1. Each reader in `money.py` recognises its document from the text, pulls out the movements and verifies them against what the document prints: the statement's total, the balances, the bill's total and consumption, the payslip's net pay.
2. Movements go into SQLite with an id made of account, date, description and amount, so importing again, or two statements that overlap, never duplicates.
3. Categories come from rules: the merchant's name, cleaned of codes and numbers (`AmazonNu7yy7tt4Luxembourg` becomes `amazonluxembourg`), contains the rule; the longest rule wins. Rules starting with `#` look at the original text, for customer codes and policy numbers.
4. The window is WebView2 through [pywebview](https://pywebview.flowrl.com). Each page is built in Python from the database every time it changes and drawn with Plotly; the window asks for it through pywebview's bridge, a direct call inside the same process: no web server, no port, no browser. A mortgage instalment is split into interest (spending) and capital (savings) on the fly; the database keeps the real line.

### Build from source

```cmd
.venv\Scripts\python test_money.py
```

checks the readers and the rules on synthetic documents, never on real statements, and that every page builds on an empty database. From the source code (Python 3.12+): `Money.bat` creates `.venv` the first time and opens the window on `data/`; `build.bat` makes `dist\Money.exe` and `dist\Money-portable.zip` (PyInstaller). The icons come from `assets/make-icons.py`.

### Support

If Money found the subscription you'd forgotten about, you can [buy me a coffee on Ko-fi](https://ko-fi.com/Z0X32ATNHL). That's how the next app gets written.

### License

[MIT](LICENSE). The libraries keep their own licenses: pandas (BSD-3-Clause), Plotly and pdfplumber (MIT), pikepdf (MPL-2.0), pywebview (BSD-3-Clause); the Inter font is under the SIL Open Font License, the Material Symbols icons under Apache-2.0.

---

## Italiano

### Cosa fa

- Legge i documenti che la banca e i fornitori ti danno già: estratti della carta Nexi, estratti e liste CSV del conto Crédit Agricole, export di Hype, Revolut e PayPal, bollette luce e gas Eni Plenitude, bollette dell'acqua di Acque SpA, buste paga Zucchetti.
- Controlla ogni file sui totali stampati. Se i movimenti non fanno il totale, o il saldo finale non torna da quello iniziale, il file non entra e Money ti dice perché.
- Riconosce ogni documento dal contenuto, lo rinomina, lo comprime e lo archivia nella cartella giusta (`carta/2026-01_nexi.pdf`, `bollette/2026-09_luce.pdf`). Importare due volte lo stesso file non cambia niente.
- Smista ogni movimento in categorie su tre livelli (Casa › Utenze › Luce). La categoria di un esercente sconosciuto la scegli una volta: diventa una regola, e da lì in poi quell'esercente si smista da solo.
- Ti fa vedere il mese contro i 12 prima, dove vanno i soldi, dove stai spendendo più del solito, gli abbonamenti, i budget e un obiettivo di risparmio. Poi i confronti per mese, trimestre e anno, casa e bollette (consumi e prezzo vero per kWh, Smc e metro cubo), auto, stipendio (aumenti, tasse, ferie, TFR), mutuo, etichette per cose come un viaggio, e una stima delle detrazioni per il 730.
- Non conta niente due volte: l'addebito mensile della carta sul conto, le ricariche tra i tuoi conti e il capitale del mutuo restano fuori dalle spese.

### Cosa non fa

- Non si collega alla banca. Niente credenziali, niente open banking: gli estratti li scarichi tu, Money li legge.
- Non manda i tuoi dati da nessuna parte. Niente cloud, niente account, niente telemetria, e nemmeno un server: la finestra chiama Python direttamente, dentro l'app, senza aprire nessuna porta. L'unica eccezione è facoltativa e tua: `drive.py` copia i PDF e un backup sul tuo Google Drive e può prendere gli allegati delle bollette da Gmail, con il tuo client Google, solo se lo configuri.
- Non legge tutte le banche del mondo: per ora i formati qui sopra. Uno nuovo è una funzione di lettura in `money.py`, controllata sui totali che il documento stampa.
- Non parla ancora inglese: l'interfaccia è in italiano.
- Non dà consigli finanziari. Ti dice dove sono finiti i soldi; riprenderli tocca a te.

### Scaricarlo

- **[Money.exe](https://github.com/davide-mariotti/Money/releases/latest/download/Money.exe)**: l'app, Windows 10 o 11 a 64 bit. Niente da installare: doppio clic e si apre la sua finestra. I dati vanno in `%LOCALAPPDATA%\Money`.
- **[Money-portable.zip](https://github.com/davide-mariotti/Money/releases/latest/download/Money-portable.zip)**: lo stesso exe con un `Money.ini` accanto: i dati restano in una cartella `data` vicino all'exe (una chiavetta, una cartella sincronizzata).

L'exe non è firmato: la prima volta Windows SmartScreen può lamentarsi, *Ulteriori informazioni* → *Esegui comunque*. La finestra è WebView2, già dentro Windows 11 e Windows 10 aggiornato.

### Come si usa

1. Trascina i PDF e i CSV sulla finestra, o clicca il riquadro in **Importa** per sceglierli. Money legge, controlla e archivia una copia: i tuoi file restano dove sono. I file messi a mano nella cartella `nuovi` dei dati vengono letti a ogni avvio. Money parte dal 1° gennaio 2020.
2. **Da categorizzare**: una riga per ogni esercente sconosciuto. Scegli una categoria: diventa una regola. Accorcia la regola per renderla più generica (`coffeevending` invece di `abcdefghijcoffeevendingcitta`).
3. **Panoramica**: in alto, cosa manca da caricare per coprire il mese scorso (estratto della carta, movimenti del conto e di PayPal, busta paga, una bolletta che doveva arrivare), poi il mese che scegli contro i 12 prima, dove vanno i soldi (clic su una categoria per scendere di livello), dove puoi limitarti, i budget, l'obiettivo di risparmio. **Confronti**, **Casa e bollette**, **Auto**, **Stipendio**, **Mutuo**, **Etichette**, **Detrazioni 730**: una pagina ciascuno.
4. **Movimenti**: cerca, filtra, correggi la categoria di un singolo movimento (le regole poi non lo toccano più), aggiungi un'etichetta. **Categorie e regole**: categorie, icone (nomi di [Material Symbols](https://fonts.google.com/icons)) e regole.

I tuoi dati stanno in una cartella (il database SQLite `money.db` e i PDF archiviati): `%LOCALAPPDATA%\Money` per l'exe, accanto all'exe per quello portatile, `data/` (che git ignora) dal codice sorgente. La variabile d'ambiente `MONEY_DATA` li porta tutti e due su una cartella a scelta. Per un backup copia quella cartella; **Importa** la apre.

### Come funziona

1. Ogni funzione di lettura in `money.py` riconosce il suo documento dal testo, ne tira fuori i movimenti e li verifica su quello che il documento stampa: il totale dell'estratto, i saldi, il totale e i consumi della bolletta, il netto della busta paga.
2. I movimenti finiscono in SQLite con un identificativo fatto di conto, data, descrizione e importo, quindi reimportare, o due estratti che si sovrappongono, non duplica mai.
3. Le categorie vengono dalle regole: il nome dell'esercente, ripulito da codici e numeri (`AmazonNu7yy7tt4Luxembourg` diventa `amazonluxembourg`), contiene la regola; vince la regola più lunga. Le regole che iniziano con `#` guardano il testo originale, per codici cliente e numeri di polizza.
4. La finestra è WebView2 tramite [pywebview](https://pywebview.flowrl.com). Ogni pagina è costruita in Python dal database a ogni cambiamento e disegnata con Plotly; la finestra la chiede col ponte di pywebview, una chiamata diretta dentro lo stesso processo: niente server web, niente porte, niente browser. Una rata del mutuo viene divisa al volo in interessi (spesa) e capitale (risparmio); nel database resta la riga vera.

### Compilarlo

```cmd
.venv\Scripts\python test_money.py
```

controlla le funzioni di lettura e le regole su documenti sintetici, mai su estratti veri, e che ogni pagina si costruisca su un database vuoto. Dal codice sorgente (Python 3.12+): `Money.bat` crea `.venv` la prima volta e apre la finestra su `data/`; `build.bat` crea `dist\Money.exe` e `dist\Money-portable.zip` (PyInstaller). Le icone le genera `assets/make-icons.py`.

### Supporto

Se Money ti ha fatto ritrovare l'abbonamento di cui ti eri dimenticato, puoi [offrirmi un caffè su Ko-fi](https://ko-fi.com/Z0X32ATNHL). È così che nasce la prossima app.

### Licenza

[MIT](LICENSE). Le librerie hanno le loro licenze: pandas (BSD-3-Clause), Plotly e pdfplumber (MIT), pikepdf (MPL-2.0), pywebview (BSD-3-Clause); il font Inter è sotto SIL Open Font License, le icone Material Symbols sotto Apache-2.0.
