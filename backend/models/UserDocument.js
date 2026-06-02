const mongoose = require('mongoose');

const UserDocumentSchema = new mongoose.Schema({
  imageUrl: {
    type: String,
    required: true
  },
  documentType: {
    type: String,
    enum: ['Aadhaar', 'PAN', 'Ration Card'],
    required: true
  },
  extractedData: {
    type: Map,
    of: String,
    default: {}
  },
  verifiedData: {
    type: Map,
    of: String,
    default: {}
  },
  extractionStatus: {
    type: String,
    enum: ['success', 'failed'],
    default: 'success'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('UserDocument', UserDocumentSchema);
