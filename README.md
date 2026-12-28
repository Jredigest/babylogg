# Babylogg

En norsk babylogg for mobilen: mat, bleier, søvn, pumping, vekt, temperatur og prøver, med kalender, rapport og råd.
Den er en vanlig nettside som legges på hjemskjermen, og den virker uten nett.

## Kom i gang på iPhone

Åpne **https://jredigest.github.io/babylogg/invitasjon** i Chrome på telefonen, og følg stegene der. Det er også invitasjonen å sende til andre. Den gamle adressen, `last-ned`, går videre dit.

1. Trykk **Del** ved adressefeltet, og så **Legg til på Hjem-skjerm**. Safari virker på samme måte.
2. Åpne Babylogg fra det nye ikonet, og bruk den derfra. Ikonet og nettleseren har hver sin logg.

På Android: trykk på de tre prikkene i Chrome, så **Legg til på startskjermen** og **Installer**.

## Tvillinger

Velg **Tvillinger** på velkomstkortet, eller under **Om babyen** (knappen øverst til høyre på forsiden). Da får barna hver sin måne på samme himmel, og hver sin logg.
Mat, bleie og søvn kan føres for begge på én gang. På de andre sidene bytter dere barn med linjen nederst.
Alt som er ført før, blir stående på det første barnet.

## Loggen ligger bare på telefonen

- Ingenting av det dere fører, sendes til GitHub eller noen andre.
- Hver telefon har sin egen logg. De to deles ikke av seg selv.
- Slettes appen eller nettleserdataene, er loggen borte. Lagre derfor en kopi av og til: **Informasjon → Sikkerhetskopi → Lagre filen**.
- Kopien kan hentes inn igjen på samme sted, også på en ny telefon. Den inneholder opplysninger om barnet, så ikke del den.

## Om rådene

Rådene bygger på Helsedirektoratet, FHI og norske sykehus, og passer for friske barn født til termin. Kildene står i appen.
Ingen helsepersonell har lest gjennom teksten. Har legen, barsel eller helsestasjonen sagt noe annet, gjelder det.
Er dere i tvil, ring 116 117. Ved fare for liv: 113.

## Normalkurven for vekt

Det lyse feltet bak vektkurven går fra 3- til 97-persentilen. Tallene er hentet fra [WHO Child Growth Standards](https://www.who.int/tools/child-growth-standards/standards/weight-for-age).
For barn født før uke 37 er de fra [INTERGROWTH-21st](https://intergrowth21.com/tools-resources/postnatal-growth-preterm-infants) fram til uke 64. Rettighetene til tallene tilhører kildene.
Feltet er bare til sammenligning. Det sier ikke om et barn er friskt. Tallene bygger på barn født alene, ikke på tvillinger.

## Når noe endres

Appen er ren HTML, CSS og JavaScript, uten byggesteg. Endre navnet på `CACHE` i `sw.js` (`v1`, `v2` …) hver gang filene endres.
Ellers fortsetter telefonene å bruke de gamle filene. Nye filer må også inn i listen `ASSETS` samme sted.

Testene ligger i `test/`, og `test/README.txt` forteller hvordan de kjøres. De bruker bare oppdiktede barn og tall, og telefonene laster dem ikke ned.

I loggen gjelder en rad det første barnet når den ikke har feltet `barn`. `barn: '2'` er det andre, og `barn: 'b'` er begge.

Skriften er Google Sans Flex, med lisensen i `font/OFL.txt`.
