import { readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const profile = JSON.parse(readFileSync(join(root, 'data/profile.json')));
const fr = JSON.parse(readFileSync(join(root, 'locales/fr.json')));
const output = resolve(process.argv[2] || root);
const canonical = process.argv[3] ? new URL(process.argv[3]) : null;
if (canonical && (canonical.protocol !== 'https:' || canonical.search || canonical.hash || !canonical.pathname.endsWith('/'))) {
  throw new Error('Fournir une URL HTTPS complète terminée par /.');
}
const name = profile.familyName + ' ' + profile.givenNames;
const address = ['street','city','region','country'].map(key => profile[key]).join(', ');
const maps = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address);
const url = {
  phone: 'tel:' + profile.phone,
  whatsapp: 'https://wa.me/' + profile.whatsapp.replace(/\D/g, ''),
  sms: 'sms:' + profile.phone,
  email: 'mailto:' + profile.email,
  address: maps
};
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const icon = id => `<svg class="icon" aria-hidden="true"><use href="./assets/icons/sprite.svg#${id}"></use></svg>`;
const label = (key, tag = 'span') => `<${tag} data-i18n="${key}">${escape(fr[key])}</${tag}>`;
const external = key => ['whatsapp','address'].includes(key) ? ' target="_blank" rel="noopener noreferrer"' : '';
const actions = [
  ['phone','phone','call'], ['whatsapp','message','whatsapp'], ['sms','sms','sms'],
  ['email','mail','email'], ['address','pin','map']
].map(([key, symbol, title]) => `<a href="${escape(url[key])}"${external(key)}>${icon(symbol)}${label(title)}${icon('external')}</a>`).join('\n');
const coordinates = [
  ['phone','phone',profile.phone,'call'], ['whatsapp','message',profile.whatsapp,'whatsapp'],
  ['email','mail',profile.email,'email'], ['address','pin',address,'maps'],
  ['socialName','person',profile.socialName]
].map(([key, symbol, value, action]) => {
  const display = key === 'email' ? escape(value).replace('@', '<wbr>@') : escape(value);
  const contents = `<span class="contact-icon">${icon(symbol)}</span>
    <span class="contact-text">${label(key)}<strong>${display}</strong></span>`;
  const destination = action
    ? `<a class="contact-target" href="${escape(url[key])}"${external(key)}>${contents}
      <span class="row-action">${label(action)}${icon('external')}</span></a>`
    : `<div class="contact-target">${contents}</div>`;
  return `<div class="contact-row">${destination}
    <button type="button" class="copy" data-copy="${escape(value)}" data-contact="${key}" aria-label="${fr.copy} · ${fr[key]}" hidden>${icon('copy')}<span class="copy-check" aria-hidden="true"></span></button></div>`;
}).join('\n');
const academic = ['institution','faculty','specialty','years'].map(key => `<div><dt>${label(key)}</dt><dd>${escape(profile[key].replace(/^(\d{4})-(\d{4})$/, '$1 – $2'))}</dd></div>`).join('\n');
const title = `${name} | ${profile.initials}`;
const template = readFileSync(join(root,'scripts/page.html'), 'utf8');
const content = {
  title: escape(title), description: escape(fr.description), initials: escape(profile.initials),
  city: escape(profile.city), mapUrl: escape(maps), family: escape(profile.familyName), given: escape(profile.givenNames),
  name: escape(name), country: escape(profile.country), institution: escape(profile.institution),
  specialty: escape(profile.specialty), slogan: escape(profile.slogan), actions, coordinates, academic,
  metadata: canonical ? `<link rel="canonical" href="${escape(canonical.href)}">
  <meta property="og:url" content="${escape(canonical.href)}">
  <meta property="og:image" content="${escape(new URL('assets/images/logo.png', canonical).href)}">
  <meta property="og:image:alt" content="Logo ${escape(profile.initials)}">
  <meta name="twitter:card" content="summary">` : ''
};
const page = template.replace(/\{\{(?:(t|i):)?(\w+)\}\}/g, (_, type, key) => type === 't' ? label(key) : type === 'i' ? icon(key) : content[key]);

// vCard 3.0 text escaping and folding at 75 octets, without splitting UTF-8 characters.
const v = value => String(value).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[;,]/g,'\\$&');
function fold(line) {
  let result = '', bytes = 0;
  for (const char of line) {
    const size = Buffer.byteLength(char);
    if (bytes + size > 75) { result += '\r\n '; bytes = 1; }
    result += char;
    bytes += size;
  }
  return result;
}
const card = ['BEGIN:VCARD','VERSION:3.0',`FN:${v(name)}`,`N:${v(profile.familyName)};${v(profile.givenNames)};;;`,
  `NICKNAME:${v(profile.socialName)}`, `ORG:${v(profile.institution)};${v(profile.faculty)}`,
  `TITLE:${v(fr.student)}`,`TEL;TYPE=CELL,VOICE,PREF:${v(profile.phone)}`,`TEL;TYPE=CELL:${v(profile.whatsapp)}`,
  `EMAIL;TYPE=INTERNET:${v(profile.email)}`,`ADR;TYPE=HOME:;;${v(profile.street)};${v(profile.city)};${v(profile.region)};;${v(profile.country)}`,
  `NOTE:${v('WhatsApp : ' + profile.whatsapp + '\n' + profile.specialty + ' · ' + profile.years)}`,
  ...(canonical ? ['URL:' + canonical.href] : []), 'END:VCARD',''].map(fold).join('\r\n');

mkdirSync(output, {recursive:true});
const staticFiles = ['assets', 'data', 'locales', 'manifest.json', '.nojekyll'];
if (output !== root.replace(/\/$/, '')) for (const file of staticFiles) cpSync(join(root,file),join(output,file),{recursive:true});
writeFileSync(join(output,'index.html'),page);
writeFileSync(join(output,'contact.vcf'),card);

const precache = ['./','./index.html','./contact.vcf','./manifest.json','./data/profile.json',
  ...['fr','en','ht'].map(lang => './locales/' + lang + '.json'),
  ...readdirSync(join(output,'assets'),{recursive:true}).filter(file => /\.(?:css|js|png|svg)$/.test(file)).map(file => './assets/' + file)
];
const hash = createHash('sha256');
const worker = readFileSync(join(root,'scripts/sw.template.js'), 'utf8');
hash.update(worker);
for (const file of precache.slice(1)) hash.update(file).update(readFileSync(join(output,file)));
writeFileSync(join(output,'sw.js'),worker.replace('__REVISION__',hash.digest('hex').slice(0,12)).replace('__FILES__',JSON.stringify(precache)));
