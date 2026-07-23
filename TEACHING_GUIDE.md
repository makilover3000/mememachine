# Mood to Meme — Facilitator's Teaching Guide

A cell-by-cell companion to `Mood_to_Meme.ipynb`. For each cell: what it does, the
lines worth pausing on, how to explain it out loud, what students will ask, and
what breaks.

**The one-sentence story of the whole notebook:** we borrow a neural network that
already knows how to *see*, teach it only the last little bit — how *your* face
maps to 5 expressions — then export it so a browser can run it live.

---

## Cell 0–2 — Setup framing

Markdown only. Two things to actually enforce here:

1. **"File → Save a copy in Drive."** If they skip it, everyone writes photos into
   the same shared runtime and every model is garbage. Walk the room and check.
2. **Runtime is CPU.** No GPU needed. If someone asks, the honest answer is that
   we freeze the expensive part of the network, so there's very little maths left
   to do — a GPU would be idle most of the time.

---

## Cell 3 — Install and import

```python
%pip install -q tensorflowjs==4.22.0
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers
import numpy as np
import matplotlib.pyplot as plt
from sklearn.metrics import confusion_matrix, ConfusionMatrixDisplay
```

**What it does.** Installs the export tool, then loads the libraries.

**Why install first, at the very start?** The export tool isn't needed until
Step 9, an hour from now. We install it *now* on purpose: if the install is going
to fail, you want to discover that at 7:05pm with time to fix it, not at 8:55pm
with a demo on the line. Say this out loud — it's a real engineering habit
(*fail fast, fail early*) and it's worth naming.

**Line notes.**
- `%pip` (not `!pip`) — the `%` magic installs into the same Python the notebook
  is running, which avoids a classic "I installed it but it says not found".
- `==4.22.0` — a *pin*. Without it, pip grabs the newest version, and one day the
  newest version changes something and 20 laptops break simultaneously. Pinning
  is how you make a workshop reproducible.
- `keras` is the friendly front-end; `tf` is the engine underneath.
- `layers` is the box of Lego bricks — `Dense`, `Dropout`, and friends.

**What they'll ask.** *"Why is there so much pink/red text?"* — those are pip
dependency warnings. Harmless. The only line that matters is the TensorFlow
version and the green tick.

**If it breaks.** The pin may force a TensorFlow downgrade, which is slow (3–5
min, not the "~1 minute" the cell claims). If Colab shows a **"Restart runtime"**
button, click it and re-run this cell — then carry on. Nothing is lost.

---

## Cell 5 — Define the 5 expressions

```python
CLASS_NAMES = ["shocked", "unimpressed", "excited", "angry", "neutral"]
NUM_CLASSES = len(CLASS_NAMES)
IMG_SIZE    = 96
DATA_DIR    = "data"

for name in CLASS_NAMES:
    os.makedirs(os.path.join(DATA_DIR, name), exist_ok=True)
```

**What it does.** Names the 5 expressions and creates one folder per expression.

**The key idea to land.** The model has no concept of "shocked". It only ever
learns *"photos from folder 0"*. The word "shocked" is a label **we** staple on
for our own benefit. This is worth 60 seconds — it's the single biggest
demystifier in the session. The network is matching pixel patterns to bucket
numbers. That's it.

**Why order matters so much.** The final layer emits 5 numbers, in this order.
Output slot 0 *is* "shocked" purely because "shocked" is first in this list. The
demo page maps memes by the same index. Reorder this list after capturing photos
and every label silently shifts by one — the model still trains happily to 90%
accuracy and is completely wrong in the demo. **Silent** failures are the
dangerous kind. Say that.

**Why 96?** Powers-of-2-ish sizes are what MobileNetV2 ships pretrained weights
for (96, 128, 160, 192, 224). Smaller = faster. 96×96 is plenty for "is this face
shocked or bored" and keeps CPU training viable.

**`exist_ok=True`** means re-running the cell doesn't error. Notebooks get re-run
constantly; write cells that tolerate it.

---

## Cell 7 — Camera plumbing

Tell them honestly: **this cell is not the interesting bit.** It's browser
JavaScript that shows a webcam widget inside Colab. Run it, don't read it. If you
want a one-liner: *"Python can't touch your webcam, but the browser can — so this
is Python asking the browser to do it and hand the pictures back."*

Two functions get defined:
- `capture_photos(expression)` — many photos into one expression's folder.
- `take_test_photo()` — exactly one photo, used later in Step 8.

**Worth knowing yourself (don't teach it):** the JS blocks in a `while` loop until
"Done" is clicked and then *returns* the photo array, so Python genuinely waits.
And `display(_CAMERA_JS)` is called *inside* each function — the JS has to be
defined in the same cell execution that uses it, or Colab can't find it.

**If webcams fail** (locked-down network, no camera permission), skip to the
fallback dataset cell. Have that URL filled in **before** the session.

---

## Cell 8 — Capture (run 5 times)

```python
capture_photos("shocked")   # ← change this each time
```

**The single most important cell in the notebook**, and the one they'll rush.

**What to say.** *"These photos are your model's entire education. It will never
know anything you don't show it here."* If every photo is you dead-centre, same
distance, same lighting, same 100% intensity — the model learns *that exact
setup*, and at demo time when you're leaning back in a different chair it falls
apart.

**Push for variety.** Move your head. Change distance. Do the expression at 70%
and at full drama. Turn slightly. This is the difference between a demo that
works and one that doesn't, and it costs nothing but effort now.

**Target: 30–40 per expression.** 25 is the floor.

**Common mistakes to catch while walking the room.**
- Forgetting to change the name — capturing "excited" faces into the `shocked`
  folder. Poisoned data, and it's invisible until the confusion matrix.
- "unimpressed" and "neutral" looking identical. Push them to exaggerate the
  difference now, or those two classes will fight forever.
- Clicking Done before taking any photos.

**Note for you:** there's a spelling guard — a typo'd name raises immediately with
the valid options listed, rather than silently writing to a folder that doesn't
exist.

---

## Cell 9 — Progress check

Prints a bar chart of photo counts per class. Green tick at 25+.

**Use this as a checkpoint.** Don't let anyone move on with a thin class. A class
with 8 photos will produce a model that's confidently wrong about that expression,
and they won't understand why later.

---

## Cell 10 — Fallback dataset

Commented out. Only for when webcams don't work. **Fill in the URL before the
session** or it's useless.

---

## Cell 12 — Load data, split, and set up augmentation

Three separate ideas in one cell. Break them apart when you teach it.

### 12a — The safety check

```python
min_photos = min(len(os.listdir(...)) for name in CLASS_NAMES)
if min_photos < 15:
    raise SystemExit(...)
```

Hard stop, not a warning. Better to be blocked here than to get a broken model 20
minutes later.

### 12b — The 80/20 split

```python
train_ds = keras.utils.image_dataset_from_directory(
    DATA_DIR, validation_split=0.2, subset="training", seed=42,
    image_size=(IMG_SIZE, IMG_SIZE), batch_size=8, class_names=CLASS_NAMES,
)
```

**The analogy that works:** 80% is the textbook the model studies from. 20% is a
practice exam it never gets to see. If we tested on the same photos it studied,
it could just memorise them and score 100% while having learned nothing. The only
number that means anything is performance on material it hasn't seen.

**Line notes.**
- `seed=42` — the split is random, but the *same* random split every run. Change
  a setting, re-run, and any difference in the result is down to your change and
  not to a different shuffle. This is how you make experiments comparable.
- `batch_size=8` — the model looks at 8 photos, then makes one correction, then
  the next 8. Not one-at-a-time (jittery, slow), not all-at-once (won't fit, and
  you'd only get one correction per pass).
- `class_names=CLASS_NAMES` — **important.** Without this, Keras sorts folder
  names alphabetically and your label order silently becomes `angry, excited,
  neutral, shocked, unimpressed`. This line locks it to *our* order. Point at it.
- `prefetch(AUTOTUNE)` — loads the next batch while the current one trains, so
  the CPU isn't idle waiting on disk.

### 12c — Augmentation

```python
augmentation = keras.Sequential([
    layers.RandomFlip("horizontal"),
    layers.RandomRotation(0.1),
    layers.RandomZoom(0.1),
    layers.RandomContrast(0.2),
    layers.RandomBrightness(0.2),
], name="augmentation")
```

**What it does.** Every time a training photo is used, it gets randomly mirrored,
tilted, zoomed, and brightness/contrast-shifted. The model basically never sees
the exact same image twice.

**Why.** With ~150 photos, the model's cheapest strategy is memorisation. Making
every photo slightly different each pass makes memorising useless — the only thing
that keeps working is actually learning what a shocked face looks like. It's like
turning 150 photos into thousands of slightly different ones for free.

**Why these specific ones?** Each mirrors something that varies at demo time:
flip (which way you lean), rotation (head tilt), zoom (distance from the laptop),
brightness/contrast (the room's lighting differs from wherever they trained).

**Critical detail — it only runs during training.** These layers are switched off
automatically at prediction time. You never want to randomly distort the photo
you're actually trying to classify. Worth stating, because it looks alarming
otherwise.

---

## Cell 13 — Look at your data

Plots 8 training photos with their labels.

**Do not skip this.** It's the cheapest bug-catcher in the notebook. If someone
captured "excited" into the `shocked` folder, this is where it becomes obvious —
and it's still fixable. Once training starts, a mislabelled class just looks like
"the model is bad" and nobody knows why.

The general lesson is a real one: **look at your data before you model it.**
Professionals skip this and regret it.

---

## Cell 14 — 💬 Discuss: dropout extremes

*"If dropout is 0.9, what happens? What about 0.01?"*

Let them argue for a minute before Step 4. Where you want them to land:
- **0.9** — 90% of connections switched off every step. Too little of the network
  is available to learn anything; accuracy stays near chance.
- **0.01** — effectively no dropout. It'll learn fast and memorise, so training
  accuracy soars while validation stagnates.
- The point: it's a **dial between memorising and generalising**, and both ends
  are bad.

---

## Cell 16 — Build the model 🧠

The heart of the session. Teach it in two halves: the *idea* (transfer learning),
then the *decisions*.

### The idea — transfer learning

**The analogy:** you're hiring someone who has spent their whole life learning to
see — edges, curves, textures, shapes, faces — and teaching them one new thing:
*your* 5 expressions. You are not raising a person from birth.

MobileNetV2 was trained by Google on 1.4 million images. It already knows how to
turn pixels into meaningful features. We **freeze** it — take its knowledge,
change none of it — and bolt a small **decision head** on top. That head is the
only part that learns, and it's the part the students design.

**Why this matters practically:** training a network like MobileNetV2 from scratch
needs millions of images and serious hardware. We're getting most of that value
for free and doing 5 minutes of CPU work.

### The four decisions

```python
DROPOUT_RATE      = None   # 0.1 – 0.5
HIDDEN_UNITS      = None   # 32 – 128
HIDDEN_ACTIVATION = "___"  # "relu" / "tanh" / "sigmoid"
NUM_OUTPUT_CLASSES = None  # how many expressions?
```

- **`DROPOUT_RATE`** — fraction of connections randomly switched off each step. It
  stops the model leaning on any single connection. 0.3 is a sane pick.
- **`HIDDEN_UNITS`** — how much brain the decision layer gets. More capacity, more
  ability to memorise 150 photos. 64 is a sane pick.
- **`HIDDEN_ACTIVATION`** — `"relu"` is the modern default (negatives → 0). The
  real reason activations exist: without a non-linear function between layers,
  stacking layers is mathematically pointless — two stacked linear layers collapse
  into one. Activations are what make depth mean anything.
- **`NUM_OUTPUT_CLASSES`** — must be **5**, one output per expression.

> ⚠️ **Make sure they actually put 5 here.** Nothing enforces it. A 4 trains a
> perfectly valid model that then fails *in the demo app* — the 5th expression's
> meter simply never fills, with no error message anywhere. Nobody will trace that
> back to a typo made an hour earlier.

### The architecture, line by line

```python
inputs = keras.Input(shape=(96, 96, 3))
```
The front door. `3` = red, green, blue channels.

```python
x = augmentation(inputs)
```
Random distortions — training only, off at prediction time.

```python
x = layers.Rescaling(1./127.5, offset=-1)(x)
```
Pixels arrive as 0–255. MobileNetV2 was trained on inputs scaled to **−1 to +1**,
so we have to hand it the same shape of numbers it grew up on. `0 → -1`,
`127.5 → 0`, `255 → +1`.

**Tell them this is baked *inside* the model**, and it's why the demo page can
just feed raw webcam pixels straight in. If the scaling lived outside, every
person using the model would have to remember to redo this exact maths — and one
mismatch means garbage predictions. Packaging preprocessing inside the model is a
small, real engineering lesson.

```python
base_model = keras.applications.MobileNetV2(
    input_shape=(96, 96, 3), include_top=False, weights="imagenet")
base_model.trainable = False
x = base_model(x, training=False)
```
- `include_top=False` — chop off MobileNetV2's original 1000-category output
  layer. We want its *eyes*, not its opinions about dog breeds.
- `weights="imagenet"` — load what it learned from 1.4M images.
- `trainable = False` — **freeze it.** This is the line that makes the whole thing
  work on a laptop in 5 minutes.

```python
x = layers.GlobalAveragePooling2D()(x)
```
MobileNetV2 outputs a 3×3×1280 grid of features. This averages each feature across
the grid, giving one flat 1280-number summary. "It doesn't matter *where* in the
photo the feature was, just how strongly it was present."

```python
x = layers.Dense(HIDDEN_UNITS, activation=HIDDEN_ACTIVATION)(x)
x = layers.Dropout(DROPOUT_RATE)(x)
outputs = layers.Dense(5, activation="softmax")(x)
```
The head. Dense layer learns to combine features into expression evidence, dropout
keeps it honest, final Dense emits one score per expression.

**`softmax`** turns 5 raw scores into 5 percentages that sum to 100%. This is
exactly what the demo's confidence meter displays — worth connecting, because they
see it live in 45 minutes.

### The parameter count — a great moment

```
Total parameters:     2,3xx,xxx
Trainable parameters:    ~90,000
```

Point at this. **97% of the network is frozen borrowed knowledge. You are training
about 3% of it.** That single contrast explains transfer learning better than any
slide.

---

## Cell 17 — 💬 Discuss: optimizer step size

*"What goes wrong if corrections are huge? If they're tiny?"*

- **Huge** — you overshoot the target every time and bounce around, never settling.
- **Tiny** — you creep toward it so slowly you run out of time, or get stuck.
- Dart-throwing analogy: adjust your aim too aggressively and you're wild in the
  other direction; too timidly and you're there all night.

---

## Cell 19 — Compile

```python
model.compile(
    optimizer=OPTIMIZER,
    loss="sparse_categorical_crossentropy",
    metrics=["accuracy"],
)
```

Compiling wires up **how the model learns** — nothing has trained yet.

- **`loss`** — the score for how wrong a guess was. This is what the model is
  actually trying to minimise. "sparse categorical crossentropy" is the standard
  choice for *pick one of N categories* where labels are plain integers (0–4)
  rather than one-hot vectors — which is exactly what `image_dataset_from_directory`
  gives us.
- **`optimizer`** — the strategy for adjusting weights after each batch. `"adam"`
  adapts its own step size and is the safe default. `"sgd"` is simpler and steadier.
- **`metrics=["accuracy"]`** — for *humans*. The model optimises loss; accuracy is
  the number we watch because "83% right" means something to a person and "0.41
  loss" doesn't.

**Worth naming:** loss and accuracy are not the same thing, and they can move in
opposite directions. Loss cares *how confident* a wrong answer was.

> Note: `OPTIMIZER = "___"` has no assert. If left unfilled, Keras errors
> immediately with "Could not interpret optimizer identifier" — clear enough.

---

## Cell 20 — 💬 Discuss: predict the outcome

Make them **commit out loud** before training:
1. What validation accuracy do you expect?
2. If train = 95% and validation = 60%, what's happening?

(2) is **overfitting** — memorising the textbook, failing the exam. Getting them
to predict *before* seeing results is what makes the result stick.

---

## Cell 22 — Train 🏋️

```python
PATIENCE = ___

early_stopping = tf.keras.callbacks.EarlyStopping(
    monitor="val_loss", patience=PATIENCE, restore_best_weights=True)

history = model.fit(train_ds, validation_data=val_ds,
                    epochs=50, callbacks=[early_stopping], verbose=1)
```

**Vocabulary:** an **epoch** is one full pass through all their photos. After each
one the model sits the practice exam and reports back.

**Early stopping — the concept.** Rather than guessing a fixed number of epochs, we
let it run until it stops improving. `patience=5` means "tolerate 5 consecutive
epochs with no improvement, then stop".

**`restore_best_weights=True` is the good bit.** When it stops, it *rewinds* to the
best version it ever had — not the slightly-worse one it ended on. Free insurance.

**`monitor="val_loss"`** — watching the practice exam, not the textbook. Training
loss almost always keeps improving; that's not evidence of anything.

**`epochs=50`** is a ceiling, not a target. Expect it to stop around 10–20.

> ⚠️ **Heads-up for you:** `PATIENCE = ___` is the one blank that isn't `None`.
> In a notebook, `___` is IPython's "third-most-recent output" variable, which
> starts as an empty string — so if a student runs this without filling it in,
> it does *not* error immediately. It compiles, training starts, and it crashes at
> the end of epoch 1 with `TypeError: '>=' not supported between 'int' and 'str'`.
> Since you're teaching line by line, just make sure nobody runs past it. Fill in
> a number (5 is safe).

**While it trains,** ask what they expect the chart to look like. Good dead-air
filler and it primes the next cell.

---

## Cell 24 — Training curves 📈

Two charts: accuracy and loss, train vs validation.

**Teach them to read the shape, not the numbers.**

| Pattern | Meaning | Fix |
|---|---|---|
| Both lines climbing together | Healthy | Nothing |
| Train climbs, validation flattens/drops | **Overfitting** — memorising | More photos, higher `DROPOUT_RATE`, lower `PATIENCE` |
| Both lines low and flat | **Underfitting** — hasn't learned | More `HIDDEN_UNITS`, check labels in cell 13 |

The **gap between the two lines is the memorisation gap.** Small gap = it learned
something real. Big gap = it learned their specific photos.

They can go back to Steps 4–6, change a decision, and re-run. That's not failure —
that's the actual job.

---

## Cell 26 — Confusion matrix 🔀

**How to read it:** each **row** is what the expression actually was; each
**column** is what the model guessed. The diagonal is correct answers. Everything
off-diagonal is a specific, named mistake.

**Why it beats accuracy.** "80% accurate" hides *which* 20%. The matrix shows a
model that's flawless on 4 expressions and hopeless on 1 — completely different
problem from one that's mediocre everywhere, and it needs a completely different
fix.

**What they'll actually see.** Almost everyone confuses **unimpressed ↔ neutral**.
That's not a bug — those faces genuinely look similar *on their face*. The model
is telling the truth about their data. That realisation is the best moment in the
session: **the model isn't wrong, your expressions were ambiguous.**

**Actionable takeaway:** whichever two are confused, exaggerate the difference
between them at demo time — or go recapture with more distinct faces.

---

## Cell 29 — Sanity check 🤳

One fresh photo, live prediction, confidence bars for all 5 classes.

**What to point out.** The 5 numbers sum to 100% — that's softmax. The model is
always forced to distribute its belief across the options it knows. It has no way
to say "that's not any of these"; show it a coffee mug and it will still confidently
pick an expression. Good, cheap lesson about model limitations.

**Connect it forward:** this exact number — the confidence for one specific
expression — is what fills the Kelp Cola meter in the demo. 80% here, 90% to pass
there.

**If confidence is low:** bigger face. Their training photos were probably more
dramatic than the one they just took.

---

## Cell 31 — Export to TensorFlow.js 📦

```python
model.export("saved_model")

!tensorflowjs_converter \
    --input_format=tf_saved_model \
    --output_format=tfjs_graph_model \
    saved_model tfjs_model

with open("tfjs_model/class_names.json", "w") as f:
    json.dump(CLASS_NAMES, f)
```

**The framing:** the model currently lives in Python, in a Colab session that dies
when they close the tab. This converts it into a format a **web browser** can run —
which is what makes the demo possible without a server.

**Step by step.**
1. `model.export("saved_model")` — save in TensorFlow's portable SavedModel format.
   (Not `.h5`; that path breaks on current Colab.)
2. `tensorflowjs_converter` — rewrite it as a **graph model**: the weights plus a
   frozen computation graph, chunked into `.bin` shards a browser can stream.
3. `assert os.path.exists(...)` — fail loudly here rather than handing someone a
   silently broken zip.
4. **`class_names.json`** — worth explaining. The model outputs `[0.02, 0.91, 0.01,
   0.03, 0.03]` and genuinely does not know that slot 1 means "unimpressed". That
   knowledge exists *only* in their `CLASS_NAMES` list. This file carries it
   across so the demo page can label the outputs. It closes the loop with cell 5.

**Expected output:** `model.json`, three `group1-shard*.bin` files, and
`class_names.json`.

---

## Cell 33 — Download

```python
files.download("tfjs_model.zip")
```

**"The Colab session disappears when you close it. This zip is the escape pod."**

If the browser blocks it, allow the download and re-run. Make sure everyone
actually has the file before moving to Phase 2 — this is the hand-off point.

**When they unzip:** on macOS, unzipping also creates a `__MACOSX` folder full of
junk files. Tell them to ignore it and drag in only `model.json`, the three
`.bin` files, and `class_names.json`. Also: drag the **files**, not the folder —
the drop zone reads files, not directories.

---

## Cell 34 — Backup

Commented out. Only if the TF.js conversion failed — saves `.keras` format for a
facilitator to convert afterwards. Nobody's evening is ruined.

---

## Cell 35 — Wrap up

Name what they just did, because it's genuinely the full pipeline:

**collect data → inspect it → design an architecture → choose hyperparameters →
train with early stopping → evaluate → diagnose with a confusion matrix → export
to production.**

That's the same shape as real ML work. The only difference is the memes.

---

## Quick reference — questions you'll get

**"Why is my accuracy worse than theirs?"**
Almost always fewer or less varied photos. Occasionally two expressions that look
identical on them. Check the confusion matrix, not the accuracy number.

**"Can I just train longer?"**
Not once validation loss has stopped improving — that's the point of early
stopping. Past the peak you're memorising, not learning. More *photos* help; more
*epochs* don't.

**"Why 96×96? That's tiny."**
It's enough for coarse expressions, it's a size MobileNetV2 has pretrained weights
for, and it keeps CPU training to minutes. Higher resolution buys detail we don't
need for this task.

**"What if I want more than 5 expressions?"**
Add to `CLASS_NAMES`, capture photos for it, set `NUM_OUTPUT_CLASSES` to match.
But the demo page is built for exactly 5 — so not tonight.

**"Is this real machine learning or a toy?"**
Real. Transfer learning on a frozen backbone is what a large share of production
image classifiers actually are. The dataset is small and the task is fun; the
technique is genuine.

**"Why did it stop at 12 epochs when we set 50?"**
Early stopping. 50 was the ceiling. It stopped improving, waited `PATIENCE`
epochs to be sure, then rewound to its best checkpoint.

---

## Timing

| Step | Minutes |
|---|---|
| 0 — Setup + install | 5 |
| 1 — Classes | 2 |
| 2 — **Capture photos** | **20** |
| 3 — Load + inspect data | 8 |
| 4 — Build model + discuss | 12 |
| 5 — Compile + discuss | 5 |
| 6 — Train | 8 |
| 7 — Curves + confusion matrix + discuss | 10 |
| 8 — Sanity check | 3 |
| 9–10 — Export + download | 5 |

Photo capture is the one to protect. Everything downstream depends on it, and it's
the step people rush because it doesn't feel like "the AI part". It is.
