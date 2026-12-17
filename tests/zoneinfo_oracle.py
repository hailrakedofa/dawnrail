"""Optional independent comparison of Clock.wall against system zoneinfo."""
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import subprocess
from zoneinfo import ZoneInfo


def main():
    zones = [
        "UTC", "Europe/Kyiv", "Europe/London", "Europe/Lisbon", "America/St_Johns",
        "America/New_York", "America/Los_Angeles", "America/Phoenix", "Asia/Kolkata",
        "Asia/Kathmandu", "Asia/Tokyo", "Africa/Lagos", "Australia/Eucla",
        "Australia/Lord_Howe", "Pacific/Kiritimati", "Pacific/Auckland", "Pacific/Pago_Pago",
    ]
    dates = ["2026-03-08", "2026-03-29", "2026-04-05", "2026-10-04", "2026-10-25", "2026-11-01"]
    start = [datetime.fromisoformat(date).replace(tzinfo=timezone.utc) for date in dates]
    instants = [day + timedelta(minutes=15 * n) for day in start for n in range(-48, 144)]
    js = """
    const clock = require('./src/clock');
    const {zones,times} = JSON.parse(require('node:fs').readFileSync(0,'utf8'));
    const values = zones.map(zone=>times.map(t=>clock.wall(zone,t)));
    process.stdout.write(JSON.stringify(values));
    """
    payload = json.dumps({"zones": zones, "times": [int(t.timestamp() // 60) for t in instants]})
    actual = json.loads(subprocess.check_output(
        ["node", "-e", js], cwd=Path(__file__).resolve().parents[1], input=payload, text=True
    ))
    for row, zone in enumerate(zones):
        tz = ZoneInfo(zone)
        for i, t in enumerate(instants):
            local = t.astimezone(tz)
            expected = {
                "date": local.date().isoformat(),
                "mins": local.hour * 60 + local.minute,
                "weekday": local.isoweekday() % 7,
                "offset": int(local.utcoffset().total_seconds() // 60),
            }
            if expected != actual[row][i]:
                raise AssertionError((zone, t, expected, actual[row][i]))
    print(f"{len(zones) * len(instants):,} zoneinfo comparisons passed across {len(zones)} zones.")


if __name__ == "__main__":
    main()
