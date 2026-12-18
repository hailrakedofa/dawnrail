# Dawnrail · offline time zone meeting planner

A call that **starts** inside everyone's working hours can still run late for someone. Drag the orange marker across city skylines to check the entire meeting, then copy the local times or save a calendar event.

[![Dawnrail showing a 45-minute call at 14:30 in London, 09:30 in New York and 20:00 in Mumbai](docs/dawnrail.jpg)](https://github.com/hailrakedofa/dawnrail/blob/main/Dawnrail.html)

## Quick start

1. Open [Dawnrail.html on GitHub](https://github.com/hailrakedofa/dawnrail/blob/main/Dawnrail.html). Click **Download raw file** (the down arrow above the code). The **Raw** text view is not the app.
2. Open the downloaded HTML in a recent desktop browser. No install, sign-in, internet access or local server is needed.
3. Drag any skyline. Pick **Find best time** to return to the best fit for that date. Select a city name to change its time zone, label or hours.

**Try this:** keep the example locations, set the host date to **18 December 2026** and the duration to **45 min**. At **15:30** in London, Mumbai starts at 21:00 but the meeting runs **15 minutes** past the local 21:30 cutoff. **Find best time** moves it to:

| Location | Local meeting | Working hours |
| --- | --- | --- |
| London | 14:30–15:15 | 08:00–18:00 |
| New York | 09:30–10:15 | 09:00–17:00 |
| Mumbai | 20:00–20:45 | 11:00–21:30 |

Six quarter-hour starts work, from 14:00 through 15:15 London time. The suggested one leaves breathing room at both ends. The app opens on the next London weekday, so your starting date may be different.

## Plan a call across time zones

- **Read the rails.** Mint bars are working hours, orange is the full call. A date and an overrun count accompany each clock. The sky is a picture of local clock time, not a daylight forecast.
- **Make it yours.** Pick 1–8 locations and 15–180 minutes. The host sets the date and time controls; switching hosts keeps the selected instant. Search a city or IANA time zone. A custom display name does not change the time zone.
- **Choose another start.** Open **Shared start times** below the timeline to choose any 15-minute start that fits the full meeting. Separate windows are grouped and repeated clock times show their UTC offsets. For the default example, choose 15:15 to move everyone’s clocks and exports to that start without checking the rails by hand.
- **Compare the week.** Each day shows its best start or **No overlap**. A clock icon flags a change in UTC offset at the suggested time compared with the first day. Choose a day to jump to it.
- **Work across midnight.** Select the weekdays on which each shift starts. For 22:00–02:00 on Friday, Saturday at 01:00 is included. Matching start and end mean a full local day from that hour.
- **Use the keyboard.** Focus the ruler. Arrows move 15 minutes, Page Up/Down one elapsed hour, Home/End to the first/last start. The host-time menu is an alternative to dragging.

### Share a time, not your calendar

**Copy times** creates a message with dates, UTC offsets and local ranges. If clipboard access is unavailable, copy from the text box. **Save .ics** writes a one-off UTC event for calendar import. It sends no invitations. **Plan files** saves or reopens a local JSON file; there is no automatic save.

These exports contain the meeting title and location labels. The plan also includes working hours. Review them before sharing. The HTML file makes no network requests and contains no analytics or external assets.

### What “best” means

For each real 15-minute start on the selected host date, Dawnrail counts minutes outside every location's hours. It minimizes the total overrun and then the largest individual overrun. It next prefers the greatest minimum space from shift edges, then the greatest total space, measuring up to two hours on either side. Remaining ties go to the earliest instant. If no time works for everyone, the closest fit is labeled as such.

This is a **working-hours calculator**, not a live calendar. It knows nothing about bookings, holidays or preferences beyond the hours you enter. It flags past times but does not remove them. Time zone rules come from the browser, so keep it updated and confirm future dates when laws change. The host date range is 2020–2099. Some city names share a zone; use the regional IANA name if your city is not listed.

## Build and verify

Node.js 20+ with full ICU is enough to build and run the scheduling tests. No installation step is needed for those commands.

```sh
npm run build
npm test
```

The build assembles the standalone HTML from [readable source](src). The tests reject a stale bundle. See [verification notes](docs/verification.md) for the independent zone comparison and offline browser checks.
