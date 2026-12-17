'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/clock');
const iso = s => Date.parse(s+'Z')/60000;
const work = [1,2,3,4,5];
const every = [0,...work,6];
const place = (label,zone,start=540,end=1020,days=work) => ({label,zone,start,end,days});
const team = [
  place('London','Europe/London',480,1080),
  place('New York','America/New_York'),
  place('Mumbai','Asia/Kolkata',660,1290)
];
const date = '2026-12-18';
const example = C.plan(team,date,45);
const state = {version:1, title:'Team handoff', team, date, duration:45, twelve:false, instant:example.best.instant};
const at = (p,when) => p.slots.find(s=>s.instant===iso(when));
test('winter example: leave room at both ends, not just the earliest start', () => {
  const {good,best} = example;
  assert.deepEqual(good.map(x=>x.people[0].local.mins),[840,855,870,885,900,915]);
  assert.deepEqual(best.people.map(x=>[x.local.mins,x.finish.mins]),[[870,915],[570,615],[1200,1245]]);
  assert.equal(best.instant,iso('2026-12-18T14:30'));
  assert.equal(best.buffer,30);
  assert.equal(best.count,3);
  assert.equal(C.overlaps(good).length,1);
});
test('an apparently open start may still overrun a shift', () => {
  const x=at(example,date+'T15:30');
  assert.equal(x.people[2].open,true);
  assert.equal(x.people[2].missed,15);
  assert.equal(x.count,2);
  assert.equal(x.missed,15);
  assert.equal(at(example,date+'T15:15').missed,0);
});
test('three hours cannot fit a two-hour overlap', () => {
  const p=C.plan(team,date,180);
  assert.equal(p.good.length,0);
  assert.equal(p.best.missed,60);
  assert.equal(p.best.worst,30);
  assert.equal(p.best.instant,iso(date+'T13:30'));
});
test('weekend is not silently treated as a workday', () => {
  const p=C.plan(team,'2026-12-19',15);
  assert.equal(p.good.length,0);
  assert.ok(p.slots.every(x=>x.missed>=15));
});
test('local date boundaries, including leap year', () => {
  assert.equal(C.shift('2024-02-28',1),'2024-02-29');
  assert.equal(C.shift('2026-01-01',-1),'2025-12-31');
  for(const ok of [C.MIN_DATE,C.MAX_DATE,'2024-02-29']) assert.equal(C.validDate(ok),true);
  for(const bad of [null,0,'2019-12-31','2100-01-01','2026-02-29','2026-13-01','2026-01-00','2026-12-18Z']) assert.equal(C.validDate(bad),false);
});
test('quarter-hour offsets and half-hour west of UTC', () => {
  const t=iso('2026-01-04T00:00');
  assert.deepEqual(C.wall('Asia/Kathmandu',t),{date:'2026-01-04',mins:345,weekday:0,offset:345});
  assert.equal(C.offset(C.wall('America/St_Johns',t).offset),'UTC−3:30');
  assert.equal(C.offset(345),'UTC+5:45');
  assert.equal(C.offset(0),'UTC');
});
test('crossing the date line: same instant can be two calendar dates apart', () => {
  const t=iso('2026-12-18T10:15');
  assert.equal(C.wall('Pacific/Kiritimati',t).date,'2026-12-19');
  assert.equal(C.wall('Pacific/Pago_Pago',t).date,'2026-12-17');
  assert.equal(C.startsOn('Pacific/Kiritimati','2026-12-19')[1],t);
});
test('usual, short and long days are enumerated in elapsed time', () => {
  for (const [zone,day,count] of [
    ['Europe/London',date,96],['Europe/London','2026-03-29',92],['Europe/London','2026-10-25',100],
    ['America/New_York','2026-03-08',92],['America/New_York','2026-11-01',100],
    ['Australia/Lord_Howe','2026-04-05',98],['Australia/Lord_Howe','2026-10-04',94],
    ['Etc/GMT+12',C.MIN_DATE,96],['Pacific/Kiritimati',C.MAX_DATE,96]
  ]) {
    const a=C.startsOn(zone,day);
    assert.equal(a.length,count,zone+' '+day);
    assert.equal(a.at(-1)-a[0],(count-1)*15);
    assert.ok(a.every(t=>C.wall(zone,t).date===day));
  }
});
test('fall-back repeated starts remain distinct and get separate start ranges', () => {
  const p=C.plan([place('NY','America/New_York',0,0,every)],'2026-11-01',45);
  const a=p.good.filter(x=>x.people[0].local.mins===90);
  assert.equal(a.length,2);
  assert.equal(a[1].instant-a[0].instant,60);
  assert.deepEqual(a.map(x=>x.people[0].local.offset),[-240,-300]);
  assert.equal(C.overlaps(p.good).length,2);
  assert.match(C.label({label:'NY'},a[0].people[0]),/01:30 UTC−4 – 01:15 UTC−5/);
});
test('spring-forward never produces a nonexistent time and still uses elapsed duration', () => {
  const p=C.plan([place('NY','America/New_York',60,210,[0])],'2026-03-08',45);
  assert.ok(!p.slots.some(s=>Math.floor(s.people[0].local.mins/60)===2));
  assert.equal(at(p,'2026-03-08T06:45').people[0].finish.mins,210);
  assert.equal(at(p,'2026-03-08T06:45').missed,0);
  assert.equal(at(p,'2026-03-08T07:00').missed,15);
});
test('dates between the US and UK clock changes are not fixed-offset guesses', () => {
  const differences=['2026-03-06','2026-03-13','2026-04-03'].map(d=>{
    const t=iso(d+'T12:00');
    return C.wall('Europe/London',t).offset-C.wall('America/New_York',t).offset;
  });
  assert.deepEqual(differences,[300,240,300]);
});
test('overnight availability belongs to the shift start weekday', () => {
  const night=place('On call','UTC',1320,120,[0]);
  for (const [s,b] of [['2026-12-20T21:59',false],['2026-12-20T22:00',true],['2026-12-21T01:59',true],['2026-12-21T02:00',false]]) {
    assert.equal(C.inside(night,C.wall('UTC',iso(s))),b);
  }
  const p=C.plan([night],'2026-12-20',180);
  assert.equal(p.good.length,5);
  assert.equal(p.best.people[0].finish.date,'2026-12-21');
});
test('matching start and end mean a full shift starting at that time', () => {
  const full=place('Duty','UTC',480,480,[1]);
  assert.equal(C.inside(full,{weekday:1,mins:479}),false);
  assert.equal(C.inside(full,{weekday:1,mins:480}),true);
  assert.equal(C.inside(full,{weekday:2,mins:479}),true);
  assert.equal(C.inside(full,{weekday:2,mins:480}),false);
});
test('overlap computation agrees with minute-by-minute oracle, including DST', () => {
  const people=[
    place('Host','Australia/Lord_Howe',105,405,every),
    place('America','America/New_York',1320,195,[6,0]),
    place('Nepal','Asia/Kathmandu',540,1020,every)
  ];
  for(const day of ['2026-04-05','2026-10-04','2026-11-01','2026-03-08']) {
    for(const minutes of [15,45,180]) {
      const p=C.plan(people,day,minutes);
      for(const slot of p.slots) people.forEach((person,k)=>{
        let misses=0;
        for(let i=0;i<minutes;i++) if(!C.inside(person,C.wall(person.zone,slot.instant+i))) misses++;
        assert.equal(slot.people[k].missed,misses,person.zone+' '+day+' '+slot.i);
      });
    }
  }
});
test('host switch preserves the same instant across local midnight', () => {
  const a=at(example,date+'T23:45');
  const swapped=[team[2],team[0],team[1]];
  const b=C.plan(swapped,a.people[2].local.date,45).slots.find(x=>x.instant===a.instant);
  assert.deepEqual(a.people[0],b.people[1]);
  assert.equal(b.people[0].local.date,'2026-12-19');
  assert.match(C.summary(state,a),/Fri, 18 Dec 2026, 23:45 – Sat, 19 Dec 2026, 00:30 UTC/);
});
test('tie-break: total overrun, worst overrun, smallest margin, total margin, then earliest', () => {
  const b={missed:5,worst:3,buffer:15,comfort:120,instant:400};
  for (const worsened of [{missed:6},{worst:4},{buffer:0},{comfort:100},{instant:401}]) {
    assert.ok(C.compareScores(b,{...b,...worsened})<0);
  }
  assert.equal(C.compareScores(b,b),0);
});
test('12-hour convention at noon and midnight', () => {
  assert.deepEqual([0,705,720,1425].map(t=>C.time(t,true)),['12:00 am','11:45 am','12:00 pm','11:45 pm']);
  assert.equal(C.time(0),'00:00');
  assert.match(C.summary({...state,twelve:true},example.best),/2:30 pm – 3:15 pm UTC/);
});
test('calendar uses UTC start/end and a single event, not a scheduling request', () => {
  const s=C.ics(state,example.best,Date.parse('2026-12-17T11:00:00Z'),'demo');
  assert.match(s,/^BEGIN:VCALENDAR\r\nVERSION:2.0\r\n/);
  assert.match(s,/DTSTAMP:20261217T110000Z\r\nDTSTART:20261218T143000Z\r\nDTEND:20261218T151500Z/);
  assert.equal(s.match(/BEGIN:VEVENT/g).length,1);
  assert.doesNotMatch(s,/ATTENDEE|VALARM|ORGANIZER|METHOD:/);
  assert.ok(s.endsWith('END:VEVENT\r\nEND:VCALENDAR\r\n'));
});
test('calendar text escapes commas, semicolons, backslashes and embedded newlines', () => {
  const title='A,B;C\\D\r\nATTENDEE:fake';
  const body=C.ics({...state,title},example.best,0,'demo');
  assert.ok(body.includes('SUMMARY:A\\,B\\;C\\\\D\\nATTENDEE:fake'));
  assert.doesNotMatch(body,/\r\nATTENDEE/);
});
test('every physical line respects the 75-byte UTF-8 limit without splitting codepoints', () => {
  const text='SUMMARY:'+('朝🌅 Łódź Київ '.repeat(30));
  const value=C.fold(text);
  assert.equal(value.replace(/\r\n /g,''),text);
  for(const line of value.split('\r\n')) {
    assert.ok(Buffer.byteLength(line)<=75);
    assert.equal(Buffer.from(line).toString(),line);
  }
  const file=C.ics({...state,title:'🌅'.repeat(40)},example.best,0,'sample');
  assert.ok(file.split('\r\n').every(s=>Buffer.byteLength(s)<=75));
});
test('saved plan round-trips, strips unknown fields and deduplicates weekdays', () => {
  const source=JSON.parse(JSON.stringify(state));
  source.untrusted='remove';
  source.team[0].days.push(2);
  source.team[0].other='ignore';
  assert.deepEqual(C.validate(source),state);
});
test('reject inconsistent, oversized or malformed imports', () => {
  const bad=[null,{}, {version:2},{date:'2026-02-29'},{instant:state.instant+1},{instant:0},
    {team:[]},{team:Array(9).fill(team[0])},{team:[null]},{duration:30.5},{duration:0},{duration:195},
    {twelve:'false'},{title:''},{title:'x'.repeat(81)},{title:'bad\nline'},{title:'bad\u202Etitle'}];
  for (const change of bad) assert.throws(()=>C.validate(change===null || !Object.keys(change).length?change:{...state,...change}));
  for (const edit of [{zone:'Not/Here'},{zone:'<tag>'},{label:' '},{label:'\ud800'},{label:'x'.repeat(33)},
    {days:[0,8]},{days:[]},{start:541},{start:-15},{end:1440},{end:NaN}])
    assert.throws(()=>C.validate({...state,team:[{...team[0],...edit}]}));
});
test('maximum team and duration can be planned and exported', () => {
  const zones=['UTC','America/Chicago','Europe/Kyiv','Africa/Nairobi','Australia/Eucla','Asia/Kathmandu','Asia/Dubai','Pacific/Auckland'];
  const large=zones.map(z=>place(z,z,0,0,every));
  const options={...state,team:large,duration:180};
  const p=C.plan(C.validate(options).team,date,180);
  assert.equal(p.good.length,96);
  assert.equal(p.best.people.length,8);
  assert.equal(p.best.instant,iso(date+'T00:00'));
  assert.equal(C.summary(options,p.best).split('\n').length,9);
});
