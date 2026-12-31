# Ambient Audio Loops (CC0 / Licensed Drop-In)

By default, MyDync ships **19 distinct, click-free offline Web Audio synthesized soundscapes** — one matched to each theme — with 1.0-second equal-power crossfades and zero external dependencies.

To swap any theme's soundscape with a **real recorded or produced CC0 loop** (e.g. from Freesound CC0, Kenney Audio, or Pixabay):

1. Export a seamless stereo loop as `.ogg` (best Android/web size) or `.mp3`.
2. Place the file inside this folder (`public/audio/<id>.ogg`).
3. Map it inside `AmbientAudioEngine.AUDIO_FILE_URLS` in `src/lib/ambientAudio.ts`:
   ```ts
   forest_stream_birds: '/audio/forest_stream_birds.ogg',
   ```
4. Document the exact track title, creator, and CC0/license URL below.

## Soundscape IDs

- `forest_stream_birds` — Sanctuary
- `gentle_waves` — Solstice
- `fireplace_wind` — Nordic
- `focus_drone` — Observatory
- `studio_rain` — Atelier
- `garden_chimes` — Sakura
- `fast_synthwave` — Formula 1
- `night_synthwave` — Supercars
- `open_road_beat` — Moto & Bikes
- `meadow_birds_bees` — Wildflowers
- `rain_on_leaves` — Botanical Garden
- `bamboo_water` — Bamboo Panda
- `acoustic_guitar` — Golden Paws
- `purr_piano` — Velvet Cats
- `dusk_crickets` — Savanna Wild
- `country_morning` — Sunny Farm
- `ambient_pad` — Deep Space
- `cinematic_pulse` — Vanguard
- `rainy_city_thunder` — Nocturne
