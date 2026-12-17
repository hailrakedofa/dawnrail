# Dawnrail · offline meeting planner

**Who this is for:** people trying to agree on a call across cities, including team handoffs, office hours and families on opposite sides of midnight.

**Question:** If a call starts at this instant and lasts the full duration, which local windows can accommodate it?

## Acceptance criteria

- Open one self-contained HTML file without a server, account, calendar permission or network request.
- Start with a realistic example. Drag one instant across city clocks or select it with a keyboard.
- Make an overrun visible even if the call starts inside working hours. Never label a compromise a shared opening.
- Handle overnight shifts, skipped hours and repeated hours. Use elapsed minutes, not subtraction of wall-clock labels.
- Make results portable as local times, a single UTC calendar event and an editable plan. Send nothing automatically.
- Reproduce the distribution file from readable source and test both the scheduling logic and the downloaded interface.

The planner answers a working-hours question. It is not a calendar, an availability service or a source of time-zone legislation.
