# MjukiTag v3.4.0

Av Mjuki&Co – Tag whatever matters. Tidligere Kabelkort Designer.

En nettapp for å designe, skrive ut og organisere kabelmerker og parametriske 3D-printede holdere. Primært laget for Google Pixel / Android i Chrome, Canal Toys CLK017 (X6h-FEDF) og Bambu Lab A1.

- [Webapp](https://sjipo.github.io/MjukiTag/)
- [Kildekode](https://github.com/sjipo/MjukiTag)

## Bruk

- Design: velg ikon, tekst, skillelinjer, etikettmål og beskyttede marger. Målene på skjermen er faktiske beregnede mål etter skriverkalibrering. Bredde-/lengdefeltene angir nominelle mål. Bruk Tilpass innhold for automatisk lengde og lesbar teksttilpasning.
- AI-import: Kopier AI-prompt, åpne ChatGPT eller Gemini, identifiser kabelen der, be om «Lag etikett» og lim inn tekstblokken. Ingen AI-API, backend eller nøkkel. Kontroller alltid identifikasjonen.
- 3D: velg holderparametere, én modell, flere like eller blandet byggeplate. Last ned 3MF for valgt plate eller ZIP med en 3MF per plate. 3MF er geometri, ikke en ferdig Bambu Studio-profil eller G-code.
- Skriver: koble til riktig BLE-enhet i Chrome. Angi antall, kalibrering og skriverinnstillinger. Fysisk skrivertest kreves; programmet rapporterer at data er sendt, ikke at skriveren sikkert er ferdig.
- Bibliotek: lagre design, notater og individuelle holdermål. Søk i både navn, kategori og etiketttekst. Åpne, dupliser, oppdater, skriv ut eller last ned 3MF for lagret holder. En mal med gamle eller manuelt angitte holdermål kan avvike fra dagens etikett; kontroller meldingen før produksjon.
- Ikoner: søk i standardbiblioteket (136 symboler + Ingen) i Design. Importer egne PNG/JPG/WebP/SVG i Ikoner, med navn, kategori og søkeord. Ny import bruker 256 × 256 svart-hvitt-bilder med jevn nedskalering, ikke eksterne filer eller kjørbar SVG. Egne ikoner følger full JSON-backup og kan eksporteres som egen ikonpakke. DIN, DVI m.fl. er skjematiske symboler, ikke tekniske pinout-diagrammer.
- Innstillinger: byggeplate, full backup og gjenoppretting.

## Oppgrader fra v2.1.1 eller v3.0.0

1. Ta full JSON-backup fra den gamle appen på telefonen. Behold den på en trygg plass.
2. Pakk ut V3-prosjektet og last opp alle filene/mappene på rotnivå i eksisterende GitHub-repo, ikke en ekstra mappe rundt prosjektet.
3. Behold GitHub Pages fra main / root. Ingen npm-build kreves.
4. Vent på Pages-publisering og åpne samme URL i Chrome. Versjonsmerket skal være v3.4.0.
5. Data leses ved første åpning fra den gamle lokale lagringsnøkkelen og lagres i V3 ved neste lagring. Den gamle nøkkelen blir ikke slettet. v3.3.0 bruker kabelkort_designer_v4 (schema 5), og sikrer gammel state i IndexedDB før migrering. Data er knyttet til nettleser/origin; annen nettleser, privat modus eller annen telefon krever JSON-import.
6. Sikkerhetsmarginer påvirker etikettens nye automatiske lengde. Tidligere lagrede 3D-dimensjoner beholdes så langt de finnes. Sjekk en mal og utskrift før masseproduksjon.

Ikke dobbeltklikk index.html lokalt: ES-moduler må serveres over HTTP(S). Bruk GitHub Pages eller en lokal HTTP-server.

## Utvikling og test

Node.js 22 eller nyere er anbefalt for kjernetester. Ingen npm-pakker trengs for å bruke appen.

    npm test
    python3 -m http.server 8000

Åpne http://localhost:8000. Web Bluetooth krever en støttet nettleser og sikker kontekst (HTTPS eller localhost). PWA-manifest og service worker cachelagrer alle runtime-filer etter første nettbesøk; offline og installasjon må fysisk verifiseres. Etter oppdatering, lukk gamle appfaner for at den nye service workeren skal aktiveres.

Se ARCHITECTURE.md, AGENTS.md, CHANGELOG.md, CONTRIBUTING.md, SECURITY.md og docs/TESTPLAN.md. Ingen åpen kildekode-lisens er valgt. Prosjekteieren må velge lisens før bredere distribusjon.

## Nytt i v3.1.0

- Større seksjonsoverskrifter, sammenleggbare tekstlinjer, tekststiler, siste endring og historikk. Angre/gjør om gjelder design/holder i gjeldende økt.
- Tydelig designvisning og eksakt utskriftsvisning. AI-import foretrekker tykkere småtekster og linjebryting.
- Standardikoner, egne mapper (kategori), favoritter og forhåndsvisning før lagring. Velg fil uten gallerifilter eller bruk bildevelger/kamera/utklippstavle (der nettleseren støtter det). Beskjæring, kontrast og invertering.
- Eksport med modellnavn, riktig MIME og historikk; nyere filer kan lastes ned igjen i samme økt. 3MF er en pakket modell, skal åpnes i Bambu Studio uten å pakkes ut.
- Heldekkende bakplate i eksisterende bunnlag er standard også for gamle maler uten eksplisitt valg. Fjern avkrysningen for å beholde den gamle åpne rammen. Valget av bakplate påvirker vekt, ikke ytre mål.
- Smal innføringsglipe parallelt med Y i øvre kortkant (+X), fire rammelepper og intern papirlomme. Standard er to hemper ved topp/bunn; velg langsider, bare topp, bare bunn eller 0 hemper. Sett antall til 1 for ett rektangulært feste (ikke rundt hull). Øvre hempe ligger under papirsporet. Kontroller brolegging og styrke i en fysisk prøve.
- X6h-protokoll og diagnostikk utvidet med hele pakker, energiaktivering, bufferstatus og tidsavbrudd. Fysisk BLE-test gjenstår.

Chrome kan blokkere både 3MF og ZIP i den innebygde delingsmenyen. Del i stedet fra Files/Nedlastinger. Ikke slett nettleserprofil eller nettstedslagring uten å eksportere JSON-backup først.

## Nytt i v3.2.1 – brukereid skylagring (testintegrasjon)

Valgfri Google Drive-synkronisering fra Innstillinger. Ingen konto nødvendig for lokal bruk. Ingen egen server. Google Identity Services er eneste valgfrie eksterne runtime-skript; lastes ved brukerens aktive valg. Offentlig OAuth-klient-ID må konfigureres av eier før virkelig innlogging. Skyversjoner er uforanderlige, med eksplisitt konfliktvalg og lokale gjenopprettingskopier i IndexedDB før erstatning. Les ROADMAP.md, DATA-MIGRATION.md og docs/GOOGLE-DRIVE.md. Aktuell grense er 4 MB per state og 2000 skyversjoner. Automatisk sletting er ikke implementert. Privat kontoskille krever separat nettleserprofil på delte enheter. Versjon 3.1-funksjoner er beholdt. Fysisk Google-innlogging og skrivetest gjenstår.

### Ikonkvalitet og AI-liste
- Ny import lagres i 256×256, kompakt bitfelt på 8192 byte før base64. Originalt utsnitt vises under import; originalfil lagres ikke. Designvisning nedskaleres med antialias, eksakt utskriftsvisning terskles ved valgt ikonstørrelse. Gamle 64px-ikoner beholdes på opprinnelig oppløsning og kan erstattes med ny fil uten ny ID.
- AI-prompt genereres med navn, kategori, søkeord og stabile ID-er i det aktive biblioteket, også synkroniserte private ikoner. Kopier kun oppdatert ikonliste til eksisterende chat eller last ned bildeark med egne ikoner. Ingen automatisk sending til AI.


## v3.3.0 – ikonpakker og uavhengige fagprofiler

Kabelkort er fortsatt eneste ferdige etikett- og holderoppsett. Planteprompten identifiserer og beskriver planter i ekstern chat; ingen planteetikett eller plantelagring er laget. Startpakker: kabler, elektronikk, verktøy, blomster og planter (fem nye egne symboler), mine ikoner. Opprett egne pakker og velg medlemskap per ikon. Bilder finnes bare én gang med stabil ID. Aktive pakker styrer kabelpromptens liste.

I Ikoner: Last ned bibliotek (ZIP) med bibliotek.json, PNG-bilder, nummererte bildeark og separate prompter. Legg ved filen i chat. Hvis AI ikke åpner ZIP, pakk ut og del JSON og bildeark. Importer AI-forslag som JSON eller lim inn. Kryss av hvert valg; ikke avkryssede endres ikke. «Hopp over» setter avventer; «Behold original» godkjenner uten omdøping. Låste ikoner må låses opp manuelt. Historikk inntil fem tidligere metadataoppføringer per ikon. Ingen AI-generert kode kjøres. Bilder, ID-er og lagrede etiketter beholdes. Bibliotek-ZIP kan importeres lokalt: eksisterende ID-er og metadata overskrives ikke; identiske bitbilder gjenbrukes. Konflikter avvises. Lignende bitbilder varsles ved individuell import; ikke automatisk sammenslåing. Vektorsymboler sammenlignes ikke med raster for duplikater.

Dataschema 5 på samme lokalnøkkel som v3.2.1, for å sperre eldre appversjoner ved nyere data. Sikkerhetskopi før oppgradering. Full JSON og Drive inneholder pakker, metadata, status og historikk. Skyleverandør: Google Drive foreløpig, Apple/iCloud/andre ikke implementert. Brukere trenger ikke GitHub eller egen OAuth-klient; eier konfigurerer én offentlig klient-ID før test og bred bruk. PWA har eksisterende ikon; installer fra støttet nettleser. Se docs/GOOGLE-DRIVE.md og docs/IKONBIBLIOTEK.md.


## v3.3.1 – vedlikeholdsoppdatering
- Eksakt endringskontroll kopierer den lille objekttrestrukturen og sammenligner verdier uten å JSON-serialisere store base64-bilder gjentatte ganger. Oppdager også ulagrede endringer. Skyhash, konfliktregler, schema 5 og lagringsnøkkel beholdes. IndexedDB-backup tar snapshot før asynkron åpning.
- Gjennomgangsvalg ryddes ved sletting, bildebytte og full gjenoppretting/reset; gamle AI-forslag kan ikke brukes på erstattet bilde. Symbolknapper har norske tilgjengelighetsnavn, favoritter har aria-pressed.
- PNG/SVG med transparent bakgrunn beskjæres og inverteres før hvit komposisjon. Gamle lagrede bitbilder endres ikke; ny import fortsatt 256 px. 
- Bibliotekimport støtter STORED og vanlig DEFLATE (inkl. data descriptor og mappe rundt bibliotek.json) via nettleserens DecompressionStream. Kun JSON-manifest leses; CRC, størrelsesgrense, sentralkatalog og lokal header sjekkes. ZIP64/delte/krypterte/ambivalente arkiver avvises. På nettlesere uten DEFLATE-støtte: pakk ut bibliotek.json og importer den direkte.
- Bluetooth- og CAD-/3MF-motor uendret. Før reell Google-innlogging må prosjekteier konfigurere OAuth. Ingen ny fagspesifikk etikettlayout.

## v3.3.2 – MjukiTag og enklere skriversøk
- Uendret nettadresse, PWA-ID, lokalnøkkel og schema 5. Nytt synlig navn, eksisterende appikon beholdt. Tar med alle v3.3.1-vedlikeholdsrettelser.
- Skriversøk med OR-filter for AE30, AE00, FF00 og FEE7; separat knapp for alle BLE-enheter. Standard BLE-søk kan utelate skrivere som ikke annonserer disse tjenestene. Søk er ikke garanti for protokollkompatibilitet. Utskriftsprotokoll/timing og CAD uendret.

## Direkteredigering, punktlister og skrifter – v3.4.0
Trykk på selve teksten, hovedikonet, en skillelinje eller et opphold i forhåndsvisningen. Et redigeringsfelt åpnes under etiketten. Den vanlige redigeringsdelen er fortsatt tilgjengelig, inkludert flytt opp/ned og angre. Marker en tekstlinje med punkt, nummer, åpen rubrikk eller hake; bruk kursiv og understreking. Nummerering teller sammenhengende nummerlinjer.
- **Skrifter**: åtte medfølgende, lisensierte skrifter i tillegg til de tre historiske systemskriftene. Caveat er håndskrift; Comic Sans / Comic Neue er ikke medfølgende fontfiler. Du kan importere egne lisensierte skrifter.
- På nettlesere med Local Font Access kan du velge installerte skrifter eksplisitt fra PC-en. Alternativt velg TTF/OTF/WOFF/WOFF2. Ikke kopier proprietære skrifter uten rettighet.
- Favoritter, skjul, navn og kategori; identiske egne binærfiler har samme ID. Samme familie med forskjellige snitt kan være ulike filer. Egne fonter kan ha ett snitt; nettleseren kan simulere fet/kursiv, og utseende kan variere.
- Egne skriftfiler ligger separat i IndexedDB; etikett-JSON har referanser og metadata. Eksporter både etikett- og ikonbackup og skriftbiblioteket før flytting. Med Google Drive overføres skriftfiler separat, kontrollsummesikret, før skyversjonen brukes.
- Schema 6, samme lokale lagringsnøkkel. Ikke slett nettleserdata. Ved flytting fra gjalring.github.io til sjipo.github.io må data importeres (forskjellig origin). Same origin er nødvendig for automatisk lokal migrering.
- Se [PRIVACY.md](PRIVACY.md), [SECURITY.md](SECURITY.md), [COMPLIANCE.md](COMPLIANCE.md), [BACKLOG.md](BACKLOG.md). Ikke offentlig OAuth-lansering før sjekklisten er gjennomført.
