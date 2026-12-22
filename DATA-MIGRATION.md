# Dataversjoner, migrering og gjenoppretting

Appversjon 3.2.1, dataschema 4, skyformat 1. Ny lagringsnøkkel kabelkort_designer_v4; tidligere kabelkort_designer_v3 blir stående. Lesemigrering fra gammel nøkkel. Ikke nedgrader og forvent at nye data finnes i gamle appversjoner. Google-konfigurasjon og synkroniseringsmetadata ligger separat i kabelkort_cloud_v1; tilgangstoken kun i minnet.

## Ufravikelige regler
- Aldri slett gamle data eller endre stabile ID-er i en release. Nye felt får standardverdier; bevar alle eksisterende verdier og bakoverkompatibilitet.
- Oppgrader appversjon separat fra dataschema. Ved nytt schema: lag eksplisitt migrering og test ekte gamle backuper. Data med nyere schema skal ikke overskrives.
- Opprett verifisert gjenopprettingskopi før destruktiv handling. v3.2.1 lagrer original før første migrering fra eldre versjon; gjenopprettingskopier lagres i IndexedDB. Hvis backup feiler, sperres lagring ved oppgradering og erstatning avbrytes ved import/sky/reset.
- Endringer i automatisk etikettberegning kan påvirke aktivt auto-design; lagrede malers eksplisitte CAD-snapshot må bevares. Ikke hev fysisk identisk utskrift uten test.
- Full JSON, også ikon-ID-er og bits, maler, skrivermål, CAD, AI-prompt og metadata. Ikke inkluder OAuth-token eller kontometadata.
- Før appoppgradering, eksporter full JSON. Lokal lagring er nettleser-/originbundet; rydding av nettsteddata fjerner også IndexedDB.
- Ved flere faner bruker lagringshendelse skrivesperre ved fremmed endring. Lukk andre faner under synkronisering.
- Normalisering validerer bort ugyldige data. Skygjenoppretting stopper hvis mal-/ikon-ID-er ikke kan bevares. Original skyfil og lokal backup blir beholdt.

## Skyhistorikk
En versjon er en komplett uforanderlig JSON-snapshot med format, schema, UUID, foreldre og tid. Drive-fil-ID brukes bare for henting. Appen oppretter nye filer, aldri PATCH/DELETE av gamle. SHA-256 av kanonisk JSON brukes til å oppdage lokale endringer, ikke som innloggingsmekanisme. Ny konto eller ny enhet må eksplisitt velge lokal eller sky ved første tilkobling. Kun én Google-konto per lokal nettleserprofil. Logg ut beholder lokale data; bruk separate nettleserprofiler for separate personer.

Når én skygren er gjeldende og lokal baseline er den samme, kan nye lokale endringer sendes. Når lokal er ren og skyen nyere, kan den hentes etter backup, unntatt ved aktiv redigering/utskrift. Ved divergent historikk stoppes automatikk og brukeren velger. For å løse flere grener: hent valgt skyversjon (eller behold en lokal), så trykk Behold lokal versjon i skyen; dette oppretter en ny revisjon med alle tidligere hoder som foreldre. Ingen automatisk fletting av innhold i denne release. Eldre revisjoner er nedlastbare. Maks 4 MB per state, 2000 skyversjoner og 20 samtidige foreldre i denne release. Historikken vokser frem til senere opprydding er implementert; ved grensen stoppes sync uten å slette data.

## Ved feil
Eksporter original/full JSON, åpne gjenopprettingslisten, eller last ned skyversjon. Ikke slett nettleserdata. Ved feil på skyintegrasjon fungerer lokal bruk normalt så lenge lokal lagring er tilgjengelig.

Ikoner: schema 4 tilføyer resolution=256 for nye bitfelt, og resolution=64 for gamle. Tidligere ikon-ID-er beholdes, og eldre bitfelt leses uten å oppdik­te detaljer. Ved bytte av ikonbildet kopieres tidligere state til IndexedDB; alle referanser til ID-en beholdes.

## v3.3.0
Schema 5, samme kabelkort_designer_v4 nøkkel (navnet er historisk). Gamle appversjoner med schema 4 skal avvise schema 5; lukk alle gamle faner før oppgradering. Før lesemigrering opprettes IndexedDB-recovery med ny markør kabelkort_pre_v330_backup. Nye felt iconCatalog migreres fra eksisterende registry og customIcons; eksisterende mal-ID-er og bilder beholdes. Full JSON og Drive snapshot omfatter iconCatalog. Ingen endring i skyformat 1. Samme 4 MB/150 egne ikoner grenser. Gamle backuper uten katalog får standardpakker, og gamle egne ikoner i kabel/personlig. Ved nedgradering må tidligere backup brukes.

## v3.3.1
Ingen ny datamigrering: schema 5, kabelkort_designer_v4 og samme skyformat/kontoinnstillinger. Ta likevel full JSON-backup før publisering. Eksakt kontroll av dataendringer er bevart; IndexedDB-snapshot tas før await. Tidligere lagrede ikonbilder endres ikke.

## v3.3.2
Kun visuell rebranding og Bluetooth-oppdagelse. Ingen endring av dataschema, lagringsnøkkel, manifest-ID, URL, backup-format eller skyformat. Behold samme nettadresse og nettleserprofil.

## v3.4.0 – schema 6
Samme STORAGE_KEY, cloud-format 1. Gamle schema 1–5 med font sans/serif/mono beholdes, nye formatfelter default til ingen markering, ikke kursiv/understreket. Forhåndsbackup av schema <6 i IndexedDB (mjukitag_pre_v340_backup). Nye fontkatalogmetadata og stabile SHA-256-referanser i state; skriftbytes i separat IndexedDB. Full etikett-JSON inneholder ikke skriftbytes; eksporter separat skriftpakke i Skrifter. Importer skriftpakke etter etikettbackup (eller via Drive). Manglende font gir eksportstopp. Gamle klienter skal avvise schema 6; oppdater alle enheter før synkronisering. Skifte fra gjalring.github.io til sjipo.github.io er en ny origin: lokaldata følger ikke automatisk. Ikke slett gamle data.
