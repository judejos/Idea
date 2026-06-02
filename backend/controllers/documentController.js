const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const UserDocument = require('../models/UserDocument');
const { processOCR } = require('../utils/ocrProcessor');
const { parseDocumentText } = require('../utils/parser');

/**
 * Handle document upload, preprocessing, OCR extraction, and parsing.
 */
const uploadAndProcess = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: 'No file uploaded' });
  }

  const tempFilePath = req.file.path;
  const documentType = req.body.documentType || 'Auto-Detect';

  try {
    // 1. Run OCR processing (preprocess + Tesseract)
    console.log(`Starting OCR processing for file: ${req.file.filename}, type: ${documentType}`);
    const ocrResult = await processOCR(tempFilePath);

    // 2. Parse extracted text
    const parsedData = parseDocumentText(ocrResult.text, documentType);

    // 3. Read image as Base64 to return to frontend (for preview & storage)
    const fileBuffer = fs.readFileSync(tempFilePath);
    const mimeType = req.file.mimetype;
    const base64Image = `data:${mimeType};base64,${fileBuffer.toString('base64')}`;

    // 4. Delete temporary file immediately after processing
    fs.unlink(tempFilePath, (err) => {
      if (err) console.error('Error deleting temp file:', err);
      else console.log(`Successfully deleted temporary file: ${tempFilePath}`);
    });

    // Determine final document type (if auto-detected)
    const finalDocumentType = documentType === 'Auto-Detect'
      ? (parsedData.detectedType || 'Aadhaar')
      : documentType;

    // Return structured response
    return res.status(200).json({
      success: true,
      message: 'OCR extraction completed successfully',
      data: {
        documentType: finalDocumentType,
        extractedData: parsedData,
        confidence: ocrResult.confidence,
        rawText: ocrResult.text,
        imageUrl: base64Image // Send base64 to frontend for saving later
      }
    });

  } catch (error) {
    console.error('Error in uploadAndProcess:', error);

    // Make sure to clean up the temp file if it still exists
    if (fs.existsSync(tempFilePath)) {
      fs.unlink(tempFilePath, (err) => {
        if (err) console.error('Error cleanup temp file:', err);
      });
    }

    return res.status(500).json({
      success: false,
      error: `OCR processing failed: ${error.message}`
    });
  }
};

/**
 * Save verified document details to MongoDB database.
 */
const saveVerifiedDocument = async (req, res) => {
  try {
    const { imageUrl, documentType, extractedData, verifiedData, extractionStatus } = req.body;

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        error: 'Database is offline. Unable to save verified document.'
      });
    }

    if (!imageUrl || !documentType || !verifiedData) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: imageUrl, documentType, or verifiedData'
      });
    }

    // Save document to DB
    const newDocument = new UserDocument({
      imageUrl,
      documentType,
      extractedData,
      verifiedData,
      extractionStatus: extractionStatus || 'success',
      createdAt: new Date()
    });

    const savedDoc = await newDocument.save();

    return res.status(201).json({
      success: true,
      message: 'Verified document details saved successfully',
      data: savedDoc
    });
  } catch (error) {
    console.error('Error saving verified document:', error);
    return res.status(500).json({
      success: false,
      error: `Database save failed: ${error.message}`
    });
  }
};

/**
 * Fetch all saved verified documents.
 */
const getDocuments = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({
        success: true,
        data: [],
        dbConnected: false,
        message: 'Database is offline. Showing empty records.'
      });
    }

    const documents = await UserDocument.find().sort({ createdAt: -1 }).limit(20);
    return res.status(200).json({
      success: true,
      data: documents
    });
  } catch (error) {
    console.error('Error retrieving documents:', error);
    return res.status(500).json({
      success: false,
      error: `Failed to retrieve records: ${error.message}`
    });
  }
};

module.exports = {
  uploadAndProcess,
  saveVerifiedDocument,
  getDocuments
};
