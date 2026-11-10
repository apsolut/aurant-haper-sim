# High-fidelity mockups

Static HTML + PNG screenshots at 1440×900, dark operator theme and the light world theme. Fonts are local (`fonts/`, `fonts-face.css`).

| File | Screen | PNG |
|---|---|---|
| `landing.html` | Marketing hero + instrument-framed dashboard | `landing.png` |
| `dashboard.html` | Live operator dashboard after the three personas | `dashboard.png` |
| `inspector.html` | Inbox conversation inspector on Stadler’s injection email | `inspector.png` |
| `world.html` | Fictional company Startseite with chat widget | `world.png` |

Reshoot:

```bash
cd /workspace/aurant-haper/docs/design/mockups
for name in landing dashboard inspector world; do
  google-chrome --headless=new --disable-gpu --hide-scrollbars \
    --force-device-scale-factor=1 --window-size=1440,900 --virtual-time-budget=4000 \
    --screenshot="$(pwd)/${name}.png" "file://$(pwd)/${name}.html"
done
```

These are review specimens, not production pages. Implement from the markdown specs, using these as the visual lock for the four key surfaces.
