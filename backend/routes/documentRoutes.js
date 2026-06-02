const express = require('express');
const router = express.Router();
const upload = require('../middleware/uploadMiddleware');
const {
  uploadAndProcess,
  saveVerifiedDocument,
  getDocuments
} = require('../controllers/documentController');

// Route for document OCR upload & extraction
router.post('/upload', upload.single('image'), uploadAndProcess);

// Route for saving verified document details
router.post('/verify', saveVerifiedDocument);

// Route for retrieving saved records
router.get('/', getDocuments);

module.exports = router;
