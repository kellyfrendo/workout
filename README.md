# Kelly · 20-Minute Workout Timer

Static countdown for Kelly Frendo’s exact 20-minute dumbbell session: warm-up, strength rounds, overhead press, cardio marches, and cool-down.

## Open locally

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

Then visit [http://127.0.0.1:8765/](http://127.0.0.1:8765/).

## Files

- `index.html` — page shell
- `styles.css` — athletic mobile-first layout
- `app.js` — timeline, timer controls, optional beep

## Controls

**Start / Pause / Resume**, **Skip** to the next interval, **Restart** anytime. Toggle **Beep on change** for audio cues (unlocked on first Start tap).

## Timeline

Exactly **20:00** (1,200 seconds): Warm-up 3:00 → Strength 9:00 → Press 2:00 → Cardio 3:00 → Cool-down 3:00.
