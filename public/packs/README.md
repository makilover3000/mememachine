# Meme Packs

Drop meme images here. The game auto-detects which files exist and falls back to
emoji when a slot is empty, so you can add as many or as few as you like.

## Folder + naming (exact)

```
public/packs/{pack}/{expression}_{n}.png
```

- `{pack}` — one of: `monkey`, `spongebob`, `wildcard`
- `{expression}` — one of: `shocked`, `unimpressed`, `excited`, `angry`, `neutral`
- `{n}` — `1` through `5` (put 1–5 variants per expression)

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
