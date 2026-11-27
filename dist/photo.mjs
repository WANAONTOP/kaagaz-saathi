const base = new URL('./ocr/', import.meta.url);
const allowedFiles = new Set(['image/png', 'image/jpeg', 'image/webp']);
let scriptPromise;

export function isSupportedPhoto(file) {
  return file && allowedFiles.has(file.type) && file.size > 0 && file.size <= 8 * 1024 * 1024;
}

function loadOcr() {
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL('tesseract.min.js', base).href;
      script.onload = () => {
        if (globalThis.Tesseract?.createWorker) resolve(globalThis.Tesseract);
        else reject(new Error('OCR module unavailable'));
      };
      script.onerror = () => {
        script.remove();
        reject(new Error('OCR module failed to load'));
      };
      document.head.append(script);
    }).catch((error) => {
      scriptPromise = undefined;
      throw error;
    });
  }
  return scriptPromise;
}

function improveContrast(context, width, height) {
  const image = context.getImageData(0, 0, width, height);
  const rgba = image.data;
  const histogram = new Uint32Array(256);
  for (let i = 0; i < rgba.length; i += 4) {
    const gray = (77 * rgba[i] + 150 * rgba[i + 1] + 29 * rgba[i + 2]) >> 8;
    rgba[i] = gray;
    histogram[gray]++;
  }
  // Ignore extreme outliers and limit amplification on nearly blank pages.
  const tail = width * height * 0.01;
  let low = 0, high = 255, count = 0;
  while (low < 255 && count + histogram[low] < tail) count += histogram[low++];
  count = 0;
  while (high > low && count + histogram[high] < tail) count += histogram[high--];
  const enhance = high - low >= 16 && high - low < 180;
  const gain = enhance ? Math.min(2.5, 255 / (high - low)) : 1;
  for (let i = 0; i < rgba.length; i += 4) {
    const gray = enhance ? (rgba[i] - (high + low) / 2) * gain + 128 : rgba[i];
    rgba[i] = rgba[i + 1] = rgba[i + 2] = gray;
  }
  context.putImageData(image, 0, 0);
}

async function photoCanvas(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error('Image could not be decoded'));
      image.src = url;
    });
    if (image.naturalWidth < 32 || image.naturalHeight < 32) throw new Error('Image too small');
    const scale = Math.min(1, 1900 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const context = canvas.getContext('2d', { alpha: false });
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    improveContrast(context, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function readPhoto(file, scriptLanguage) {
  let worker;
  let timer;
  let expired = false;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => {
      expired = true;
      reject(new Error('OCR timed out'));
    }, 35_000);
  });
  const recognize = async () => {
    const [ocr, canvas] = await Promise.all([loadOcr(), photoCanvas(file)]);
    if (expired) throw new Error('OCR timed out');
    const models = scriptLanguage === 'eng' ? ['eng'] : ['eng', scriptLanguage];
    worker = await ocr.createWorker(models, 1, {
      workerPath: new URL('worker.min.js', base).href,
      corePath: new URL('core/', base).href,
      langPath: new URL('lang', base).href,
      workerBlobURL: false,
      cacheMethod: 'none',
      errorHandler: () => {}
    });
    if (expired) {
      await worker.terminate();
      throw new Error('OCR timed out');
    }
    const { data } = await worker.recognize(canvas);
    const text = data.text.trim();
    return data.confidence >= 45 && (text.match(/\p{L}/gu)?.length ?? 0) >= 4 ? text : '';
  };
  try {
    return await Promise.race([recognize(), timeout]);
  } finally {
    clearTimeout(timer);
    await worker?.terminate();
  }
}
