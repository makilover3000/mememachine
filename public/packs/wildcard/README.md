# Wildcard pack — Mystery Mode

The wildcard pack is different from `monkey` / `spongebob`. It runs on the model
**the facilitators trained on their own meme poses** (uploaded in the Churner like
any other model). That model's 5 classes are the **memes themselves** (drake, will
smith, modern family…) — **not emotions**.

The player never sees the meme up front, only a **text clue** inside the black
screen, and has to figure out which pose to strike. The instant the model is 90%
sure, the meme photo is revealed as the reward.

## clues.json

`clues.json` is just a list of the 5 rounds. Each entry says:

- **`clue`** — the sentence shown inside the black screen (the hint).
- **`image`** — the picture to reveal on a correct guess (a file in THIS folder).
  Leave it `""` to reveal a placeholder emoji until you add the real image.
- **`name`** — a short label flashed on the reveal (e.g. `DRAKE`).

```json
[
  { "clue": "duo pose, drake", "image": "drake.png", "name": "DRAKE" },
  { "clue": "modern family",   "image": "phil.png",  "name": "PHIL"  }
]
```

**Order matters:** the rows are read in the **same order as your model's
`class_names.json`** — row 1 is your model's 1st class, row 2 the 2nd, and so on.
So put the clue that matches each class in that class's position.

(Optional: instead of relying on order, add a `"class": "drake"` field to a row to
match a class in `class_names.json` by name.)

To go live: drop the 5 meme pictures into this folder, then edit `clues.json`'s
`clue` / `image` / `name` for each row. `clues.example.json` shows the full shape;
it is never loaded. Restart `npm run dev` after adding new images.

If `clues.json` is missing entirely, the game auto-generates a generic mystery
round per class so wildcard still runs.
