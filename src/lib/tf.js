import * as tf from '@tensorflow/tfjs';

/**
 * Pick the correct TF.js loader for a model.json.
 *
 * IMPORTANT: the Colab notebook's Step 9 runs `tensorflowjs_converter
 * --output_format=tfjs_graph_model`, so participants' exports are graph models
 * (`format: "graph-model"`) and need tf.loadGraphModel. An older Keras
 * LayersModel export (`format: "layers-model"`) needs tf.loadLayersModel. We
 * read the format field and dispatch so BOTH styles work — never assume one.
 */
function loaderFor(format) {
  return format === 'graph-model' ? tf.loadGraphModel : tf.loadLayersModel;
}

/**
 * Load a model from user-uploaded File objects: model.json + weight .bin shards
 * (all shards required). Returns the loaded tf model.
 */
export async function loadModelFromFiles(modelJson, weightFiles) {
  let format = 'layers-model';
  try {
    format = JSON.parse(await modelJson.text()).format || format;
  } catch {
    /* default to layers-model */
  }
  const handler = tf.io.browserFiles([modelJson, ...weightFiles]);
  return loaderFor(format)(handler);
}

const INPUT_SIZE = 96;

/**
 * One reusable 96x96 scratch canvas, allocated lazily and never per frame.
 *
 * Downscaling the 640x480 video here (via drawImage, the browser's optimised
 * blit path) instead of uploading full-res pixels and calling resizeBilinear
 * means each tick pushes ~33x less texture data to the GPU.
 */
let scratch = null;
function scratchCtx() {
  if (!scratch) {
    const canvas = document.createElement('canvas');
    canvas.width = INPUT_SIZE;
    canvas.height = INPUT_SIZE;
    scratch = canvas.getContext('2d', { willReadFrequently: false });
  }
  return scratch;
}

/**
 * Run inference on a video element and return the 5 softmax probabilities.
 * CRITICAL: rescaling is inside the model — do NOT normalise. Model expects a
 * float32 tensor of shape [1, 96, 96, 3] with values 0-255.
 *
 * @param {tf.GraphModel} model
 * @param {HTMLVideoElement} videoElement
 * @returns {Promise<number[]>} array of 5 confidence values (sums to ~1.0)
 */
export async function predict(model, videoElement) {
  if (!model || !videoElement || videoElement.readyState < 2) return null;

  // startScope/endScope guarantees any tensor the backend allocates during
  // predict() is reclaimed even if something throws mid-flight.
  tf.engine().startScope();
  let output;
  try {
    const ctx = scratchCtx();
    ctx.drawImage(videoElement, 0, 0, INPUT_SIZE, INPUT_SIZE);

    const input = tf.tidy(() =>
      tf.browser
        .fromPixels(ctx.canvas) // already 96x96, raw pixels, no normalisation
        .toFloat() // float32, 0-255
        .expandDims(0) // batch dimension -> [1, 96, 96, 3]
    );

    output = model.predict(input);
    const data = await output.data();
    input.dispose();
    return Array.from(data);
  } finally {
    if (output) output.dispose();
    tf.engine().endScope();
  }
}

/**
 * Run one throwaway inference so the first real frame doesn't pay for WebGL
 * shader compilation (several hundred ms on a cold backend).
 */
export async function warmupModel(model) {
  if (!model) return;
  let output;
  try {
    const zeros = tf.zeros([1, INPUT_SIZE, INPUT_SIZE, 3]);
    output = model.predict(zeros);
    await output.data();
    zeros.dispose();
  } catch {
    /* warm-up is best-effort — never block loading on it */
  } finally {
    if (output) output.dispose();
  }
}

export { tf };
