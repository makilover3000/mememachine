import * as tf from '@tensorflow/tfjs';

/**
 * Pick the correct TF.js loader for a model.json.
 *
 * IMPORTANT: the Colab notebook exports a Keras LayersModel
 * (`format: "layers-model"`), which MUST be loaded with tf.loadLayersModel.
 * A tfjs graph model (`format: "graph-model"`) needs tf.loadGraphModel. We read
 * the format field and dispatch so BOTH export styles work — never assume one.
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

  const input = tf.tidy(() =>
    tf.browser
      .fromPixels(videoElement) // raw pixels, no normalisation
      .resizeBilinear([96, 96]) // model expects 96x96
      .toFloat() // float32, 0-255
      .expandDims(0) // batch dimension -> [1, 96, 96, 3]
  );

  let output;
  try {
    output = model.predict(input);
    const data = await output.data();
    return Array.from(data);
  } finally {
    input.dispose();
    if (output) output.dispose();
  }
}

export { tf };
