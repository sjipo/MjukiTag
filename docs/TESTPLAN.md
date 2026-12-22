# Testplan

## Automatisk

I prosjektroten: npm test (Node.js 22+).

- AI: kodeblokker, markører, kolon, aliaser, ukjent ikon, uformatert tekst.
- Ikoner: register, custom-bitfelt, migrering og prompt.
- Marg: fysiske minimum, kalibrering, symmetri, individuell, overflow.
- Migrering: gamle maler, CAD og 0-verdier.
- Mesh: 0–4 hemper, manifold, volum, ugyldige åpninger.
- Plassering: 113 modeller, kantmargin, avstand og maks 25 plater.
- ZIP/3MF: pakkeinnhold, CRC og BLE-pakkeformat.
- Statisk DOM-ID-kontroll.

## Utført

- v3.1: 14 Node-tester bestått (11 kjernetester + 3 BLE-mocktester).
- Alle JS-filer syntakskontrollert og modulene innlastet.
- Simulert DOM med offscreen-canvas: oppstart, 7 faner, AI-import, 3D-visning, lagring av mal.
- 48 faktiske svart/hvitt-rasterkombinasjoner: tre marginmoduser, fire ikonposisjoner, fire rammetyper; ingen svart piksel i beskyttet område. Kalibrering X 1.13, Y .91. Symbol-path syntaks sjekket. Dette er canvas-test, ikke Chrome.
- Generert 3MF kontrollert med Python zipfile (CRC) og XML-struktur, 7 build items.
- Reell Chromium var ikke installert i utviklingsmiljøet.

## Fysisk test før masseproduksjon

- Ta JSON-backup fra V2.1.1 på mobil. Sjekk at V3 migrerer maler og CAD.
- Åpne alle faner på Pixel Chrome. Test redigering, angre, AI-import, vanlig tekst, egne PNG/SVG, eksport/import av full JSON.
- Installer PWA fra Chrome hvis tilgjengelig. Åpne på nett, lukk/reåpne, deretter flymodus. Bekreft offline design og 3MF.
- Koble til riktig CLK017. Test én etikett. Kontroller bitrekkefølge, energi, mating og stopp. Mål 20×30 mm kalibreringsramme fra ytterkant til ytterkant.
- Juster marginer og skriv ut. Mål faktisk papirstørrelse og synlig felt.
- Åpne 3MF i Bambu Studio. Sjekk dimensjoner, orientering, manifold og separate objekter. Skriv ut én holder, mål papirspor, hempeåpning og passform.
- Åpne blandet 3MF, bekreft antall og avstander. Prøv ZIP-deling i Signal/e-post. Android kan avvise filtype; nedlasting skal da fungere.
- Ved feil, ikke masseproduser; behold V2-backup og rull tilbake Git-commit ved behov.

Valgfrie offscreen-tester: installer @napi-rs/canvas midlertidig med npm install --no-save --no-package-lock @napi-rs/canvas og kjør node tests/raster-check.mjs og node tests/smoke-check.mjs. Kun et testverktøy, ingen runtime-avhengighet.

## v3.1 tillegg

- Test Bluetooth med mock: rekkefølge, 384-bit raster, AE02 bufferstatus, stopp og tidsavbrudd. På fysisk X6h: test én etikett, kontroller hele siste linje og mating.
- Geometri: bekreft hel bakplate fyller midten i Z=0..bottomH, samme ytre mål for samme festevalg og manifold; åpne både hel og åpen variant i Bambu Studio. Test alle fire festeplasseringer med 0–4 hemper, eksakte ytre mål, fri toppglipe og øvre feste under papirbanen. Ved fysisk test sjekk at broleppen ikke siger inn i sporet, og at det tynne øvre festet tåler vanlig bruk. Øk bunnlaget ved behov.
- Test gamle JSON med og uten solidBack. Bekreft mapper, favoritter, ikonpakker og uendret ID.
- Mobil: åpne/lukk tekstlinjer, velg stil, bytt ikon, angre. Test visningsknapper og historikk, 3MF-navn og deling fra Files.
- Importer faktisk PNG fra Downloads, JPG, WebP og enkel SVG; sjekk transparent bakgrunn, beskjæring, kontrast og feilfelt. Prøv galleri, kamera og utklippstavle der tillatt.

## v3.2 skyintegrasjon
- Automatiske tester for snapshot, bevaring, nyere schema, baseline-konflikt, grener og mock Drive REST.
- Ekte test: to enheter samme konto med separate lokale data, eksplisitt førstegangshenting, endringer offline, samtidig redigering, gyldig/utløpt token, annen konto, Google-tilgang avvist, lokal backup før erstatning, feil i IndexedDB. Bekreft at tidligere revisjoner kan lastes ned.
- Ikke påstå faktisk Google-innlogging før klient-ID er konfigurert og test er gjennomført.

## v3.2.1 ikoner/AI
- Test gammel 64px og ny 256px, 8192-byte bitfelt, alias og stabil ID, skelettering/tykkelse ved 56px, cloud-snapshot og migrering schema 3→4.
- Mobil: importer original PNG og se de tre forhåndsvisningene, bytt ikonbilde, sjekk mal, kopier AI-liste og last ned ikonark. Test også gamle ikonpakker. Faktisk Android/GIS-test gjenstår.

## v3.3
- Migrer schema 4 med egne ikoner og maler; stabile ID-er, kabelprompt og Drive-snapshot.
- Opprett pakke, del ikon på tvers, velg aktive pakker, eksporter ZIP med PNG og katalog; importer egen ZIP uten overskriving; avvis ID-kollisjon.
- Importer AI JSON, velg endring/egen tekst/behold/hopp over/låst. Kun avkrysset endres. Gjenopprett tidligere metadata. Sjekk at fysisk raster er identisk etter omdøping.
- Test ekte ChatGPT/Gemini ZIP-lesing, Android Downloads og deling, Drive på to enheter, PWA-installasjon, fysisk BLE/3D. Ikke erklær bestått uten reell test.

## v3.3.1
- tests/maintenance.test.js: lagrings-checkpoint med 150 egne ikoner og 300 maler, ulagrede mutasjoner, STORED/DEFLATE/data descriptor, avvisning ved CRC/størrelses-/krypteringsfeil, alpha/invertering. 
- tests/raster-check.mjs: i tillegg til tidligere rasterkombinasjoner faktisk PNG-dekoding med transparent svart/hvit grafikk, auto-crop og invertering/no-crop.
- Reell mobil: prøv hvitt PNG, ZIP fra Windows/Android, les skjermleser på knappene, slett/erstatt et valgt ikon og gjenopprett full backup. Google OAuth og fysisk Bluetooth/3D må fortsatt testes.

## v3.3.2
- Mocktest: standard OR-filtre, alle-enheter-fallback, avbrutt valg, ukjent karakteristikk og tilkobling uavhengig av annonsert navn.
- Fysisk: prøv begge søkemoduser på Pixel/Chrome, slå skriver av/på, velg kun egen etikettskriver og skriv ut én prøve. Kontroller at samme nettadresse viser MjukiTag v3.3.2 og at gamle maler/ikoner er bevart.

Utført i v3.3.2: 32 Node-tester bestått, alle JS-filer syntakskontrollert, 48 rasterkombinasjoner, faktisk PNG-import og simulert DOM med alle faner og review-opprydding bestått. Ikke reell Android-, BLE-, Bambu-, PWA- eller OAuth-test.

## v3.4.0
Automatiske tester: stabil font-ID, korrupt/for stor fontmetadata, fontlisensinventar, migrering schema 5→6, fontreferanse og markering, manglende font gir overflow; simulert DOM trykk på etikett, direkte endring og angre, ny punktlinje, skrifter og åtte faner. Kjør npm test, node tests/smoke-check.mjs og node tests/raster-check.mjs (de siste bruker ekstern native canvas kun i testmiljø). Sammenlign CAD/BLE-kilde byte for byte.
Manuell test før videre utrulling: PC og Pixel: velg font i begge editorer, åpne direkte ikon/skillelinje/opphold, verifiser fysiske mål og tekst. Velg installert lisensiert font, avvis tillatelse, prøv filimport, identisk duplikat, skriftpakke, favoritt og skjuling. Tøm ikke data uten backup. Bruk samme konto og klient-ID på to enheter med egne skriftfiler; verifiser import, konflikt, avbrudd og historikk. Test faktisk utskrift og holder. OAuth/Android/hardware er ikke dekket av simulert DOM.
