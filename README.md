# Waktu Solat JAKIM (Cinnamon desklet)

Native Linux Mint **Cinnamon** desklet that shows Malaysian Islamic prayer times from the official **JAKIM e-Solat** API.

- UUID: `waktu-solat-jakim@badotolab`
- Prayers: Subuh, Syuruk, Zohor, Asar, Maghrib, Isyak
- Next-prayer highlight and `HH:MM:SS` countdown (Asia/Kuala_Lumpur)
- HTTPS via libsoup (no shell-outs); times are never calculated or altered
- Offline cache of the last successful JAKIM response

## Requirements

- Linux Mint Cinnamon (developed on Cinnamon 6.6 / CJS 115)
- Network access to `www.e-solat.gov.my`

## Download

- Badotolab page: `/waktu-solat-desklet/` (zip + install steps)
- Source: [github.com/cloudberry-py/waktu-solat-desklet](https://github.com/cloudberry-py/waktu-solat-desklet)

## Install (user)

From GitHub:

```bash
git clone https://github.com/cloudberry-py/waktu-solat-desklet.git
mkdir -p ~/.local/share/cinnamon/desklets
cp -a waktu-solat-desklet ~/.local/share/cinnamon/desklets/waktu-solat-jakim@badotolab
rm -rf ~/.local/share/cinnamon/desklets/waktu-solat-jakim@badotolab/.git
```

From a local checkout of this repo:

```bash
mkdir -p ~/.local/share/cinnamon/desklets
rsync -a --delete \
  ./ \
  ~/.local/share/cinnamon/desklets/waktu-solat-jakim@badotolab/ \
  --exclude .git --exclude README.md
```

Or symlink while developing:

```bash
ln -sfn "$(pwd)" \
  ~/.local/share/cinnamon/desklets/waktu-solat-jakim@badotolab
```

Then enable it:

1. Right-click the desktop → **Add desklets** (or open **System Settings → Desklets**)
2. Find **Waktu Solat JAKIM**
3. Add it to the desktop
4. Right-click the desklet → **Configure** to set zone, theme, clock format, etc.

If the desklet does not appear, restart Cinnamon (`Ctrl+Alt+Esc` or run `cinnamon --replace &` from a terminal).

## Configure

| Setting | Default | Notes |
| --- | --- | --- |
| JAKIM zone | `SGR01` | State/district combobox |
| Theme | Dark | Navy / gold or light |
| Clock format | 24h | Or 12h (live clock + prayer times when time format blank) |
| Date format | `ddd D MMM YYYY` | e.g. `Sat 5 Dec 2026` |
| Time format | *(blank)* | Optional; tokens `HH h mm ss A`; blank follows 12h/24h |
| Font size | 12 pt | |
| Refresh | 60 min | Re-fetch from JAKIM |
| Show Syuruk | on | |
| Show Hijri | on | Only when JAKIM provides `hijri` |

## API

```
GET https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat&period=today&zone=SGR01
```

Validated response shape (abbreviated):

```json
{
  "status": "OK!",
  "zone": "SGR01",
  "periodType": "today",
  "prayerTime": [{
    "hijri": "1448-06-25",
    "date": "05-Dis-2026",
    "fajr": "05:54:00",
    "syuruk": "07:04:00",
    "dhuhr": "13:07:00",
    "asr": "16:29:00",
    "maghrib": "19:04:00",
    "isha": "20:18:00"
  }]
}
```

Display names map from JAKIM fields: fajr→Subuh, syuruk→Syuruk, dhuhr→Zohor, asr→Asar, maghrib→Maghrib, isha→Isyak.

Cache files live under `~/.cache/waktu-solat-jakim@badotolab/`.

## Project layout

```
metadata.json
desklet.js
stylesheet.css
settings-schema.json
services/jakim-api.js
services/prayer-time-service.js
services/countdown-service.js
utils/date-utils.js
utils/prayer-utils.js
```

## Troubleshooting

**Desklet missing after install**  
Confirm the folder name is exactly `waktu-solat-jakim@badotolab` and contains `metadata.json` + `desklet.js`. Restart Cinnamon.

**“Network error” / no times**  
Check connectivity to `www.e-solat.gov.my`. The desklet will keep showing the last cached day when available (status: *Offline — cached JAKIM data*).

**Wrong times for my area**  
Open desklet settings and pick the correct JAKIM zone (state/district). Do not edit times manually — they come from JAKIM only.

**Looking Glass errors**  
Press `Ctrl+L` or run Looking Glass from Melange, check the desklet log for stack traces under this UUID.

**Syuruk or Hijri hidden**  
Re-enable the toggles in settings. Hijri only appears when the JAKIM payload includes a `hijri` field.

## License

Use freely for personal Linux Mint setups. JAKIM timetable data remains subject to JAKIM / e-Solat terms.
