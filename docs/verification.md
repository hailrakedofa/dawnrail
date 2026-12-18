# Checking Dawnrail

The shipped app is `Dawnrail.html`, not a hosted page. Test the exact file you plan to use.

## 1. Reproduce the bundle and check the clock

Use Node 20+ with full ICU. From the project root:

```sh
npm test
```

The first check rebuilds the bundle in memory and compares it with the checked-in file after normalizing line endings and trailing whitespace. If you edited source, run `npm run build` before testing. The build prints the canonical byte count and SHA-256.

The 23 Node tests include the README example, overnight shifts, full shifts, weekends, quarter-hour offsets, repeated/skipped hours, Lord Howe's half-hour transitions, international date line, a minute-by-minute availability check, tie-breaking, JSON validation and UTF-8 iCalendar line folding.

## 2. Compare time zone conversions independently

Optional: Python 3.9+ with the IANA time zone database available to `zoneinfo`.

```sh
python3 tests/zoneinfo_oracle.py
```

The test compares 17 zones at 15-minute intervals across six 48-hour windows around 2026 clock changes. It checks the local date, weekday, wall minutes and UTC offset against the JavaScript engine. A difference can also come from different database versions. This checks the listed sample, not every jurisdiction or future law.

## 3. Exercise the actual HTML offline

Optional test dependencies, not app dependencies. Installing them and downloading the test browser requires a connection unless already cached.

```sh
npm install --no-save --package-lock=false playwright@1.62.1 axe-core@4.14.1
npx playwright install chromium
npm run test:browser
```

To test a separately downloaded copy, pass it as a path:

```sh
node tests/browser.js "/path/to/Dawnrail.html"
```

Set `CHROME` to use an existing Chromium executable. Set `AXE_PATH` for a standalone copy of `axe.min.js`. With `CAPTURE=docs/dawnrail.jpg` the test also captures the opening screen at a fixed example date.

The browser contexts are offline and record HTTP(S) requests, page errors and console errors. The suite clicks, drags, uses the keyboard, simulates touch, changes host and working hours, loads good and malformed plans, downloads and reads a JSON plan and an ICS file, and exercises success and refusal paths with a **stubbed clipboard**. It checks for horizontal clipping and runs automated axe rules on selected screens. Shared-start cases cover six, one and zero fits, separate overnight windows, exact UTC downloads for both occurrences of a repeated clock time, and the skipped spring hour. The picker is also exercised by keyboard and in the emulated touch layout.

### Reference run

- Node 24.24: 23 scheduling and export tests passed.
- Python 3.12: 19,584 time zone comparisons passed.
- Linux Chromium 158, Playwright 1.62.1, axe-core 4.14.1: 210 checks passed, including 60 layout checks and 15 automated accessibility scans; no HTTP(S) requests.

No physical mobile devices, Safari, Firefox, native clipboard, screen reader or calendar-provider import were tested. Automated accessibility checks are not a certification. For a manual calendar check, import a sample into a test calendar and verify start, end and date in a second time zone. No invitations should be sent by Dawnrail.
