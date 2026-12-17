/* Original vector panoramas. The palette is a clock, not a sunrise forecast. */
const Sky = (() => {
  'use strict';
  const stops = ['#172749','#20325b','#354271','#575588','#976b91','#e38a82','#ffb071',
    '#ffce8f','#fce3af','#c6e9e2','#a4dfeb','#88cde4','#75c1db','#83c9df','#a2dbe5',
    '#cae3d9','#f8dfaf','#ffbb7c','#fc8b6b','#bb6379','#73517e','#474374','#303b69','#1e2e53'];
  const rect = (x,y,w,h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  const circle = (x,y,r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
  function random(seed) {
    return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  }
  function landmark(zone) {
    if (zone === 'Europe/London') return `
      <g transform="translate(215 0)">
        <path d="M0 76V61h3v-3h4v3h9V45h2v-6h1l4-13 4 13h1v6h2v16h5L40 56H63L69 61h3v-6h3v-6h1v6h3v15h14v7z"/>
        <path d="M22 28v-8h1v8M17 44h12v4H17" stroke="currentColor" stroke-width=".9"/>
        <circle cx="23" cy="50.5" r="3.3" fill="#ffd890"/><path d="M23 48v3l2 1" fill="none" stroke="#182533" stroke-width="1"/>
        ${Array.from({length:9},(_,i)=>rect(37+i*3.8,64,1.6,5)).join('').replaceAll('<rect','<rect fill="#ffd890"')}
        <g fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="152" cy="50" r="24"/>
          <path d="M144 74l8-24 9 24M128 50h48M152 26v48M135 33l34 34M135 67l34-34" stroke-width=".7"/>
          ${Array.from({length:16},(_,i)=>circle(152+24*Math.cos(i*Math.PI/8),50+24*Math.sin(i*Math.PI/8),.7)).join('')}
        </g>
      </g>
      <path fill-rule="evenodd" d="M383 72v-8h75v8z
      M388 72a7 6 0 0 1 14 0 M405 72a7 6 0 0 1 14 0 M422 72a7 6 0 0 1 14 0 M439 72a7 6 0 0 1 14 0"/>
      <path d="M492 72V52L508 22l-3 50zM514 68V48h12v20M536 70C526 55 537 37 540 37Q552 51 546 70Z"/>`;
    if (zone === 'America/New_York') return `
      <g transform="translate(370 0)"><path d="M-80 75V48h14v13h8V45h5v-6h7v6h3v19h6V55h6V39h6v-4h3v-5h3v-9h2v9h3v5h3v4h4v22h12V44h4v-7l4-7V20h1v10l5 7v7h4v27h9V51h10v-6h3v13h13v15h-2z"/>
      <path d="M74 72V43h16v-8h9v-6h7v5h3v9h5v29zM78 46h8v2h-8z"/>
      <path d="M-16 35v-7M14 45V34" stroke="#fbd79c" opacity=".6"/></g>
      <g transform="translate(74 0)"><path d="M0 70v-3h3v-3h4v-6h14v6h4v3h3v3zM8 58l3-15-5-12 2-1 6 9 3-4 3 4-1 4 4 1-1 5-4-2 2 11zM7 32l-2-5 3-2 2 4zM16 38l-3-5 3 2 1-5 1 5 4-3-3 6z"/></g>
      <g transform="translate(540 0)"><path d="M0 66h175v4H0zM32 75V43h5v32zM40 75V43h5v32zM31 44h15v5H31zM129 75V43h5v32zM137 75V43h5v32zM128 44h15v5h-15z"/>
      <path d="M0 65Q20 63 38 44Q85 85 135 44Q150 63 175 65" stroke="currentColor" fill="none" stroke-width="1.7"/>
      ${Array.from({length:15},(_,i)=>rect(45+i*5.6,67-17*Math.pow((i-7)/7,2)-3,.8,3+17*Math.pow((i-7)/7,2))).join('')}</g>`;
    if (/Kolkata|Calcutta/.test(zone)) return `
      <g transform="translate(157 0)"><path fill-rule="evenodd" d="M0 76v-4h4V42h2v-4h2l3-5 3 5h2v4h3v13h4V45h30v10h5V42h3v-4h2l3-5 3 5h2v4h2v30h4v4z
        M29 74V62q9-18 19 0v12Z M8 70V58a3.5 3.5 0 0 1 7 0v12z M62 70V58a3.5 3.5 0 0 1 7 0v12z"/>
        <path d="M24 46Q25 38 38 33Q51 38 52 46zM38 34v-6h1v6z"/>
        <path d="M22 47h32M4 45h15M58 45h15" stroke="#fcd5ac" fill="none" stroke-width="1"/>
      </g>
      <path d="M347 75v-9h6V54h5v-6h5v6h7v-8h4Q378 30 389 28v-5h1v5Q402 30 406 46h4v8h6v-6h5v6h5v12h6v9z"/>
      <path d="M359 49q1-11 8 0M413 49q3-11 8 0M511 72V41h18v31zM537 73V31h19v42zM560 73V47h12v26z"/>
      ${[65,261,472,608].map((x,i)=>`<g transform="translate(${x} ${i%2===0?6:0})"><path d="M0 69q3-12 2-25l2-1 1 26zM3 45Q-4 35-13 45q8-2 13 3Q-5 46-8 56q7-6 11-8Q6 50 12 55Q13 48 6 45q8-3 13 2q-3-11-13-6q5-8 8-8Q4 31 3 42Q-1 33-6 35z"/></g>`).join('')}`;
    if (/Tokyo|Seoul|Hong_Kong|Taipei|Shanghai|Singapore|Sydney/.test(zone)) return `
      <path d="M334 74L346 35l4-15 4 15 12 39h-6l-10-23-10 23zM342 40h16v4h-16zM340 50h20v4h-20zM349 22v-8h2v8zM450 69V43h24v26zM482 69V25h8v-5h1v5h6v44z"/>
      <path d="M315 73V57H183l35-21 31-10 24 15z" opacity=".6"/>`;
    return `<path d="M184 73V46h12v-6h10v6h3v23h17V31h8v-5h3v5h6v38h9V43h13v30zM379 71V37h6V20h1v17h6v34zM419 75V49l17-21v47z"/>
      <path d="M465 68Q520 25 585 63" stroke="currentColor" fill="none" stroke-width="2"/>
      <path d="M450 63h157v4H450zM474 75V56h4v19zM576 75V57h4v18z"/>`;
  }
  function sky(row, slots, zone, twelve) {
    const size = slots.length, at = i => slots[Math.min(size-1, Math.max(i, 0))].people[row];
    const frac = i => (i * 720 / size).toFixed(2);
    const colors = [], light = [], open = [], labels = [];
    const seed = [...zone].reduce((s, x) => s * 31 + x.charCodeAt(0) | 0, 419);
    const rand = random(seed);
    let dawn = -1, moon = -1, buildings = '', windows = '', mode = '';
    for (let i = 0; i < size; i++) {
      const p = at(i), h = p.local.mins / 60, x = frac(i);
      if (Number.isInteger(h) || i === 0 || p.local.offset !== at(i-1).local.offset) {
        colors.push(`<stop offset="${i/size}" stop-color="${stops[Math.floor(h)]}"/>`);
      }
      if (h === 11.5) dawn = x;
      if (h === 1.5) moon = x;
      if ((h < 4 || h >= 20) && rand() > .23) {
        light.push(circle(+x+rand()*3, 5+rand()*30, rand()*.9+.4));
      }
      if (!p.open) continue;
      if (!i || !at(i-1).open) mode = i;
      if (i === size-1 || !at(i+1).open) {
        open.push(`<path d="M${frac(mode)} 79H${frac(i+1)}" stroke="#baf5d2" stroke-width="5"/>`);
      }
    }
    for (let x = 0; x < 720;) {
      const w = Math.floor(rand()*10)+5, y = (50+rand()*17)|0;
      buildings += rect(x,y,w,74-y);
      if (rand() > .4) buildings += rect(x+w/4,y-3,w/2,3);
      const h = at(Math.floor(x*size/720)).local.mins/60;
      if (h >= 18 || h <= 6) {
        for (let j = x+2; j < x+w-1; j+=3.8) for (let k = y+3; k < 70; k+=4) {
          if (rand() > .56) windows += rect(j,k,1.4,1.5);
        }
      }
      x += w + Math.floor(rand()*2);
    }
    for (let i = 0; i < size; i++) {
      const h = at(i).local.mins / 60;
      if (h % 3 !== 0 || i < 3 || i > size-3) continue;
      const color = h >= 6 && h <= 18 ? '#182932' : '#ffffff';
      labels.push(`<text text-anchor="middle" x="${frac(i)}" y="16" font-size="11" font-weight="600" fill="${color}">${twelve ? (h%12||12)+(h<12?'a':'p') : Clock.pad(h)}</text>`);
    }
    return `<svg class="sky" viewBox="0 0 720 82" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="air${row}">${colors.join('')}</linearGradient>
        <linearGradient id="haze${row}" x1="0%" y1="0%" x2="0%" y2="100%"><stop stop-color="#ffb87d" stop-opacity="0"/><stop offset="1" stop-color="#ffeecc" stop-opacity=".38"/></linearGradient>
      </defs>
      <path fill="url(#air${row})" d="M0 0h720v82H0z"/><path fill="url(#haze${row})" d="M0 0h720v76H0z"/>
      <g fill="#ffebc6" opacity=".82">${light.join('')}</g>
      ${dawn>=0?`<g fill="#fff6c7"><circle cx="${dawn}" cy="32" r="19" opacity=".24"/><circle cx="${dawn}" cy="32" r="12"/></g>`:''}
      ${moon>=0?`<path transform="translate(${moon} 24)" d="M2-8A9 9 0 1 0 8 5A9 9 0 0 1 2-8" fill="#fff0c2"/>`:''}
      <path fill="#fff" fill-opacity=".3" d="M161 29q4-4 10-3q3-8 11-5q8 1 10 5q4-1 10 3zM537 25q5-4 10-3q5-8 11-5q4 0 9 5q5-1 9 3z"/>
      <path fill="#38475d" fill-opacity=".35" d="M0 55Q61 43 112 56T249 55T396 52T511 56T624 52T720 55V73H0Z"/>
      <g fill="#192e41" opacity=".72">${buildings}</g><g fill="#ffda93" fill-opacity=".8">${windows}</g>
      <g color="#102433" fill="currentColor">${landmark(zone)}${rect(0,71,720,11)}</g>
      <path d="M0 79H720" stroke="#61727a" stroke-width="5"/>${open.join('')}
      <g class="local-clock">${labels.join('')}</g>
    </svg>`;
  }
  return { sky };
})();
