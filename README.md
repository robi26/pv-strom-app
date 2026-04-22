# PV Export Dashboard

A tiny PHP web app that visualizes the electricity your home is currently
exporting to the grid. Features a live gauge (0 – 12 kW) and a line chart
of today's export. Data is POSTed in from Home Assistant. No database —
a single JSON file on disk, which resets at midnight.

## Requirements

- PHP 7.4 or newer (no extensions beyond the defaults)
- Any static-capable PHP hosting (shared hosting works)
- Home Assistant with `rest_command` support (core feature)

## Setup

1. Upload all files (except `config.php`, which doesn't exist yet) to your
   web root.
2. Copy the example config and set a token:
   ```
   cp config.example.php config.php
   ```
   Edit `config.php` and replace the placeholder with a long random string.
3. Make sure the `data/` directory is writable by PHP (e.g. `chmod 700 data`).
4. Open the site in your browser — you should see an empty dashboard
   saying "no data yet".

## Home Assistant Configuration

Add to your `configuration.yaml` (replace URL and token):

```yaml
rest_command:
  pv_export_push:
    url: "https://your.host/power.php"
    method: POST
    headers:
      Authorization: "Bearer YOUR_TOKEN_HERE"
      Content-Type: "application/json"
    payload: '{"watts": {{ states(''sensor.pv_exported_power'') | float(0) }}}'

automation:
  - alias: "Push PV export every 30s"
    trigger:
      - platform: time_pattern
        seconds: "/30"
    action:
      - service: rest_command.pv_export_push
```

Replace `sensor.pv_exported_power` with the entity that holds your current
export in watts. If your sensor reports kilowatts, multiply by 1000:
`{{ (states('sensor.pv_exported_power') | float(0)) * 1000 }}`.

Reload automations (or restart Home Assistant). Within 30 s you should
see the gauge move.

## API

### `POST /power.php`

Ingests a new measurement.

- Header: `Authorization: Bearer <API_TOKEN>`
- Body (JSON, preferred):
  ```json
  { "watts": 4200 }
  ```
- Or form-encoded: `watts=4200`
- Responses:
  - `200 {"ok": true, "current": 4200, "updated_at": "..."}`
  - `400` — missing / non-numeric / out-of-range watts
  - `401` — missing or invalid token
  - `405` — wrong method

### `GET /data.php`

Returns the current state for the dashboard. No auth.

```json
{
  "current": 4200,
  "updated_at": "2026-04-22T14:32:05+02:00",
  "date": "2026-04-22",
  "history": [{"t": "2026-04-22T07:15:00+02:00", "w": 180}, ...],
  "max": 12000
}
```

## Local Testing

```
php -S 127.0.0.1:8080
```

Push a few sample values:
```
curl -X POST http://127.0.0.1:8080/power.php \
     -H "Authorization: Bearer YOUR_TOKEN_HERE" \
     -H "Content-Type: application/json" \
     -d '{"watts": 4200}'
```

Then open `http://127.0.0.1:8080/` in a browser.

## How Midnight Reset Works

Every read and write checks `date('Y-m-d')` against the stored `date`
field in `data/today.json`. If they differ, the history is discarded and
a fresh empty state is written. No cron job is needed — the first POST
or page load after midnight performs the reset.

## Notes

- The dashboard polls `data.php` every 5 seconds.
- Values above 12 kW are still stored, but the gauge pegs at 12 kW
  (the chart scales up to fit).
- The `.htaccess` blocks web access to `config.php`, `storage.php`,
  and the `data/` directory. If your host doesn't support `.htaccess`,
  move `config.php` and `data/` outside the web root instead.
