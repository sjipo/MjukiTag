# Slik legger du v3.4.0 på GitHub

1. På mobilen: åpne gammel app → Innstillinger → Eksporter full JSON-backup.
2. På PC: pakk ut ZIP. Inne i prosjektet skal index.html, css/, js/, assets/, docs/, tests/ etc. ligge på samme nivå.
3. Gå til https://github.com/sjipo/MjukiTag.
4. På main, velg Add file → Upload files. Dra inn innholdet av prosjektmappen (ikke selve den ytre mappen). Eksisterende index.html og dokumentasjon skal erstattes.
5. Ta også med .github/workflows/tests.yml og .nojekyll hvis filutforskeren viser dem. Skjulte filer kan legges til separat; de er ikke nødvendige for native modulene, men .nojekyll gir direkte statisk publisering. GitHub kan kreve særskilt rettighet for workflow-filen.
6. Kontroller at listen viser index.html, css/app.css, js/app.js osv. uten ekstra katalogprefiks.
7. Commit message: Oppdater til MjukiTag v3.4.0.
8. Commit direkte til main hvis du vil oppdatere produksjonsappen; alternativt opprett ny gren og gjennomgå først.
9. Sjekk Actions og Settings → Pages: main / root. Vent til publiseringen er grønn.
10. Åpne https://sjipo.github.io/MjukiTag/ i Chrome på mobilen. Kontroller v3.4.0. Etter senere PWA-oppdateringer, lukk alle appfaner og åpne på nytt for å aktivere ny cache.
11. Kjør fysisk testplan. Hvis data mangler, importer etikett-JSON og eventuell separat skriftpakke. V3.4.0 lesemigrerer eldre schema og beholder den gamle nøkkelen. Gamle maler får hel bakplate med mindre åpen ramme er eksplisitt valgt, og kortsidehemper hvis plassering ikke er lagret.

Ikke slett nettleserprofilen hvis du får en profilfeil. Lag backup først. Ikke last opp ZIP-filen som erstatning for index.html. Repoet skal inneholde de utpakkede filene.

Google Drive er valgfritt og krever separat OAuth-oppsett, se GOOGLE-DRIVE.md. Ikke legg klienthemmelighet på GitHub.
