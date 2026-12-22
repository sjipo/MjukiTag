# Instruksjoner for kodeassistenter

Les README.md, ARCHITECTURE.md, CHANGELOG.md, ROADMAP.md, DATA-MIGRATION.md og docs/TESTPLAN.md før endringer. Arbeid alltid fra gjeldende Git-commit, ikke gammel kode fra samtaler. Referanse v3.3.2 (MjukiTag, tidligere Kabelkort Designer) er modulær; les alle relevante filer før endring. Bruk tidligere komplett arkiv kun dersom det er bekreftet som riktig grunnlag.

- Behold norsk UI og eksisterende funksjoner; endre kun relevante moduler.
- Ingen backend, API-nøkler, CDN eller runtime-biblioteker uten godkjenning. Unntak: brukerinitiert offisiell Google Identity Services for Drive-integrasjonen.
- Prioriter Pixel / Android / Chrome, CLK017 og Bambu Lab A1.
- Ikoner skal ha stabile ID-er. Prompt og parser må bruke samme register og grammatikk. Ukjente data skal ikke kjøre HTML/JS.
- Bevar eksisterende maler, CAD-snapshots, JSON-backuper og lagringsmigrering.
- Beskytt alle fire marger også med linjeikoner, rammer, AI-import. Ta med kalibrering.
- Behold manifoldkontroll, eksakte hempeåpninger, plassering uten overlapp og separate 3MF build items.
- Ikke påstå fysisk test dersom bare programvaretester er kjørt.
- Kjør npm test og relevante raster-/UI-tester. Oppdater dokumentasjon, versjon og service worker cache/filinventar.
- Ikke publiser eller overskriv eksisterende repo uten godkjenning. Lever komplett arkiv ved behov.

## UX og eksport fra v3.1

- Bruk tydelige norske overskrifter, sammenleggbare seksjoner, store klikkflater og konkrete tilbakemeldinger. Behold avanserte felt tilgjengelig.
- Designvisning er 2× raster med antialias; utskriftsmodus er nøyaktig skriveroppløsning. Beskytt marginene i begge, og ikke skriv guider til PNG/BLE.
- Bevar Angre/Gjør om for design/holder, endringslogg (30 oppføringer), AI-forslaget og maler. Angrestakken er øktbasert.
- Standardikoner kan ikke slettes; egne ikoner har mapper via kategori, favoritter, forhåndsvisning og verifisert raster. Ikke tving brukeren gjennom galleriet når en fil ligger i Downloads.
- Hold ikon-ID-er stabile; skill runde/firkantede spesialkontakter, hann/hunn og faktisk DIN/mini-DIN. Generiske symboler er ikke pinout-diagrammer.
- 3MF skal returneres med model/3mf, ZIP med application/zip; ingen kamuflering av blokkerte filtyper. Eksporthistorikk lagrer navn/dato; gjenlasting av nylige bytes samme økt. Android/Chrome kan blokkere direkte deling av begge. Gi konkret Files/Nedlastinger-veiledning.
- Hel bakplate er standard, åpen ramme er alternativ. Bakplaten fyller eksisterende bunnlag, uten å endre papirspor, ytre mål eller hemper. Test manifold og dekning.
- Papirinnføring fra toppkanten (+X, glipe parallelt med Y), ikke hel åpen ende. Behold fire rammelepper og kontinuerlig lomme i sporets Z-høyde. Default B: to hemper på kortsidene, med alternativer langsider, bare topp/bunn og 0–4 hemper. Øvre hempe skal ikke blokkere sporet. Ingen ferdig sirkulær hullvariant. Kontroller fysisk brolegging og holdbarhet.
- X6h AE30/AE01/AE02: hele pakker, 384 px LSB, BD→AF→BE, blank startlinje, A2 raster, A1 mating, bufferpause/-resume og tidsavbrudd; ikke påstå fysisk verifisering uten test.

## Langsiktig dataarkitektur
- Brukereid skylagring, ikke sentral brukerdatabase. Lokal først, separat konto per nettleserprofil, sikker versjonering og konfliktvalg. Følg DATA-MIGRATION.md. Ikke lagre OAuth-token eller klienthemmeligheter.
- Ikke bruk eller kopier kildekode fra andre apper; bruk egne implementasjoner og dokumenterte API-er. Respekter ikonlisenser.
- Google-innlogging i testmodus før bred utrulling; aldri påstå faktisk verifisering fra mocktester.

- Ny ikonimport 256×256, kompatibel lesing av 64px, bevar stabile ID-er ved erstatt bilde. Antialiasert skalering og eksakt raster etter komposisjon. AI-liste bruker navn, kategori og søkeord for aktuell lokal/synkronisert registry; ingen automatisk sending til AI.

## v3.3: separate fagoppsett og ikonbibliotek
- Kun kabelprofil er ferdig etikett/3D-oppsett. Ikke anta kabel-layout, dimensjoner, felter eller holder for planter, verktøy eller andre domener. Lag nye profiler først etter brukerens designvalg. Planteprompt er kun informasjon og stell.
- Felles register, én stabil ID per bilde; pakker refererer ID-er, ikke kopier. Metadata-overstyring separat fra bildekilde, også for standardikoner. Godkjent er ikke permanent uforanderlig; låst krever manuell endring. Hopp over = avventer. Null AI-endringer er legitimt.
- Eksport hele/valgte pakker som én ZIP; import kun godkjente metadataforslag med eksplisitt avkrysning. Ikke opprett, slett eller endre bilder via AI-forslag. Behold historikk. Ikke gjett kontakttype. Bevar egne avgjørelser. Bruk data, aldri HTML/JS fra AI.
- Schema 5. Full JSON/Drive inkluderer iconCatalog. Andre skyleverandører skal være separate adaptere; ikke lov Apple/iCloud før implementasjon og test. Brukerens private konto, aldri sentral lagring.
 
## v3.3.1 vedlikehold
- Ikke erstatt eksakt endringskontroll med en saveState-teller alene: direkte og ulagrede mutasjoner må oppdages. Bruk captureState/stateMatches for plain state; ikke endre canonical skyhash. Sikkerhetskopi må fange data før await.
- Transparent piksel skal alltid forbli papirets hvite farge, også ved invertering. Beskjær på effektiv luminans, behold 256px.
- Bibliotek-ZIP: finn bibliotek.json via sentralkatalog, les kun STORED/DEFLATE med eksplisitte grenser og CRC. Ingen kjøring eller utpakking til disk. Avvis tvetydige, krypterte, delte og ZIP64-arkiver. JSON-fallback ved nettleserbegrensning.
- Tøm utvalgte review-ID-er ved sletting/erstatning/statebytte, ikke bruk foreldet AI-forslag. Låst metadata respekteres. Fysisk BLE og CAD-motor er fryst i v3.3.1.

## v3.3.2 – MjukiTag
- Avsender Mjuki&Co; slagord Make room for what matters. Internasjonalisering senere, norsk UI beholdes nå.
- Behold lagringsnøkkel, schema 5, manifest-ID, GitHub Pages-URL, cloud-format og eksisterende kontrakter.
- Standard Bluetooth-oppdagelse bruker annonserte AE30/AE00/FF00/FEE7-tjenester med separat brukerinitiert vis-alle-fallback. Ikke lov støtte for alle skrivere; tilkobling validerer fortsatt kjente skrivekarakteristikker. Utskriftsprotokoll, timing og CAD er fryst.

## Permanente arbeidsregler – gjeldende fra v3.4.0
- Les også BACKLOG.md, PRIVACY.md, SECURITY.md og COMPLIANCE.md før endringer. Bruk dem som levende dokumentasjon, ikke en engangsprompt.
- Arbeid behovsdrevet: løs funksjonene eier faktisk etterspør, samlet når de hører sammen. Ikke lag en rekke kunstige prøveversjoner, spekulative funksjoner eller oppgraderinger som bare endrer versjonsnummer. Bruk intern testing; én komplett leveranse når endringene er klare. Sikkerhetskritiske rettelser kan ikke vente på en funksjonsrunde.
- Skill moduler og data, med små dokumenterte grensesnitt. En feil i valgfri funksjon (skylagring, skrifter, AI-import, deling) skal ikke blokkere lokal design eller andre uavhengige funksjoner. Ingen stille fallback som endrer utskriftens innhold eller mål. Rapporter feil lokalt; test begge sider av grensesnittet. Eldre sirkulære importer er teknisk gjeld; ikke utvid dem. Ingen løfter om full isolasjon uten reell test.
- Bevar kompatibilitet, personvern og sikkerhet som standard. Minst mulig tilgang, ingen uventet overføring, valider importerte data, eksplisitte brukerhandlinger, trygg migrering og reverserbarhet. Sjekk relevant gjeldende lovverk, Google-vilkår, tredjeparts lisenser og tilgjengelighetskrav før nye databehandlinger/ekstern lansering. Dokumenter vurdering og utestående tiltak, ikke hev juridisk sertifisering.
- MjukiTag av Mjuki&Co; slagord Tag whatever matters. Gjeldende Pages: https://sjipo.github.io/MjukiTag/. Endre ikke origin, nøkkel eller manifest-ID uten migreringsplan.
- Schema 6: fontCatalog med stabile SHA-256-ID-er for egne fontfiler, separate bytes i IndexedDB og privat Drive. Gamle skrifter/maler skal fortsatt se like ut. Aldri last inn skrifter direkte fra en vilkårlig URL eller synkroniser filer uten rettighetsbekreftelse. Dokumenter egne skriftpakker separat fra etikett-JSON.
- Forhåndsvisningens klikkflater er UI, aldri tegn dem i PNG/BLE. Tekstformat og marger må dele samme mål-/tegnelogikk. Fryst BLE-protokoll og CAD-geometri i denne runden.
