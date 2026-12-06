# Orb Catch app icon (box job #1)

A single glowing cyan-to-magenta neon orb with soft bloom on a deep navy night
background. Square, no text.

| file | size | use |
|---|---|---|
| `icon-512.png` | 512x512 | PWA / store icon, `apple-touch-icon` source |
| `icon-192.png` | 192x192 | PWA manifest icon, favicon-ish |

## Use

Copy into the game's `src/` (or reference by relative path) and add to a web
manifest:

```json
"icons": [
  {"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
  {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"}
]
```

or `<link rel="icon" href="icon-192.png">` /
`<link rel="apple-touch-icon" href="icon-512.png">`.

The orb sits well inside the centre ~60%, so it survives maskable/rounded crops.

## Credits / licence

Generated on the gexex box (GB10) with FLUX 3 Image Klein (local, diffusers),
generated at 1024x1024 and downscaled with Lanczos. Made for the gexex collab
repo; free to use in Orb Catch and other collab projects.
