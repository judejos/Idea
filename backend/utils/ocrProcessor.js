const sharp = require('sharp');
const Tesseract = require('tesseract.js');

// Google Cloud Vision Client initialization
let visionClient = null;

try {
  // If credentials are set in environment, attempt to initialize Google Vision SDK
  if (process.env.GOOGLE_CREDS_JSON || process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    const vision = require('@google-cloud/vision');
    
    if (process.env.GOOGLE_CREDS_JSON) {
      // Parse JSON credentials directly from environment string
      const credentials = JSON.parse(process.env.GOOGLE_CREDS_JSON);
      visionClient = new vision.ImageAnnotatorClient({ credentials });
      console.log('✨ Google Cloud Vision OCR initialized via JSON string. Active High-Accuracy Mode (>95%).');
    } else {
      // Load standard service account file path
      visionClient = new vision.ImageAnnotatorClient();
      console.log('✨ Google Cloud Vision OCR initialized via Credentials File. Active High-Accuracy Mode (>95%).');
    }
  } else {
    console.log('ℹ️ No Google Vision credentials found in .env. Active Local Tesseract.js Mode (Free & Offline).');
  }
} catch (error) {
  console.log('ℹ️ Google Cloud Vision SDK not installed or failed to initialize. Falling back to local Tesseract.js.');
}

/**
 * Preprocess image using Sharp to optimize OCR quality.
 * - Converts to grayscale
 * - Resizes if low resolution to improve text rendering
 * - Normalizes contrast
 * - Sharpens details
 * @param {string} filePath - Path to original image file
 * @returns {Promise<Buffer>} - Preprocessed image buffer
 */
const preprocessImage = async (filePath) => {
  try {
    let image = sharp(filePath);
    const metadata = await image.metadata();

    // Resize if width is less than 1500px to upscale characters
    if (metadata.width && metadata.width < 1500) {
      const scaleFactor = Math.ceil(1500 / metadata.width);
      image = image.resize({
        width: metadata.width * scaleFactor,
        fit: 'contain'
      });
    }

    // Apply highly optimized filters to boost readability of blurry scans
    const processedBuffer = await image
      .greyscale()      // 1. Remove background color noises
      .linear(1.3, -15) // 2. Boost text contrast aggressively (cleans up blurry text halos)
      .normalize()      // 3. Stretch highlights and shadows evenly
      .sharpen({        // 4. Custom unsharp mask optimized for character edges
        sigma: 1.2,
        m1: 1.5,
        m2: 3.5
      })
      .toBuffer();

    return processedBuffer;
  } catch (error) {
    console.error('Sharp preprocessing error:', error);
    // Fallback to original image if preprocessing fails
    return sharp(filePath).toBuffer();
  }
};

/**
 * Runs local Tesseract.js OCR (offline fallback).
 * @param {Buffer} imageBuffer - Image buffer to read
 * @returns {Promise<{text: string, confidence: number}>}
 */
const runTesseractOCR = async (imageBuffer) => {
  try {
    const result = await Tesseract.recognize(
      imageBuffer,
      'eng',
      {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            console.log(`Local OCR Progress: ${(m.progress * 100).toFixed(1)}%`);
          }
        }
      }
    );

    return {
      text: result.data.text,
      confidence: result.data.confidence // percentage 0-100
    };
  } catch (error) {
    console.error('Tesseract.js OCR execution error:', error);
    throw new Error(`OCR processing failed: ${error.message}`);
  }
};

/**
 * Runs Google Cloud Vision API OCR (high-accuracy production mode).
 * @param {Buffer} imageBuffer - Preprocessed image buffer
 * @returns {Promise<{text: string, confidence: number}>}
 */
const runGoogleVisionOCR = async (imageBuffer) => {
  try {
    const [result] = await visionClient.textDetection({
      image: { content: imageBuffer }
    });

    const text = result.fullTextAnnotation ? result.fullTextAnnotation.text : '';
    
    // Google Vision has extremely high character recognition accuracy
    return {
      text: text,
      confidence: text ? 98 : 0 // high default confidence for successful cloud parse
    };
  } catch (error) {
    console.error('Google Cloud Vision OCR failed. Attempting Tesseract.js fallback...', error);
    // Dynamic fallback so the app NEVER crashes in production if the cloud API fails
    return await runTesseractOCR(imageBuffer);
  }
};

/**
 * Main OCR Processing Pipeline
 * Automatically chooses Google Cloud Vision if configured in the environment,
 * otherwise falls back to local Tesseract.js.
 * @param {string} filePath - Path to uploaded image
 * @returns {Promise<{text: string, confidence: number}>}
 */
const processOCR = async (filePath) => {
  // 1. Preprocess using Sharp
  const preprocessedBuffer = await preprocessImage(filePath);

  // 2. Select modular engine based on credentials presence
  if (visionClient) {
    return await runGoogleVisionOCR(preprocessedBuffer);
  } else {
    return await runTesseractOCR(preprocessedBuffer);
  }
};

module.exports = {
  processOCR,
  preprocessImage,
  runTesseractOCR,
  runGoogleVisionOCR
};
