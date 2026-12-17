'use strict';
const { readFileSync, writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { createHash } = require('node:crypto');
const root = resolve(__dirname, '..');
const read = file => readFileSync(resolve(root, file), 'utf8').replace(/\r\n?/g, '\n').trimEnd();
let bundle = read('src/index.html');
for (const [key, file] of Object.entries({ STYLE:'style.css', CLOCK:'clock.js', SKY:'sky.js', APP:'app.js' })) {
  if (!bundle.includes('/* '+key+' */')) throw new Error('Missing template marker '+key);
  bundle = bundle.replace('/* '+key+' */', () => '\n'+read('src/'+file)+'\n');
}
bundle += '\n';
const digest = createHash('sha256').update(bundle).digest('hex');
if (process.argv.includes('--check')) {
  if (read('Dawnrail.html')+'\n' !== bundle) throw new Error('Dawnrail.html is stale; run npm run build');
} else writeFileSync(resolve(root,'Dawnrail.html'), bundle);
console.log('Dawnrail.html', Buffer.byteLength(bundle), 'bytes · SHA-256', digest);

