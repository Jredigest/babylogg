# Babylogg

En norsk babylogg for mobilen: mat, bleier, søvn, pumping, vekt, temperatur og prøver, med kalender, rapport og råd.
Den er en vanlig nettside som legges på hjemskjermen, og den virker uten nett.

## Kom i gang på iPhone

Åpne **https://jredigest.github.io/babylogg/last-ned** i Chrome på telefonen, og følg stegene der. Det er også lenken å sende til andre.

1. Trykk **Del** ved adressefeltet, og så **Legg til på Hjem-skjerm**. Safari virker på samme måte.
2. Åpne Babylogg fra det nye ikonet, og bruk den derfra. Ikonet og nettleseren har hver sin logg.

På Android: trykk på de tre prikkene i Chrome, så **Legg til på startskjermen** og **Installer**.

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
Feltet er bare til sammenligning. Det sier ikke om et barn er friskt.

## Når noe endres

Appen er ren HTML, CSS og JavaScript, uten byggesteg. Endre navnet på `CACHE` i `sw.js` (`v1`, `v2` …) hver gang filene endres.
Ellers fortsetter telefonene å bruke de gamle filene. Nye filer må også inn i listen `ASSETS` samme sted.

Skriften er Google Sans Flex, med lisensen i `font/OFL.txt`.
