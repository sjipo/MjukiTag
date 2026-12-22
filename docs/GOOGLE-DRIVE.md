# Oppsett av Google Drive (testmodus)

Denne appen har en ny, valgfri integrasjon, men den fungerer ikke mot en ekte Google-konto før prosjekteier har konfigurert OAuth.
1. Åpne https://console.cloud.google.com/ og opprett et prosjekt for MjukiTag (tidligere Kabelkort Designer) (ikke bruk en annen apps prosjekt).
2. Aktiver Google Drive API i APIs & Services.
3. I Google Auth Platform, konfigurer Branding (appnavn, support- og kontaktadresse) og Audience: External, Testing. Legg til din egen Google-konto som testbruker. Før offentlig bruk, sjekk gjeldende krav til publisert branding, domene og personvern.
4. Data Access: appen ber kun om drive.appdata, openid, userinfo.email. Ikke godta full Drive-tilgang.
5. Clients: opprett OAuth client ID, application type Web application. Authorized JavaScript origins: https://sjipo.github.io (uten sti og avsluttende skråstrek). For lokal test eventuelt http://localhost:8000. Ikke bruk klienthemmelighet.
6. Kopier kun offentlig klient-ID (...apps.googleusercontent.com). I appens Innstillinger → Skylagring → Google-oppsett limer du inn ID. Første klikk på Koble til laster Googles offisielle Identity Services, andre klikk åpner innlogging. Velg testkonto og godkjenn de begrensede tillatelsene. På en ny enhet må offentlig klient-ID angis igjen hvis den er tom i appkoden.
7. Test med lokal backup først. Første enhet: åpne Skyversjoner og velg Behold lokal versjon i skyen. Andre enhet: samme klient-ID og konto, velg nyeste skyversjon og Bruk valgt skyversjon. Bekreft at maler og ikoner finnes. Ved uenighet, velg versjon eksplisitt.
8. Når test er ferdig kan prosjekteier sette GOOGLE_CLIENT_ID i js/storage/drive-config.js for alle brukere. ID er offentlig, ikke en hemmelighet. Oppdater service worker cacheversjon. Publisering av OAuth for offentlig bruk må vurderes separat.

Ingen klienthemmelighet, API-nøkkel, servicekonto eller sentral database. Google Identity Services lastes direkte fra accounts.google.com bare ved aktivt valg; token lagres i RAM, ikke på disk, og må fornyes ved utløp eller ny økt. Fortsatt lokal bruk uten Google eller internett. Synkronisering kontrolleres hvert minutt i synlig fane og ved nett-retur, mens token er gyldig. Google API-kvoter kan endres; sjekk gjeldende regler før offentlig utrulling.

Personvern: appen laster full state til brukerens egen skjulte Drive-appmappe etter valg, ikke til GitHub. Appen ber også om kontoens e-post og ID for å hindre feil kontobytte; dette lagres lokalt. Samme nettleserprofil er ikke et privat flerbrukermiljø. Bruk separate profiler. Koble fra avslutter tilgang, men sletter ikke lokal eller skydata. Bruker kan fjerne appens tilgang og appdata i Google-kontoinnstillinger, etter eksport av backup. Ikke del egne ikoner offentlig uten rettighet.

Offisielle referanser (API-dokumentasjon, ikke tatt kode fra andre prosjekter):
- https://developers.google.com/identity/oauth2/web/guides/use-token-model
- https://developers.google.com/workspace/drive/api/guides/appdata
- https://developers.google.com/workspace/drive/api/guides/api-specific-auth
- https://developers.google.com/identity/protocols/oauth2/production-readiness/overview

v3.4.0: Fontfiler synkroniseres som separate SHA-256-identifiserte filer i samme appDataFolder før refererende snapshot. Ved gjenoppretting verifiseres størrelse og hash før state erstattes. Eldre skyversjoner og fontfiler beholdes. Test med skriftpakke og mal på to enheter; sett opp samme offentlige klient-ID. Ny origin sjipo.github.io må godkjennes. Ikke legg OAuth-hemmelighet i repo.
