/* test/ blir offentlig: ingen e-postadresser, ingen stier fra en bestemt maskin og ingen bilder */
const fs = require('fs'), path = require('path');
const IKKE = [['e-postadresse', /[\wæøå.+-]+@[\wæøå-]+\.[a-z]{2,}/i], ['sti fra en maskin', /[\\/](home|Users|root|tmp)[\\/]|[A-Z]:\\/]];
let feil = 0; for (const f of fs.readdirSync(__dirname, { recursive: true })) { const p = path.join(__dirname, f); if (fs.statSync(p).isDirectory()) continue;
  if (!/\.(js|txt)$/.test(p)) { feil++; console.log('FEIL  bare .js og .txt hører hjemme her:', f); continue; }
  const s = fs.readFileSync(p, 'utf8'); for (const [hva, m] of IKKE) if (m.test(s)) { feil++; console.log(`FEIL  ${f}: ${hva}: ${s.match(m)[0]}`); } }
console.log(feil ? feil + ' FEIL' : 'ok    ingen adresser, maskinstier eller bilder i test/'); process.exit(feil ? 1 : 0);
