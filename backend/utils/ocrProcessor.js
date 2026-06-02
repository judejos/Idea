const sharp = require('sharp');
const Tesseract = require('tesseract.js');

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

    // Apply filters to make text sharper for OCR
    const processedBuffer = await image
      .greyscale()      // Convert to grayscale
      .normalize()      // Enhance contrast
      .sharpen()        // Sharpen characters
      .toBuffer();

    return processedBuffer;
  } catch (error) {
    console.error('Sharp preprocessing error:', error);
    // Fallback to original image if preprocessing fails
    return sharp(filePath).toBuffer();
  }
};

/**
 * OCR Engine implementation. Uses Tesseract.js by default.
 * Can be swapped out for cloud-based APIs (e.g. Google Cloud Vision, AWS Textract) in the future.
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
          // Log OCR progress stages to console for debugging
          if (m.status === 'recognizing text') {
            console.log(`OCR Progress: ${(m.progress * 100).toFixed(1)}%`);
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
 * Main OCR Processing Pipeline
 * @param {string} filePath - Path to uploaded image
 * @returns {Promise<{text: string, confidence: number}>}
 */
const processOCR = async (filePath) => {
  // 1. Preprocess using Sharp
  const preprocessedBuffer = await preprocessImage(filePath);

  // 2. Execute OCR engine (modular support: defaults to local Tesseract.js)
  return await runTesseractOCR(preprocessedBuffer);
};

module.exports = {
  processOCR,
  preprocessImage,
  runTesseractOCR
};
