(() => {
  'use strict';
  const { STEP, MIN_DATE, MAX_DATE, shift, validDate, calendarDate, wall, time, offset, plan, validate } = Clock;
  const $ = id => document.getElementById(id);
  const paths = {
    pencil:'M15 5l4 4M4 20l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15z',
    help:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5M12 17h.01',
    folder:'M3 18V5a1 1 0 0 1 1-1h6l3 3h7a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18',
    back:'M14 6l-6 6 6 6',next:'M10 6l6 6-6 6',plus:'M12 4v16M4 12h16',
    center:'M12 2v4m0 12v4M2 12h4m12 0h4M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    copy:'M10 8h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2zM15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a1 1 0 0 0 1 1h1',
    calendar:'M4 5h16a1 1 0 0 1 1 1v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a1 1 0 0 1 1-1zM8 3v4m8-4v4M3 10h18m-9 3v5m-2.5-2.5h5',
    check:'M5 12l5 5L20 7',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
    down:'M12 3v13M6 10l6 6 6-6M4 16v4h16v-4',close:'M6 6l12 12M18 6L6 18'
  };
  const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;
  for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon);
  for (const el of document.querySelectorAll('[data-close]')) {
    if (!el.textContent) el.innerHTML = icon('close');
    el.addEventListener('click', () => el.closest('dialog').close());
  }
  const html = s => String(s).replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x]);
  const option = (key, text) => `<option value="${html(key)}">${html(text)}</option>`;
  const week = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const fullDay = d => calendarDate(d, { weekday:'short', day:'numeric', month:'short', year:'numeric' });
  const shortDay = d => calendarDate(d, { weekday:'short', day:'numeric', month:'short' });
  const fmt = mins => time(mins, state.twelve);
  const host = () => state.team[0];
  const initial = () => {
    const now = Math.floor(Date.now()/60000);
    let date = shift(wall('Europe/London', now).date, 1);
    while ([0,6].includes(new Date(date+'T00:00:00Z').getUTCDay())) date = shift(date, 1);
    const site = (label, zone, start, end) => ({ label, zone, start, end, days:[1,2,3,4,5] });
    return {
      version:1, title:'Team handoff', date, twelve:false, duration:45,
      team:[site('London','Europe/London',480,1080),site('New York','America/New_York',540,1020),site('Mumbai','Asia/Kolkata',660,1290)]
    };
  };
  let state = initial(), current, selected, sharedRuns, days, toastTimer, liveTimer;
  const toast = msg => {
    clearTimeout(toastTimer); $('toast').textContent = msg; $('toast').hidden = false;
    toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3400);
  };
  const setPressed = (el, value) => el.setAttribute('aria-pressed', String(value));
  const setText = (id, text) => { $(id).textContent = text; };
  const hours = p => p.start === p.end ? '24 h from '+fmt(p.start) : fmt(p.start) + '–' + fmt(p.end) + (p.end < p.start ? ' +1' : '');
  const repeated = (p, s) => p.slots.some(x => x.i !== s.i && x.people[0].local.mins === s.people[0].local.mins);
  function startLabel(p, slot) {
    const a = slot.people[0].local;
    return fmt(a.mins) + (repeated(p, slot) ? ' ' + offset(a.offset) : '');
  }
  function timeOptions() {
    $('hostTime').classList.toggle('fold',current.slots.length>96);
    $('hostTime').innerHTML = current.slots.map(s => option(s.i, startLabel(current, s))).join('');
    $('hostTime').value = selected.i;
    $('length').value = state.duration;
    $('date').value = state.date;
    setText('displayDate', fullDay(state.date));
    $('prev').disabled = state.date === MIN_DATE;
    $('next').disabled = state.date === MAX_DATE;
    $('dateLabel').title = 'Date in ' + host().label;
    $('hostClock').title = host().label + ' · ' + host().zone;
    setText('eventTitle', state.title);
    $('rename').setAttribute('aria-label', state.title + ' – change meeting title');
    $('rename').title = 'Change meeting title';
    setPressed($('h12'), state.twelve); setPressed($('h24'), !state.twelve);
  }
  function sharedOptions() {
    const count = current.good.length;
    setText('sharedCount', !count ? 'No shared starts' : count + (count === 1 ? ' start' : ' starts') +
      (sharedRuns.length > 1 ? ' in ' + sharedRuns.length + ' windows' : ''));
    setText('sharedNote', count ? 'Each start fits the full ' + state.duration + '-minute meeting in every location’s working hours.' :
      'No start fits the full ' + state.duration + '-minute meeting on this date. Try another date or a shorter duration.');
    setText('sharedLabel', 'Choose a start in ' + host().label);
    $('sharedControl').hidden = !count;
    $('sharedTime').innerHTML = '<option value="" disabled>Select a shared start</option>' +
      sharedRuns.map(({first,last}) => {
        const label = first.i === last.i ? startLabel(current,first) :
          startLabel(current,first) + ' – ' + startLabel(current,last);
        const options = current.slots.slice(first.i,last.i+1).map(s => option(s.i,startLabel(current,s))).join('');
        return '<optgroup label="' + html(label) + '">' + options + '</optgroup>';
      }).join('');
  }
  function buildBoard() {
    const n = current.slots.length;
    setText('count', state.team.length + (state.team.length === 1 ? ' location' : ' locations'));
    $('axis').setAttribute('aria-valuemax', String(n-1));
    $('ticks').innerHTML = current.slots.map((s, i) => {
      const m = s.people[0].local.mins;
      if (m % 180 || (i && i < 5) || i > n-5) return '';
      return `<span style="left:${i/n*100}%" aria-hidden="true">${state.twelve?(m/60%12||12)+(m<720?'a':'p'):Clock.pad(m/60)}</span>`;
    }).join('');
    $('places').innerHTML = state.team.map((p,i) => `
      <div class="place">
        <button class="city" data-city="${i}" title="${html(p.zone)} · Edit location">
          <span class="cityname"><strong>${html(p.label)}</strong>${i?'':'<span class="host">Host</span>'}${icon('pencil')}</span>
          <span class="cityinfo" id="info${i}"></span><span class="sr">Edit location and hours</span>
        </button>
        <div class="track" aria-hidden="true">${Sky.sky(i,current.slots,p.zone,state.twelve)}<span class="strip"></span></div>
        <div class="local" id="local${i}"></div>
      </div>`).join('');
    $('add').disabled = state.team.length >= 8;
    $('add').title = $('add').disabled ? 'Up to 8 locations' : 'Add another location';
  }
  function weekBoard() {
    setText('weekTitle',days.length===7 ? 'The next seven days' : 'Remaining dates');
    setText('weekHint','Best starts in '+host().label+' · '+state.duration+' min');
    $('days').innerHTML = days.map((p, i) => {
      if (!p.best) return '';
      const changed = p.best.people.some((s, j) => s.local.offset !== days[0].best.people[j].local.offset);
      const day = shortDay(p.date);
      const suggestion = p.good.length ? startLabel(p,p.best) : 'No overlap';
      const hint = (p.good.length ? p.good.length + ' start' + (p.good.length !== 1 ? 's' : '') + ' fit' : 'Closest: '+startLabel(p,p.best)) +
        (changed ? ' · UTC offset changes for at least one location' : '');
      return `<button class="day${p.good.length?'':' off'}" data-date="${p.date}" aria-pressed="${i===0}"
        title="${html(hint)}">
        <span>${day}</span><strong>${suggestion}</strong><span class="sr">${html(hint)}</span>${changed?' <span class="mark">'+icon('clock')+'</span>':''}</button>`;
    }).join('');
    $('days').scrollLeft = 0;
    const hint = $('days').querySelector('.mark') ?
      ' A clock marks changed UTC offsets compared with the first day.' : '';
    setText('weekNote','Select a date for its best time.' + hint + ' Sky colors show clock hours, not actual daylight.');
  }
  function avoidTickOverlap() {
    // Use the rendered center: the CSS clamp, fonts and breakpoints can move it.
    const knob = $('knob').getBoundingClientRect();
    const ticks = [...$('ticks').children];
    const spans = ticks.map(tick => tick.getBoundingClientRect());
    const gap = 8;
    ticks.forEach((tick,i) => {
      const span = spans[i];
      tick.style.visibility = span.left < knob.right + gap && span.right > knob.left - gap ? 'hidden' : 'visible';
    });
  }
  function update(i) {
    selected = current.slots[Math.max(0, Math.min(i, current.slots.length-1))];
    state.instant = selected.instant;
    const n = current.slots.length;
    const pos = (selected.i/n*100).toFixed(3) + '%';
    const width = (Math.min(state.duration/STEP,n-selected.i)/n*100).toFixed(3) + '%';
    const board = $('panel').querySelector('.board');
    board.style.setProperty('--pos',pos); board.style.setProperty('--span',width);
    board.style.setProperty('--knob', 'clamp(var(--safe),' + pos + ',100% - var(--safe))');
    $('hostTime').value = selected.i;
    $('sharedTime').value = selected.missed ? '' : String(selected.i);
    const now = selected.people[0].local;
    setText('knob', fmt(now.mins));
    board.style.setProperty('--safe', state.twelve ? '52px' : '39px');
    avoidTickOverlap();
    $('axis').setAttribute('aria-valuenow', String(selected.i));
    $('axis').setAttribute('aria-valuetext', startLabel(current,selected) + ' in ' + host().label +
      ', ' + selected.count + ' of ' + state.team.length + ' locations available');
    const warnings = [];
    if (selected.instant < Math.floor(Date.now()/60000)) warnings.push('This start is in the past.');
    if (n !== 96) warnings.push('The host day is ' + n/4 + ' hours long because the clock changes.');
    if (selected.i + state.duration / STEP > n) warnings.push('The meeting continues past the host’s midnight.');
    selected.people.forEach((who,j) => {
      const place = state.team[j], a = who.local, b = who.finish;
      const change = a.offset !== b.offset;
      const extra = b.date !== a.date ? ' +1' : '';
      const detail = who.missed ? who.missed + ' min out' : 'In hours';
      setText('info'+j, offset(a.offset)+' · '+hours(place).replace(/ (am|pm)/g,'\u00a0$1'));
      const local = $('local'+j);
      local.title = Clock.label(place, who, state.twelve) + ' · ' + detail;
      local.innerHTML = `<strong class="${state.twelve?'short':''}">${fmt(a.mins)}<span class="finish"> – ${fmt(b.mins)}${extra}</span></strong>
        <small>${shortDay(a.date)} · <span class="${who.missed?'miss':'fit'}">${detail}</span></small>`;
      if (change) warnings.push(place.label + ': the clock changes from ' + offset(a.offset) + ' to ' + offset(b.offset) + ' during this meeting.');
    });
    $('warnings').hidden = !warnings.length;
    setText('warnings', warnings.join(' '));
    const all = !selected.missed;
    $('badge').innerHTML = icon(all?'check':'clock');
    $('badge').classList.toggle('warn', !all);
    const count = state.team.length;
    const verdict = all ? (count>1?'Works for everyone':'Within working hours') : selected.count + ' of ' + count + ' in working hours';
    setText('verdict',verdict);
    let explain;
    if (!current.good.length) {
      explain = selected.i===current.best.i ? 'Closest fit on this date. No start fits all working hours.' :
        'No shared start on this date. Find best time to minimize overruns.';
    } else if (!all) {
      explain = 'Try ' + startLabel(current,current.best) + ' in ' + host().label + ' to fit everyone.';
    } else {
      const run = sharedRuns.find(r => r.first.i <= selected.i && selected.i <= r.last.i);
      const start = startLabel(current, run.first), end = startLabel(current,run.last);
      explain = start === end ? 'Start at '+start : 'Start between '+start+' and '+end;
      explain += ' in '+host().label+'.';
      if (sharedRuns.length>1) explain += ' See Shared start times for other windows.';
    }
    setText('explain', explain);
    $('best').title = 'Jump to ' + startLabel(current,current.best) + ' in ' + host().label;
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => setText('live',verdict+'. '+Clock.summary(state,selected)),180);
  }
  function refresh(instant) {
    current = plan(state.team, state.date, state.duration);
    if (!current.best) throw new Error('This date does not exist in the selected host time zone.');
    days = [current];
    for (let n=1;n<7;n++) {
      const date = shift(state.date,n);
      if (date <= MAX_DATE) days.push(plan(state.team,date,state.duration));
    }
    selected = current.slots.find(x=>x.instant===instant) || current.best;
    sharedRuns = Clock.overlaps(current.good);
    timeOptions(); sharedOptions(); buildBoard(); update(selected.i); weekBoard();
  }
  function changeDate(d) {
    if (!validDate(d)) { $('date').value=state.date; return; }
    state.date = d;
    refresh();
  }
  function jumpToBest() {
    update(current.best.i);
    toast((current.good.length?'Best start: ':'Closest start: ') + startLabel(current,current.best) + ' in ' + host().label);
  }
  $('length').innerHTML = Array.from({length:12},(_,n)=>option(15+n*15,(n+1)*15+' min')).join('');
  $('length').onchange = e => { state.duration = Number(e.target.value); refresh(state.instant); };
  $('hostTime').onchange = e => update(Number(e.target.value));
  $('sharedTime').onchange = e => {
    if (e.target.value === '') return;
    const index = Number(e.target.value);
    if (current.slots[index]?.missed === 0) update(index);
  };
  $('h12').onclick = () => { state.twelve = true; refresh(state.instant); };
  $('h24').onclick = () => { state.twelve = false; refresh(state.instant); };
  $('date').onchange = e => changeDate(e.target.value);
  $('date').onblur = () => { if (!validDate($('date').value)) $('date').value = state.date; };
  $('prev').onclick = () => changeDate(shift(state.date,-1));
  $('next').onclick = () => changeDate(shift(state.date,1));
  $('best').onclick = jumpToBest;
  $('days').onclick = e => { const btn = e.target.closest('[data-date]'); if(btn){ changeDate(btn.dataset.date); $('days').querySelector('button').focus({preventScroll:true}); } };
  $('axis').onkeydown = e => {
    const indices = { ArrowLeft:-1, ArrowRight:1, ArrowUp:1, ArrowDown:-1, PageUp:4, PageDown:-4 };
    if (e.key === 'Home') update(0);
    else if (e.key === 'End') update(current.slots.length-1);
    else if (Object.hasOwn(indices,e.key)) update(selected.i + indices[e.key]);
    else return;
    e.preventDefault();
  };
  let drag;
  function point(e) {
    if (!drag || drag.pointer !== e.pointerId) return;
    const rect = drag.track.getBoundingClientRect();
    const item = Math.round((e.clientX-rect.left-drag.delta)/rect.width*current.slots.length);
    if (item!==selected.i) update(item);
  }
  $('panel').onpointerdown = e => {
    const track = e.target.closest('.track,.axis');
    if (!track || e.button !== 0 || !e.isPrimary) return;
    const box = track.getBoundingClientRect();
    const delta = e.target.closest('#knob') ? e.clientX - box.left - selected.i * box.width/current.slots.length : 0;
    track.setPointerCapture(e.pointerId);
    drag = { track, pointer:e.pointerId, delta }; point(e);
  };
  $('panel').onpointermove = point;
  $('panel').onpointerup = e => { if (drag && drag.pointer===e.pointerId) {point(e); drag=null;} };
  $('panel').onpointercancel = $('panel').onlostpointercapture = () => { drag=null; };
  $('places').onclick = e => { const btn=e.target.closest('[data-city]');if (btn) edit(Number(btn.dataset.city)); };
  $('add').onclick = () => edit(-1);
  $('help').onclick = () => $('tips').showModal();
  $('rename').onclick = () => {
    $('titleInput').value = state.title; setText('nameError',''); $('nameBox').showModal(); $('titleInput').select();
  };
  $('nameForm').onsubmit = e => {
    e.preventDefault();
    const val = $('titleInput').value.trim();
    if (!Clock.textOk(val,80)) return setText('nameError','Enter 1–80 printable characters.');
    state.title=val; timeOptions(); $('nameBox').close(); $('rename').focus();
  };
  const aliases = [
    ['San Francisco','America/Los_Angeles'], ['Seattle','America/Los_Angeles'], ['San Diego','America/Los_Angeles'],
    ['Portland','America/Los_Angeles'], ['Las Vegas','America/Los_Angeles'], ['Vancouver','America/Vancouver'],
    ['Washington DC','America/New_York'], ['Boston','America/New_York'], ['Atlanta','America/New_York'],
    ['Miami','America/New_York'], ['Philadelphia','America/New_York'], ['Dallas','America/Chicago'],
    ['Austin','America/Chicago'], ['Houston','America/Chicago'], ['Minneapolis','America/Chicago'],
    ['Ottawa','America/Toronto'], ['Montréal','America/Toronto'], ['Calgary','America/Edmonton'],
    ['Rio de Janeiro','America/Sao_Paulo'], ['Manchester','Europe/London'], ['Edinburgh','Europe/London'],
    ['Munich','Europe/Berlin'], ['Frankfurt','Europe/Berlin'], ['Hamburg','Europe/Berlin'],
    ['Barcelona','Europe/Madrid'], ['Milan','Europe/Rome'], ['Lyon','Europe/Paris'],
    ['Kyiv','Europe/Kyiv'], ['Kharkiv','Europe/Kyiv'], ['Lviv','Europe/Kyiv'], ['Odesa','Europe/Kyiv'],
    ['Mumbai','Asia/Kolkata'], ['Bengaluru','Asia/Kolkata'], ['Bangalore','Asia/Kolkata'],
    ['New Delhi','Asia/Kolkata'], ['Delhi','Asia/Kolkata'], ['Hyderabad','Asia/Kolkata'],
    ['Chennai','Asia/Kolkata'], ['Kolkata','Asia/Kolkata'], ['Pune','Asia/Kolkata'],
    ['Beijing','Asia/Shanghai'], ['Shenzhen','Asia/Shanghai'], ['Osaka','Asia/Tokyo'],
    ['Cape Town','Africa/Johannesburg'], ['Abu Dhabi','Asia/Dubai'], ['Auckland','Pacific/Auckland'],
    ['Wellington','Pacific/Auckland'], ['UTC','UTC']
  ];
  const zones = typeof Intl.supportedValuesOf==='function' ? Intl.supportedValuesOf('timeZone') :
    ['Europe/London','America/New_York','Asia/Tokyo','Asia/Singapore','Europe/Paris','Europe/Warsaw',
      'Europe/Berlin','Asia/Kathmandu','Asia/Kolkata','Australia/Sydney','America/Denver','Africa/Lagos'];
  // Some engines expose historical IANA links even when they accept the modern spelling.
  const modern = new Map([['Europe/Kiev','Europe/Kyiv'],['Asia/Calcutta','Asia/Kolkata'],
    ['Asia/Katmandu','Asia/Kathmandu'],['Asia/Rangoon','Asia/Yangon']]);
  function preferredZone(zone) {
    const candidate = modern.get(zone);
    if (!candidate) return zone;
    try { Clock.formatFor(candidate); return candidate; } catch { return zone; }
  }
  const previewName = zone => (modern.get(zone)||zone).split('/').at(-1).replaceAll('_',' ');
  const localZone = preferredZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  const base = [...aliases,...zones.map(preferredZone).map(z=>[previewName(z),z]),[previewName(localZone),localZone]];
  const normalize = s => s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[_/-]/g,' ');
  let editing, choices;
  function cityMenu(filter, firstChoice) {
    const word = normalize(filter.trim());
    const matches=choices.map(([name,zone],i)=>({ i, name, zone,
      rank:normalize(name)===word?0:normalize(name).startsWith(word)?1:2
    })).filter(x=>!word||normalize(x.name+' '+x.zone).includes(word));
    if (word) matches.sort((a,b)=>a.rank-b.rank);
    $('zone').innerHTML = matches.length ? matches.map(x=>option(x.i,x.name+' · '+x.zone+(x.zone===localZone?' · device zone':''))).join('') :
      option('', 'No match – try a nearby city');
    $('zone').disabled = !matches.length;
    if (firstChoice !== undefined) $('zone').value = firstChoice;
    else if (matches.length) $('city').value=matches[0].name;
    $('commitCity').disabled = !matches.length;
  }
  $('filter').oninput = e => { cityMenu(e.target.value); setText('placeError',''); };
  $('zone').onchange = () => { if ($('zone').value!=='') $('city').value = choices[+$('zone').value][0]; };
  function hourHint() {
    const a=+$('opens').value,b=+$('closes').value;
    setText('hoursHint',a===b?'Same times: available for a full day from this hour.':
      a>b?'Overnight: this shift ends the following day.':'Hours use this location’s clock.');
  }
  $('opens').onchange=$('closes').onchange=hourHint;
  function edit(i) {
    editing=i;
    const p=i>=0?state.team[i]:{ label:previewName(localZone), zone:localZone, start:540, end:1020, days:[1,2,3,4,5] };
    choices = [...new Map([...base,[p.label,p.zone]].filter(([,z])=>{
      try {Clock.formatFor(z);return true;} catch {return false;}
    }).map(x=>[x.join('|'),x])).values()].sort((a,b)=>a[0].localeCompare(b[0],'en'));
    setText('placeError',''); setText('editHeading',i>=0?'Edit location':'Add location');
    $('filter').value='';
    cityMenu('', choices.findIndex(x=>x[1]===p.zone && x[0]===p.label));
    $('city').value=p.label;
    $('opens').innerHTML=$('closes').innerHTML=Array.from({length:96},(_,n)=>option(n*STEP,fmt(n*STEP))).join('');
    $('opens').value=p.start; $('closes').value=p.end; hourHint();
    $('weekday').innerHTML = [1,2,3,4,5,6,0].map(d=>`<button type="button" data-day="${d}" title="${week[d]}" aria-pressed="${p.days.includes(d)}">${week[d].slice(0,2)}<span class="sr">${week[d].slice(2)}</span></button>`).join('');
    $('host').checked=i===0; $('host').disabled=i===0;
    $('remove').hidden=i<0 || state.team.length===1;
    $('edit').showModal(); $(i<0?'filter':'city').focus();
  }
  $('weekday').onclick = e => {
    const btn=e.target.closest('[data-day]');
    if (btn) setPressed(btn,btn.getAttribute('aria-pressed')!=='true');
  };
  function replaceTeam(team, index) {
    try {
      const date=wall(team[0].zone,state.instant).date;
      if (!validDate(date)) throw new Error('Change the date before changing the host at this calendar boundary.');
      state=validate({...state,team,date}); $('edit').close(); refresh(state.instant);
      if (index<0) $('add').focus({preventScroll:true});
      else $('places').querySelector('[data-city="'+index+'"]').focus({preventScroll:true});
    } catch (err) { setText('placeError',err.message); }
  }
  $('placeForm').onsubmit = e => {
    e.preventDefault();
    if ($('zone').value==='') return setText('placeError','Choose a time zone.');
    const label=$('city').value.trim();
    if (!Clock.textOk(label,32)) return setText('placeError','Enter a display name of 1–32 printable characters.');
    const days=[...$('weekday').querySelectorAll('button[aria-pressed=true]')].map(b=>+b.dataset.day);
    if (!days.length) return setText('placeError','Choose at least one available day.');
    const place={label,zone:choices[+$('zone').value][1],days,start:+$('opens').value,end:+$('closes').value};
    const team=state.team.slice();
    const index = editing===-1 ? team.length : editing;
    team[index] = place;
    if ($('host').checked && index>0) team.unshift(...team.splice(index,1));
    replaceTeam(team,$('host').checked?0:index);
  };
  $('remove').onclick = () => {
    if (editing<0||state.team.length===1) return;
    replaceTeam(state.team.filter((_,i)=>i!==editing),-1);
  };
  function download(data, name, type) {
    const url=URL.createObjectURL(new Blob([data],{type}));
    const a=document.createElement('a'); a.href=url; a.download=name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  $('copy').onclick = async () => {
    const text=Clock.summary(state,selected);
    try { await navigator.clipboard.writeText(text); toast('Meeting times copied'); }
    catch { $('textOutput').value=text; $('manual').showModal(); $('textOutput').select(); }
  };
  $('save').onclick = () => {
    const uid=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
    download(Clock.ics(state,selected,Date.now(),uid),'Dawnrail-'+state.date+'.ics','text/calendar;charset=utf-8');
    toast('Calendar file prepared. No invitations sent.');
  };
  $('files').onclick = () => {setText('fileError','');$('planBox').showModal();};
  $('savePlan').onclick = () => {
    download(JSON.stringify(state,null,2)+'\n','Dawnrail-'+state.date+'.json','application/json');
    $('planBox').close(); toast('Plan file prepared');
  };
  $('loadPlan').onclick = () => $('file').click();
  $('file').onchange = async e => {
    const file=e.target.files[0]; e.target.value=''; if (!file) return;
    try {
      if (file.size>32768) throw new Error('Choose a Dawnrail JSON plan smaller than 32 KB.');
      const next=validate(JSON.parse(await file.text()));
      state=next; $('planBox').close(); refresh(state.instant); toast('Plan loaded');
    } catch (err) { setText('fileError',err instanceof SyntaxError ? 'This file is not valid JSON.' : err.message); }
  };
  $('demo').onclick = () => {
    if (confirm('Replace this plan with the example? Unsaved changes will be lost.')) {
      state=initial(); $('planBox').close(); refresh(); toast('Example restored');
    }
  };
  refresh();
  const rulerResize = new ResizeObserver(avoidTickOverlap);
  rulerResize.observe($('axis')); rulerResize.observe($('knob'));
  window.addEventListener('resize', avoidTickOverlap);
})();
