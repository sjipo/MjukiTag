# Changelog

## v3.4.0 – direkte redigering og skriftbibliotek
- Klikk på etikettens tekst, hovedikon, skillelinje og opphold; separat redigeringspanel og vanlig editor.
- Punkt-/nummerliste, avkrysningssymboler, kursiv og understreking. Åtte lokalt medfølgende OFL-fonter, egne skrifter via fil eller støttet PC-fontvelger, favoritter, skjul, navn og kategorier.
- Schema 6; egen IndexedDB for fontbytes, innholdsbaserte ID-er, separat skriftpakke og privat Drive-assetflyt. Gammel lagringsnøkkel beholdt.
- Tag whatever matters. Ny dokumentert repo-adresse. Permanente arbeidsregler og personvern/etterlevelsesdokumentasjon.
- BLE-protokoll og CAD-geometri uendret. Reell mobil/Drive/hardware-test gjenstår.

## v3.3.2 – MjukiTag (Mjuki&Co)

- Nytt synlig navn, avsender og slagord; uendret nettadresse, manifest-ID og data.
- Filterbasert etikettskriversøk med separat valg for alle BLE-enheter; ingen endring av utskriftsprotokoll eller timing.
- Alle v3.3.1-rettelser beholdt, inkludert eksakt endringskontroll i stedet for en upålitelig lagringsteller.
- Cache oppdatert; eksisterende appikon og norsk UI beholdt.

## v3.3.1 – feilretting og mobilvedlikehold

- Eksakt strukturell endringskontroll uten gjentatt JSON-serialisering; sikkerhetskopi tas før asynkron IndexedDB-åpning. Skyhash uendret.
- Transparent, hvitt ikon beskjæres/inverteres korrekt; 256 px og eksisterende bitbilder uendret.
- Vanlig komprimert ZIP (DEFLATE), data descriptor, mappe rundt bibliotek.json, strenge grenser og CRC.
- Rydd gjennomgangsvalg, avvis foreldede AI-forslag, tilgjengelighetsnavn og favorittstatus.
- Samme schema 5 og lagringsnøkkel; Bluetooth, 3D og layout ikke endret.


## v3.3.0 – ikonpakker og gjennomgang

- Felles ikonregister, valgbare pakker, egne pakker, planteikoner og planteinformasjonsprompt uten planteetikett.
- Én ZIP med katalog, bilder, bildeark og prompter; import uten overskriving, AI-forslag med eksplisitt avkrysning, metadatahistorikk og låsing.
- Identiske bitbilder gjenbrukes ved bibliotekimport; lignende raster varsles ved individuell import.
- Dataschema 5; behold kabeldesign, brukerdata og Google Drive-integrasjon. OAuth, Android og maskinvare må fortsatt testes fysisk.


## v3.2.1 – samlet oppdatering: ikoner, AI og brukereid skylagring (testintegrasjon)

- Ny import i 256×256; originalutsnitt, lagret ikon og utskriftsraster. Jevn nedskalering og støtte for eldre 64px uten oppskalering.
- Bytt ikonbilde uten ny ID, med lokal gjenopprettingskopi. AI-prompt og separat ikonliste fra gjeldende register med kategorier og søkeord; bildeark med egne ikoner.
- Schema 4, ny nøkkel; tidligere data beholdes og lesemigreres.

- Valgfri Google Drive via OAuth og private appDataFolder-snapshot. Automatisk sjekk, eksplisitte konfliktvalg og lokal gjenopprettingshistorikk.
- Før oppgradering, import og reset sikres tidligere state; nyere dataschema sperres.
- ROADMAP.md, DATA-MIGRATION.md og Google-oppsett lagt til.
- Lokal bruk og v3.1-funksjoner beholdt. Google OAuth må konfigureres; virkelig innlogging, to-enhetssync og fysisk printertest gjenstår.

## v3.1.0 – mobilbruk, konstruksjon, eksport og skriver, 2026-12-18

- Tydelige overskrifter, tekstlinjer som kan åpnes/lukkes, tekststiler, angre/gjør om med tekst og endringshistorikk.
- Jevn 2× designvisning, eksakt utskriftsraster, tykkere standardtekst for AI-import og prioritering av linjebryting.
- Egne mapper, favoritter, generiske runde/firkantede/mini-DIN-symboler og hann/hunn. Eksplisitt rund spesialkontakt i eldre import får riktig ikon.
- Filvalg uten bildevelgerfilter, galleri/kamera/utklippstavle, forhåndsvisning, kontrast, beskjæring og invertering.
- Eksportnavn fra modell, model/3mf MIME, eksportlogg og tydelig delingsfallback. Chrome kan blokkere direkte deling av 3MF og ZIP.
- Hel bakplate som standard i eksisterende bunnlag; åpen ramme kan velges. Gamle maler uten valget får hel bakplate, uten tykkelsesøkning.
- Smalt toppspor (+X, parallelt med Y), rammelepper på alle fire sider, bakplate og valgbare hemper. Standard kortside topp/bunn, alternativ langsider, bare topp/bunn, 0–4 hemper. Ny stående 2D-visning, beskyttet bunnmarg og topphempe under papirsporet. Gamle maler uten plasseringsvalg bruker ny standard.
- X6h-protokoll: AE02, BD/AF/BE, blank startlinje, hele rasterpakker, pause/resume, timeout og mer logging.
- Dokumentasjon og service worker-cache oppdatert.

14 Node-tester, 48 rasterkombinasjoner og simulert DOM bestått. Fysisk test på Pixel/CLK017/Bambu Lab A1 og faktisk Android-delingsmeny gjenstår.

## v3.0.0 – modulær oppgradering, 2026-12-18

- Beholder V2.1.1 som grunnlag; HTML, CSS og JavaScript delt i native moduler.
- AI-import med dynamisk ikonliste, redigerbar prompt, tolerant tekstparser, forhåndsvisning, angre og lagret AI-forslag.
- 89 symboler + Ingen, kontaktvarianter, ikon per tekstlinje; egne SVG/PNG konverteres til bitfelt, med import/eksport av ikonpakker.
- Fire kalibreringsjusterte beskyttede marginer, auto/symmetrisk/individuell, preview-only guider og blokkering ved overflow.
- Utvidet bibliotek: tekstsøk, notater, direkte etikett/3MF fra mal, oppdatering og individuelle holdermål.
- Retter feedBefore høybyte, måletekst ytterkant, 25-platefeilmelding og undo på numeriske tekst-/dividerfelt.
- Full JSON-backup og lesemigrering fra tidligere versjoner. V3 har ny lagringsnøkkel og lar V2-data stå.
- PWA-manifest, service worker, dokumentasjon, Node-tester og GitHub CI.

Teststatus: JavaScript-syntaks og modulimport; 7 Node-kjernetester; simulert DOM med faner/AI-import/mallagring; 48 kombinasjoner ekte svart/hvitt-raster (offscreen canvas); ZIP/3MF CRC, XML og build items. Ingen reell Chrome/Android-, BLE-, Signal-, Bambu Studio- eller fysisk passformstest gjennomført. Ingen uavhengig gjennomgang av denne V3-koden av Gemini ennå.

## v2.1.1 – tidligere referanse

Cellebasert geometrimotor med manifold-/orienteringskontroll, forsterkede hemper, kjent BLE-karakteristikk, 20-byte standard chunk, 3MF/ZIP, multi-plate, bakoverkompatibel JSON-backup. Beholdes i Git-historikk.
