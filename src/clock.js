/* All instants are integer UTC minutes. All daily hours are local wall minutes. */
const Clock = (() => {
  'use strict';
  const STEP = 15;
  const MIN_DATE = '2020-01-01', MAX_DATE = '2099-12-31';
  const formats = new Map(), cache = new Map();
  const pad = n => String(n).padStart(2, '0');
  const iso = ms => new Date(ms).toISOString().slice(0, 10);
  const midnight = date => Date.parse(date + 'T00:00:00Z') / 60000;
  const shift = (day, n) => iso((midnight(day) + 1440 * n) * 60000);
  const validDate = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) &&
    d >= MIN_DATE && d <= MAX_DATE && Number.isFinite(midnight(d)) && iso(midnight(d) * 60000) === d;
  const calendarDate = (d, opts) => new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'UTC' }).format(midnight(d) * 60000);
  function formatFor(zone) {
    if (!formats.has(zone)) {
      formats.set(zone, new Intl.DateTimeFormat('en-GB', {
        timeZone: zone, calendar: 'gregory', numberingSystem: 'latn',
        year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }));
    }
    return formats.get(zone);
  }
  function wall(zone, instant) {
    let mem = cache.get(zone);
    if (!mem || mem.size > 12000) {
      if (cache.size >= 20) cache.delete(cache.keys().next().value);
      cache.set(zone, mem = new Map());
    }
    if (!mem.has(instant)) {
      const parts = {};
      for (const p of formatFor(zone).formatToParts(instant * 60000)) {
        if (p.type !== 'literal') parts[p.type] = +p.value;
      }
      const date = parts.year + '-' + pad(parts.month) + '-' + pad(parts.day);
      const day = Date.UTC(parts.year, parts.month - 1, parts.day) / 60000;
      const mins = (parts.hour % 24) * 60 + parts.minute;
      mem.set(instant, { date, mins, weekday: (day / 1440 + 4) % 7, offset: day + mins - instant });
    }
    return mem.get(instant);
  }
  function time(mins, twelve = false) {
    const h = Math.floor(mins / 60);
    return (twelve ? String(h % 12 || 12) : pad(h)) + ':' + pad(mins % 60) +
      (twelve ? (h < 12 ? ' am' : ' pm') : '');
  }
  function offset(mins) {
    return 'UTC' + (mins === 0 ? '' : (mins > 0 ? '+' : '−') + Math.floor(Math.abs(mins) / 60) +
       (mins % 60 ? ':' + pad(Math.abs(mins) % 60) : ''));
  }
  function inside(place, local) {
    const { start, end, days } = place;
    let { mins, weekday } = local;
    if (start < end) return days.includes(weekday) && mins >= start && mins < end;
    // A shift crossing midnight belongs to the day it started on.
    if (mins < end) weekday = (weekday + 6) % 7;
    return days.includes(weekday) && (mins >= start || mins < end);
  }
  function outside(place, t) {
    const first = wall(place.zone, t);
    if (first.offset === wall(place.zone, t + STEP).offset) {
      return inside(place, first) ? 0 : STEP;
    }
    // A few time-zone transitions happen off the quarter-hour boundary.
    let missed = 0;
    for (let n = 0; n < STEP; n++) if (!inside(place, wall(place.zone, t + n))) missed++;
    return missed;
  }
  function startsOn(zone, date) {
    const zero = midnight(date), starts = [];
    for (let t = zero - 840; t < zero + 2160; t += STEP) {
      if (wall(zone, t).date === date) starts.push(t);
    }
    return starts;
  }
  function compareScores(a, b) {
    return a.missed - b.missed || a.worst - b.worst || b.buffer - a.buffer ||
      b.comfort - a.comfort || a.instant - b.instant;
  }
  function plan(team, date, duration) {
    const starts = startsOn(team[0].zone, date);
    if (!starts.length) return { date, slots: [], best: null, good: [] };
    const width = duration / STEP;
    const rows = team.map(place => {
      // Include time on either side, so midnight isn't treated as a hard stop.
      const low = starts[0] - 120, high = starts.at(-1) + duration + 120;
      const points = [0], free = [];
      for (let t = low; t < high; t += STEP) {
        const out = outside(place, t);
        points.push(points.at(-1) + out);
        free.push(out === 0);
      }
      return starts.map(t => {
        const p = (t - low) / STEP;
        const missed = points[p + width] - points[p];
        let buffer = 0;
        if (!missed) {
          for (; buffer < 8; buffer++) {
            if (!free[p - buffer - 1] || !free[p + width + buffer]) break;
          }
        }
        return {
          local: wall(place.zone, t), finish: wall(place.zone, t + duration),
          open: free[p], missed, buffer: buffer * STEP
        };
      });
    });
    const slots = starts.map((instant, i) => {
      const people = rows.map(row => row[i]);
      return {
        i, instant, people,
        missed: people.reduce((n, r) => n + r.missed, 0), worst: Math.max(...people.map(p => p.missed)),
        comfort: people.reduce((n, r) => n + r.buffer, 0),
        buffer: Math.min(...people.map(p => p.buffer)), count: people.filter(p => !p.missed).length
      };
    });
    const best = slots.reduce((a, b) => compareScores(a, b) <= 0 ? a : b);
    return { date, slots, best, good: slots.filter(x => x.missed === 0) };
  }
  function overlaps(good) {
    const runs = [];
    for (const s of good) {
      const previous = runs.at(-1);
      if (previous && previous.last.instant + STEP === s.instant &&
        previous.last.people[0].local.offset === s.people[0].local.offset) previous.last = s;
      else runs.push({ first: s, last: s });
    }
    return runs;
  }
  const label = (place, who, twelve = false) => {
    const { local: a, finish: b } = who;
    const day = date => calendarDate(date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    const changed = a.offset !== b.offset;
    return place.label + ' · ' + day(a.date) + ', ' + time(a.mins, twelve) + (changed ? ' ' + offset(a.offset) : '') +
      ' – ' + (b.date === a.date ? '' : day(b.date) + ', ') + time(b.mins, twelve) +
      ' ' + offset(b.offset) + ' (' + place.zone + ')';
  };
  function summary(state, slot) {
    const { title, duration, team, twelve } = state;
    return [title + ' · ' + duration + ' min', ...team.map((p, i) => label(p, slot.people[i], twelve))].join('\n');
  }
  function icalText(value) {
    return value.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\r\n|\r|\n/g, '\\n');
  }
  function fold(line) {
    // RFC 5545 section 3.1: 75 octets per physical line, including the continuation space.
    const encoder = new TextEncoder();
    let current = '', size = 0;
    for (const chr of line) {
      const bytes = encoder.encode(chr).length;
      if (size + bytes > 75) { current += '\r\n '; size = 1; }
      current += chr; size += bytes;
    }
    return current;
  }
  const stamp = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  function ics(state, slot, now, uid) {
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dawnrail//Offline Meeting Planner 1.0//EN',
      'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', 'UID:' + uid + '@dawnrail.invalid',
      'DTSTAMP:' + stamp(now), 'DTSTART:' + stamp(slot.instant * 60000),
      'DTEND:' + stamp((slot.instant + state.duration) * 60000),
      'SUMMARY:' + icalText(state.title),
      'DESCRIPTION:' + icalText(summary(state, slot)), 'END:VEVENT', 'END:VCALENDAR'
    ];
    return lines.map(fold).join('\r\n') + '\r\n';
  }
  const textOk = (s, n) => typeof s === 'string' && s.trim().length > 0 && s.length <= n &&
    !/[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/.test(s) &&
    !/[\ud800-\udfff]/u.test(s);
  function validate(raw) {
    const bad = msg => { throw new Error(msg); };
    if (!raw || raw.version !== 1 || !Array.isArray(raw.team) || raw.team.length < 1 || raw.team.length > 8)
      bad('Choose a Dawnrail plan with 1 to 8 locations.');
    if (!validDate(raw.date) || !textOk(raw.title, 80) || typeof raw.twelve !== 'boolean' ||
        !Number.isInteger(raw.duration) || raw.duration < STEP || raw.duration > 180 || raw.duration % STEP)
      bad('Check the meeting title, date or length in this plan.');
    const team = raw.team.map(p => {
      if (!p || !textOk(p.label, 32) || !textOk(p.zone, 70) ||
          !/^[A-Za-z_+-]+(?:\/[\w+-]+){1,2}$|^UTC$/.test(p.zone))
        bad('Check the city names and time zones in this plan.');
      try { formatFor(p.zone); } catch { bad('Your browser does not recognize ' + p.zone + '.'); }
      if (![p.start, p.end].every(x => Number.isInteger(x) && x >= 0 && x < 1440 && !(x % STEP)) ||
          !Array.isArray(p.days) || !p.days.length || p.days.length > 7 ||
          !p.days.every(x => Number.isInteger(x) && x >= 0 && x < 7))
        bad('Check the working hours and days in this plan.');
      return { label: p.label.trim(), zone: p.zone, start: p.start, end: p.end, days: [...new Set(p.days)] };
    });
    if (!Number.isSafeInteger(raw.instant) || !startsOn(team[0].zone, raw.date).includes(raw.instant))
      bad('This plan’s start time no longer matches the host date.');
    return {
      version: 1, team, title: raw.title.trim(), twelve: raw.twelve, duration: raw.duration,
      date: raw.date, instant: raw.instant
    };
  }
  return { STEP, MAX_DATE, MIN_DATE, pad, shift, validDate, calendarDate, formatFor, wall, time, offset,
    inside, outside, startsOn, compareScores, plan, overlaps, label, summary, ics, fold, validate, textOk };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Clock;
