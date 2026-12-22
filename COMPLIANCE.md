# Sikkerhet, personvern og etterlevelse
Sist gjennomgått teknisk: 2026-12-22. Dette er en krav- og tiltaksliste, ikke juridisk rådgivning eller sertifisering.
## Permanent publiseringskontroll
- [ ] Kartlegg formål, behandlingsansvarlig, datakategorier, lovlig grunnlag og mottakere; oppdater informasjon etter GDPR art. 5, 6, 12–14.
- [ ] Vurder personvern som standard og innebygd personvern (art. 25), risikobaserte tekniske/organisatoriske tiltak (art. 32), behov for DPIA (art. 35), leverandøravtaler og overføringer (kap. V).
- [ ] Dokumenter håndtering av innsyn, retting, sletting, dataportabilitet og øvrige relevante rettigheter (art. 15–22), oppbevaring, hendelser og varsling (art. 33–34).
- [ ] Verifiser Google OAuth branding, testkonto, godkjente domener, påkrevde retningslinjer og faktisk scope. Før bred bruk må gjeldende Google API-vilkår vurderes.
- [ ] Avklar relevante norske/EØS-krav til universell utforming, forbrukere, cookies/lokal lagring og eventuelle framtidige betalinger. Ingen betaling er implementert.
- [ ] Verifiser lisenser for font, ikon, dokumentasjon og øvrige tredjepartsressurser; ikke kopier annen apps kode/design. OFL-tekster medfølger medfølgende fonter; egne filer er brukerens ansvar.
- [ ] Kjør regresjons- og sikkerhetstester, reell mobil-/synkroniseringstest, gjennomgå dataflyt og oppdater PRIVACY.md, SECURITY.md.
## Implementerte tekniske tiltak
Lokal først, opt-in sky, begrensede Google scopes, ingen klienthemmelighet, eksakt kontroll av konflikter, stabile ID-er, dataimport uten utførelse av kode, separate verifiserte skriftfiler, backup før destruktive state-endringer. Dokumenter avvik i BACKLOG.md; ikke forveksle disse tiltakene med juridisk samsvar.
## Autoritative referanser
- GDPR: https://eur-lex.europa.eu/eli/reg/2016/679/oj
- Datatilsynet, innebygd personvern: https://www.datatilsynet.no/rettigheter-og-plikter/virksomhetenes-plikter/innebygd-personvern-og-personvern-som-standard/
- Google Drive appdata: https://developers.google.com/workspace/drive/api/guides/appdata
- Google OAuth production readiness: https://developers.google.com/identity/protocols/oauth2/production-readiness/overview
- Google API user data policy: https://developers.google.com/terms/api-services-user-data-policy
