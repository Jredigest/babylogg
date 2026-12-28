Tester for Babylogg. Alle navn og tall er oppdiktet.
Krever Node og Playwright med Chromium. Kjøres fra test/:  NODE_PATH=$(npm root -g) node <fil>
GML er en mappe med forrige utgave (for eksempel fra git worktree). ROT kan peke på en annen utgave.

GML=<mappe> node ett-barn.js faner|skjema|lagre|tom   med ett barn er HTML og lagrede rader like som før
node tvillinger.js tall|skjermer1|skjermer2           hvert barns tall og sider er riktige
node tvillinger.js lagre1|lagre2|lagre3|lagre4        føringene havner på riktig barn (kan kjøres samtidig)
GML=<mappe> node bredder.js 320|375|390|393 [a|b]           tvillingloggen får plass på små skjermer
node start.js      tom logg, velkomstkortet og de vanligste skjemaene
node logg.js       føre, rette, slette, uten nett og mistet lager
node kopi.js       sikkerhetskopi ut og inn (kopi-kjonn.js: med jente/gutt)
node felt.js       normalkurven og søvnlydene
node vaks.js       vaksiner og tilskudd
node avtaler.js [ett|info|to]   avtaler krysses av når timen er ferdig, med angre
node boks.js [a|b]              arkene kan ikke dras sidelengs (som på iPhone), og matarket får plass uten å rulles
node ny.js         dårlig nett, og en ny utgave kommer frem
node stor.js       et halvt år med logg (skriver ut tidene)
GML=<mappe> node oppgrader.js    en telefon med forrige utgave får den nye, med loggen urørt
node last.js a|b   invitasjonen: stegene, QR-koden og den gamle adressen (krever pngjs og jsqr)
node bilde.js      invitasjonen som ett bilde (krever pngjs og jsqr)
node ikon.js       fra ikonet går invitasjonen rett til appen
node nett.js, node nett2.js      mot den publiserte siden; krever nett, etter publisering
node rent.js       ingen adresser, maskinstier eller bilder i test/
rigg.js og felles.js er felles verktøy. Bilder havner i systemets midlertidige mappe (babylogg-test).
