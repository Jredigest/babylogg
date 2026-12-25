# Babylogg

En norsk babylogg for mobilen: mat, bleier, søvn, pumping, vekt og temperatur, med kalender, rapport og råd.
Den er en vanlig nettside som legges på hjemskjermen, og den virker uten nett.

## Kom i gang på iPhone

1. Åpne adressen til siden i **Safari**.
2. Trykk **Del**, og så **Legg til på Hjem-skjerm**.
3. Åpne Babylogg fra det nye ikonet, og bruk den derfra. Ikonet og Safari har hver sin logg.

På Android: åpne adressen i Chrome, og velg **Installer app** i menyen.

## Loggen ligger bare på telefonen

- Ingenting av det dere fører, sendes til GitHub eller noen andre.
- Hver telefon har sin egen logg. De to deles ikke av seg selv.
- Slettes appen eller nettleserdataene, er loggen borte. Lagre derfor en kopi av og til: **Hjelp → Sikkerhetskopi → Lagre filen**.
- Kopien kan hentes inn igjen på samme sted, også på en ny telefon. Den inneholder opplysninger om barnet, så ikke del den.

## Om rådene

Rådene bygger på Helsedirektoratet, FHI og norske sykehus, og passer for friske barn født til termin. Kildene står i appen.
Ingen helsepersonell har lest gjennom teksten. Har legen, barsel eller helsestasjonen sagt noe annet, gjelder det.
Er dere i tvil, ring 116 117. Ved fare for liv: 113.

## Når noe endres

Appen er ren HTML, CSS og JavaScript, uten byggesteg. Endre navnet på `CACHE` i `sw.js` (`v1`, `v2` …) hver gang filene endres.
Ellers fortsetter telefonene å bruke de gamle filene. Nye filer må også inn i listen `ASSETS` samme sted.

Skriften er Google Sans Flex, med lisensen i `font/OFL.txt`.
