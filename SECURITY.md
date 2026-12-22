# Sikkerhet og personvern

Appen har ingen server, pålogging, analyse eller AI-API. Lokal state og egne ikoner lagres i nettleseren; JSON-eksporter er ukrypterte. Del dem kun med personer du ønsker å gi tilgang til innholdet. AI-samtalen og bilder håndteres av AI-tjenesten du selv åpner.

Importert etiketttekst behandles som data. Egne SVG-er begrenses til enkle elementer og attributter uten eksterne referanser og konverteres til raster; original SVG lagres ikke. Ukjente BLE-karakteristikker avvises. Velg riktig skriver.

Appen kan ikke verifisere elektrisk kompatibilitet, firmware eller fysisk holderpassform. Sjekk identifikasjon og tekniske data før tilkobling av utstyr.

Rapporter problemer til prosjekteieren i GitHub. Ikke legg ut JSON-backup med private data i en offentlig issue.

Filimport bruker dekoding og rasterisering, ikke kjørbar SVG. Blokkerte filtyper i Web Share kamufleres ikke. Ekstern deling og klippebord krever nettleserens tillatelse. Endrings- og eksporthistorikk lagres lokalt; sletting av nettstedslagring fjerner data.

## v3.2 Google Drive
Valgfri OAuth-klient i brukerens nettleser, begrensede drive.appdata og identitetsscopes, ingen token i localStorage, ingen klienthemmelighet. State sendes til brukerens Drive etter uttrykkelig valg. Ingen sentral brukerdata på GitHub. Lokal data er ikke kryptert av appen og er tilgjengelig i samme nettleserprofil. Bruk ulike profiler for ulike kontoer. Se docs/GOOGLE-DRIVE.md for oppsett og personvern. Google API- og verifikasjonskrav må gjennomgås før offentlig innlogging.
