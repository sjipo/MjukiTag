# Arkitektur og vedlikehold

Statisk HTML + CSS + native ES-moduler. Ingen byggesteg, backend eller API-nøkler. Valgfritt, brukerinitiert Google Identity Services-skript i v3.2. Filene serveres direkte på GitHub Pages. V3 bygger på V2.1.1.

| Område | Fil | Ansvar |
|---|---|---|
| Oppstart | js/app.js | Register, state, DOM, service worker |
| Konfig | js/config.js | Nøkler, enheter, tallhjelpere |
| State | js/storage/state.js | defaultState, normalizeState, lagring, undo |
| UI | js/ui.js | Faner, feltbinding og hendelser |
| Ikoner | js/icons/registry.js | Ett register for ID, grafikk, kategori, aliaser |
| Egne ikoner | js/icons/custom.js | Begrenset SVG/PNG, rasterisering |
| Design | js/design/layout.js, renderer.js, margins.js, editor.js | Måling, raster, marginer, manuell redigering |
| AI | js/ai/prompt.js, parser.js, controller.js | Prompt, dataimport og arbeidsflyt |
| Skriver | js/printer/cat.js, bluetooth.js | Protokollrammer, GATT, raster og køkontroll |
| CAD | js/cad/geometry.js, packing.js, preview.js | Cellebasert geometri, topologi, byggeplater, visning |
| Eksport | js/export/zip.js, models.js, share.js | CRC32, ZIP/XML, 3MF/STL og deling |
| Bibliotek | js/library/templates.js | Søk, produksjonsliste, maler |
| PWA | manifest.json, service-worker.js | Installering og cache av runtime-filer |

## Data og kontrakter

- runtime.state er felles tilstand i denne migreringen; funksjoner importeres eksplisitt. Enkelte UI-/state-moduler har sirkelreferanser som bare brukes etter oppstart. Dette er ikke en fullstendig frikoblet event-bus. Hold beregningsfunksjoner så rene som mulig; bruk parameteroverføring ved nyutvikling.
- design inneholder ikoner, linjer, marger og nominelle mål. cad inneholder holderens mål; plate og printer innstillinger. templates har egne design/CAD-snapshot, navn, kategori, notater og antall.
- customIcons bruker stabile ID-er custom_..., 8192 byte bitfelt i base64 (256×256), eldre 512 byte bitfelt (64×64) leses uten oppskalering. Ikon-ID-er skal ikke gjenbrukes. Egne ikoner kan ikke slettes mens de er i bruk.
- aiPrompt lagrer brukerens instruksjonsdel. buildPrompt legger alltid til gjeldende språk og ikonliste. aiOriginalSnapshot er en kopi av designet etter import og eventuell tilpasning.
- V3 har egen localStorage-nøkkel, med lesemigrering fra V2.1/V2/V1. Full JSON-backup inkluderer disse feltene. V2-data beholdes. Ingen kabelbilder lagres.
- Auto CAD-dimensjoner hentes fra beregnet fysisk etikett, ikke nominelle inputmål. Direkte 3MF av lagret mal bruker lagret CAD-snapshot; ved åpning med auto aktiv kan modellen justeres til aktuell kalibrering.
- Printerens X er papirbredde, Y papirretning. Holderens X er etikettlengde, Y bredde. Marginene konverteres med ceil(mm * 8 / kalibreringsfaktor). Individuelle/symmetriske marginer er minima, ikke tillatelse til å overstyre fysisk leppe. Begge ender bruker konservativ ende-beskyttelse; passform må fysisk sjekkes.
- Layout klippes innenfor beskyttet felt, mens overflow varsles og blokkerer PNG/etikettutskrift. Hjelpefelt tegnes bare etter rasterisering i forhåndsvisning.
- 3MF bruker mm, ytre flater fra union av aksejusterte celler, separate build items, 0/90 graders plassering. Slicerinnstillinger inngår ikke.

## Legge til ikoner

Utvid EXTRA_ICONS i js/icons/registry.js med stabil nøkkel, navn, kategori og Path2D i 24×24 koordinater. Behold tidligere nøkler. Legg synonymer i ICON_ALIASES. Alle valg og prompt leser fra registeret. Egne ikoner kan importeres uten kodeendring.

## Endre tekstformat

Endre js/ai/parser.js og js/ai/prompt.js sammen. Behold gamle kommandoer og aliaser. Test kolon, ufullstendige markører, ukjente kommandoer og kodeblokker. AI-tekst er data; aldri kjør eller sett ukontrollert tekst inn i HTML.

## Versjoner og deploy

Ved release: oppdater badge, README, package.json, CHANGELOG og CACHE i service-worker.js. Legg nye runtime-filer i FILES i service worker. Den venter til gamle faner er lukket før aktivering. Kjør testene, fysisk sjekk relevante funksjoner og behold Git-commit/JSON-backup.

## v3.1 – UX/ikoner/eksport/BLE

- I v3.1 ble lagringsnøkkel og schemaVersion beholdt. Nye valg: iconFolders, iconFavorites, changeHistory, exportHistory, cad.solidBack, cad.loopPlacement. Gamle CAD-snapshot uten bakplatevalg får hel bakplate; false bevares.
- Mapper er kategorier i ikonregisteret, tomme mapper i state. Favoritter refererer stabile ID-er. Egen ikonpakke inkluderer begge; full JSON inkluderer all state.
- Endringslogg er begrenset tekstmetadata; angrestakk inneholder design/CAD i RAM, 50 trinn. Gjenoppretting av AI-forslag er separat.
- Eksporthistorikk er metadata opp til 30 poster; åtte siste blobber holdes i RAM for ny nedlasting. Ingen tilgang til Androids Downloads fra appen.
- X6h-koden i printer/bluetooth.js bruker AE02-varsler, bufferflyt, timeout og hele 56-byte rasterrammer. Andre kjente profiler bruker konfigurert chunk.
- Hel bakplate bygges som unioncelle i eksisterende bunnlag. Ingen endring av papirsporets Z-posisjon ved skifte av bakplate. Ved +X (etikettens topp) er det fri passasje i Z=z1..z2 over hele papirbredden; bunn og øvre broleppe lukker resten av enden. Y er etikettbredde. loopPlacement: ends (standard), sides, top, bottom; loopCount 0–4. Endefester endrer ytre X, sidefester endrer ytre Y. Øvre feste bruker bunnlagets tykkelse for å ikke blokkere innføringen. Ingen sirkulær hullvariant ennå. Validering av lang bro og styrke er fysisk, ikke bare manifold.

## v3.2 brukereid synkronisering
- js/storage/cloud-model.js: rene versjons- og konfliktregler; drive-api.js: Google OAuth og REST; cloud-sync.js: arbeidsflyt; drive-config.js: offentlig klient-ID; recovery.js: lokal IndexedDB-backup.
- Uforanderlige Drive appDataFolder-snapshot; foreldregraf identifiserer samtidige grener. Fullstendig state, ikke filgenererte PNG/3MF. Bruker velger ved konflikt; ingen automatisk fletting. Token i RAM, metadata separat. Se DATA-MIGRATION.md for kontrakten.

## v3.2.1 ikonformat og AI
- Schema 4 og ny lokal nøkkel kabelkort_designer_v4. V3-data beholdes urørt; appen lesemigrerer fra V3 og tidligere. Skyformat 1 fortsatt, tilstand med schema 4 krever v3.2.1+.
- js/icons/bitmap.js: validerer, pakker og dekoder 64/256px bitfelt, transparent canvas-cache, antialiasert nedskalering; raster terskles etter komposisjon. Ingen kildedetaljer gjenskapes ved migrering.
- Ikonnavn, kategori og alias i buildIconList; alle kopier genereres fra gjeldende ICONS. Brukeren kan sende oppdatert tekstliste eller bildeark manuelt, ikke direkte AI-integrasjon.

## v3.3 generalisert ikonbibliotek
- js/icons/catalog.js: rene kontrakter for pakker, stabil metadata-ID, status, historikk, forslag, duplikatkontroll og sikker lesing av egen ZIP. js/icons/catalog-ui.js: administrasjon, eksplisitte valg, arkiv og eksport. js/ai/profiles.js: egen oppryddingsprompt og planteinformasjon. Kabelprompt/parser/layout beholdes separat.
- iconCatalog = {packs:[{id,name,profile,description,ids}], records:{[id]:{label,category,description,aliases,status,history}}, selected:[pakkeID], reviewPrompt}. Bilder lagres kun i registry/customIcons, ikke i pakker. Standardmetadata i registry er kilde; personlige overstyringer leses gjennom metadata(). Historikk begrenset til fem. Schema 5.
- ZIP har bibliotek.json, ikoner/<id>.png, bildeark og separate promptfiler. Forslag: format icon-review-v1/items/id/action/patch/reason. Kun metadatafelter tillatt. Eksplisitt avkrysning, ingen autoendring, låste ikoner beskyttet, backup før batch. Import av bibliotek legger til uten å overskrive eksisterende ID-er og avviser kolliderende ID med ulikt bilde. Ingen automatisk sammenslåing av eksisterende bilder.
- Fremtidige fagprofiler skal ha egne maler, felt, renderere/holdere etter spesifikasjon. Planteprofil er bare informasjons-prompt. Kabelprofil er eneste implementerte etikettformat. Google Drive er eneste implementerte adapter, OAuth må konfigureres.

## v3.3.1
js/storage/state-guard.js kopierer plain objects/arrays og sammenligner alle verdier eksakt (inkl. endringer uten saveState). Immutable bitmapstrenger deles ved checkpoint; ingen gjentatt JSON-omkoding. Skyens canonical SHA-256-format uendret. IndexedDB-snapshot fanges synkront før åpning. js/icons/catalog.js leser sentralkatalog og manifest med begrenset native DecompressionStream for DEFLATE. Bitmap alpha-komposisjon etter eventuell luminansinvertering. Samme lagring/schema5 og ingen endring av BLE/CAD.

## v3.3.2 – navn og Bluetooth-oppdagelse
MjukiTag (av Mjuki&Co), samme origin/manifest-ID/schema og cache-prefix. printerDiscoveryOptions lager OR-filtre for kjente tjeneste-UUID-er eller acceptAllDevices med optionalServices. Valgene startes fra brukerens klikk; GATT-validering og utskrift uendret.

## v3.4.0 – skriftmodul og direkteredigering
- fonts/model.js: ren ID-, metadata- og størrelsesvalidering. fonts/store.js: separat IndexedDB/FontFace. fonts/cloud-assets.js: avgrenset Drive-overføring av immutable skriftfiler før state-snapshot, med hashverifisering. fonts/ui.js: injiserte grensesnitt; ingen state/UI-importsirkel. Fonter distribueres lokalt med lisens.
- design/text-format.js: felles punkt-/nummertekst for render og måling. design/quick-editor.js: separat DOM-overlay for rendererens treffområder; ingen overlay i eksport. Feil i preview-listener kan ikke stoppe canvas.
- Valgfrie bindere avgrenses ved oppstart, fanefeil fanges. Eksisterende statiske modulavhengigheter gjenstår; full dynamisk feilisolasjon er teknisk gjeld. Ingen endring i geometry.js eller BLE-protokoll.
