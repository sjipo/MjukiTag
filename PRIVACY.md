# Personvern – MjukiTag
Status: teknisk åpenhet og utkast til offentlig personvernerklæring, ikke ferdig juridisk erklæring.
MjukiTag er utviklet av Mjuki&Co. Lokal bruk krever ingen konto. Appen har ingen egen sentral brukerdatabase, ingen implementert analyse-/reklamesporing og ingen integrert AI-chat. GitHub Pages leverer appens offentlige filer; lagringsdata sendes ikke til repositoriet av appen.

## Hva lagres og hvor?
- Nettleserens lokale lagring: etiketter, maler, ikoner, notater, innstillinger, endringshistorikk og ev. tilkoblet Google-kontos e-post og identifikator. IndexedDB: gjenopprettingskopier og egne skriftfiler. Ingen separat passordbeskyttet lokal profil. Bruk separate nettleserprofiler på delte enheter.
- Google Drive er valgfritt og brukerinitiert. Offisiell Google Identity Services lastes ved aktivt valg. Tilgang til appDataFolder, openid og e-post brukes til synkronisering og kontoidentifikasjon; token i arbeidsminnet. Private snapshots og skriftfiler sendes til brukerens konto, ikke en sentral Mjuki&Co-server. Ikke ende-til-ende-kryptert av MjukiTag. Google håndterer sin tjeneste etter egne vilkår.
- Installerte skrifter hentes kun etter brukerinitiert tillatelse; bare eksplisitt valgte filer kopieres. Ingen ekstern font-CDN. Brukeren må ha rett til kopiering/synkronisering.
- AI-prompter er manuell eksport; brukeren velger selv hvilke data som sendes til andre tjenester. Fjern personopplysninger og hemmeligheter før deling. Bluetooth sender etikettens raster til valgt skriver. Eksport og deling skjer etter brukerhandling.
- GitHub og Google kan behandle tekniske tilkoblingsdata som egne tjenester. Se deres personvernerklæringer.

## Kontroll og sletting
Eksporter etiketter/ikoner i Innstillinger og egne skriftfiler i Skrifter. Frakobling fra Google stanser ny synkronisering, men sletter ikke kopier. Lokale data kan slettes via nettleserens nettsteddata; dette er destruktivt og inkluderer recovery. Fjern appens tilgang og appdata via Google-konto/Drive etter eksport. Slett nedlastede filer separat. Fjerning av en skrift fra katalogen sletter ikke binærfil eller historiske kopier. Automatisk oppbevaringsperiode og finmasket permanent sletting er ikke implementert. Ikke bruk til følsomme data før risiko og sletting er avklart.
## Før offentlig lansering
Fyll inn korrekt ansvarlig juridisk enhet og kontakt, fastsett behandlingsgrunnlag, oppbevaring og rettighetsprosess, leverandørroller og eventuelle internasjonale overføringer. Se COMPLIANCE.md. Ikke presenter dette utkastet som godkjent GDPR-erklæring.
