# Sikkerhet og personvern

Appen har ingen server, pålogging, analyse eller AI-API. Lokal state og egne ikoner lagres i nettleseren; JSON-eksporter er ukrypterte. Del dem kun med personer du ønsker å gi tilgang til innholdet. AI-samtalen og bilder håndteres av AI-tjenesten du selv åpner.

Importert etiketttekst behandles som data. Egne SVG-er begrenses til enkle elementer og attributter uten eksterne referanser og konverteres til raster; original SVG lagres ikke. Ukjente BLE-karakteristikker avvises. Velg riktig skriver.

Appen kan ikke verifisere elektrisk kompatibilitet, firmware eller fysisk holderpassform. Sjekk identifikasjon og tekniske data før tilkobling av utstyr.

Rapporter problemer til prosjekteieren i GitHub. Ikke legg ut JSON-backup med private data i en offentlig issue.

Filimport bruker dekoding og rasterisering, ikke kjørbar SVG. Blokkerte filtyper i Web Share kamufleres ikke. Ekstern deling og klippebord krever nettleserens tillatelse. Endrings- og eksporthistorikk lagres lokalt; sletting av nettstedslagring fjerner data.

## v3.2 Google Drive
Valgfri OAuth-klient i brukerens nettleser, begrensede drive.appdata og identitetsscopes, ingen token i localStorage, ingen klienthemmelighet. State sendes til brukerens Drive etter uttrykkelig valg. Ingen sentral brukerdata på GitHub. Lokal data er ikke kryptert av appen og er tilgjengelig i samme nettleserprofil. Bruk ulike profiler for ulike kontoer. Se docs/GOOGLE-DRIVE.md for oppsett og personvern. Google API- og verifikasjonskrav må gjennomgås før offentlig innlogging.

## v3.4.0 – skriftfiler og nye redigeringsflater
- Egne skrifter: kun individuelle TTF/OTF/WOFF/WOFF2. Maks 2 MiB per fil, 40 filer, 32 MiB katalogtotal. Nettleserens FontFace-validering før lagring; SHA-256 identitet/kontroll ved import og skyoverføring. Ingen dynamisk HTML/CSS fra navn; kun kontrollert font-ID. Bruk lisensierte filer. Nettleserens font-parser er en angrepsflate: hold nettleseren oppdatert.
- Fontbytes separat fra snapshots. Sikkerhetskopier og fjernede filer beholdes; permanent sletting/kvotestyring er et åpent punkt. Eldre ikoner, JSON og recovery beholdes. Ikke bruk felles nettleserprofil for ulike personer.
- Direkteredigering er ekstra UI, ikke del av print-canvas. Lokal modulfeil skal gi avgrenset feilmelding. Manglende font stopper PNG/BLE-eksport fremfor stille erstatning.
- Ingen reell OAuth-test utført. Ikke oppgi OAuth-hemmelighet, backup med persondata eller private fontfiler i offentlig GitHub. Se PRIVACY.md og COMPLIANCE.md for lanseringsport.
