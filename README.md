# Eye Candy Open Mics

Comedy open mics in New York City, by day of the week. A static site with no build step, served by GitHub Pages.

## Updating the list

Edit `mics.csv` and commit. The site shows the change once GitHub Pages finishes deploying.

| Column | What goes in it |
| --- | --- |
| `day` | Full day name, such as `Monday` |
| `name` | Name of the mic |
| `biweekly` | `true` or `false` |
| `time` | Start time in 24-hour form, such as `18:30` |
| `venue`, `address` | Used on the page and in calendar events |
| `maps_url` | Google Maps link |
| `instagram_url` | Leave empty to hide the button |

Put a value in double quotes if it contains a comma.

Dates are worked out in the browser in New York time and are always the next upcoming one. Calendar events last 90 minutes, set by `EVENT_MINUTES` in `app.js`.

## Running it locally

```
python3 -m http.server
```

Then open http://localhost:8000.

## Credits

Mic list compiled by [Jenny Gorelick](https://www.instagram.com/jennycestquoi/) for [Eye Candy](https://www.instagram.com/eyecandycomedy/). Site maintained by [Akshay Sampath](https://www.instagram.com/akshaypsa/). Fonts are Big Shoulders Display and Instrument Sans, under the SIL Open Font License (see `fonts/`).
