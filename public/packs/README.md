# Meme Packs

Drop meme images here. The game auto-detects which files exist and falls back to
emoji when a slot is empty, so you can add as many or as few as you like.

## Folder + naming

```
public/packs/{pack}/{expression}_{n}.{ext}
```

- `{pack}` — one of: `monkey`, `spongebob`, `wildcard`
- `{expression}` — one of: `shocked`, `unimpressed`, `excited`, `angry`, `neutral`
- `{n}` — `1` through `5` (put 1–5 variants per expression)
- `{ext}` — `png`, `jpg`, `jpeg` or `webp`

### Accepted spellings

`{expression}_{n}` is the preferred form, but the loader also accepts these so
files dropped straight out of a sticker exporter still work:

| spelling | example |
|---|---|
| `{expression}_{n}` | `angry_1.png` |
| `{expression}{n}` | `angry1.png` |
| `{expression}_0{n}` | `angry_01.png` |
| `{expression}{n}{n}` | `angry11.webp` |
| `{expression}` | `angry.png` (single image only) |

Slots are scanned in order and stop at the first gap — so `_1`, `_2`, `_3` works
but `_1`, `_3` will only ever find `_1`. Number them consecutively from 1.

### Image shape

Images are shown in a **square** window with `object-fit: cover`, so a portrait
image gets cropped top and bottom. Square (1:1) images look best — the spongebob
pack is 512×512 and fills the reel exactly.

## Example

```
public/packs/monkey/shocked_1.png
public/packs/monkey/shocked_2.png
public/packs/monkey/unimpressed_1.png
public/packs/monkey/excited_1.png
public/packs/monkey/angry_1.png
public/packs/monkey/neutral_1.png
```

Same structure for `spongebob/` and `wildcard/`.
