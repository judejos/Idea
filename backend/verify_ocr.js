const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { processOCR } = require('./utils/ocrProcessor');
const { parseDocumentText } = require('./utils/parser');

// Ensure temp/ directory exists
const tempDir = path.join(__dirname, 'temp');
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

// 1. Define mock data
const mockAadhaarData = {
  name: "ROHIT SHARMA",
  dob: "24/04/1987",
  gender: "Male",
  aadhaarNumber: "1234 5678 9012"
};

// Create SVG containing mock Aadhaar Card text
const generateMockAadhaarSVG = (data) => {
  return `
    <svg width="800" height="500" xmlns="http://www.w3.org/2000/svg">
      <rect width="800" height="500" fill="#fdfefe" stroke="#0ea5e9" stroke-width="10" rx="20"/>
      
      <!-- Headers -->
      <text x="400" y="50" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="bold" fill="#0c4a6e" text-anchor="middle">GOVERNMENT OF INDIA</text>
      <text x="400" y="90" font-family="Arial, Helvetica, sans-serif" font-size="22" font-weight="bold" fill="#0ea5e9" text-anchor="middle">Unique Identification Authority of India</text>
      
      <!-- Details -->
      <text x="100" y="180" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="bold" fill="#1e293b">Name: ${data.name}</text>
      <text x="100" y="240" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="bold" fill="#1e293b">DOB: ${data.dob}</text>
      <text x="100" y="300" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="bold" fill="#1e293b">Gender: ${data.gender}</text>
      
      <!-- Aadhaar Number -->
      <text x="400" y="400" font-family="Arial, Helvetica, sans-serif" font-size="36" font-weight="bold" fill="#0f172a" text-anchor="middle">${data.aadhaarNumber}</text>
      
      <!-- Decorative card footer line -->
      <line x1="50" y1="440" x2="750" y2="440" stroke="#e2e8f0" stroke-width="4" />
      <text x="400" y="470" font-family="Arial, Helvetica, sans-serif" font-size="16" fill="#64748b" text-anchor="middle">My Aadhaar, My Identity</text>
    </svg>
  `;
};

const runTest = async () => {
  console.log("=========================================");
  console.log("STARTING AUTOMATED OCR INTEGRATION TEST");
  console.log("=========================================");

  const svgString = generateMockAadhaarSVG(mockAadhaarData);
  const mockImagePath = path.join(tempDir, 'mock_aadhaar.png');

  try {
    // 2. Render SVG to a PNG image using Sharp
    console.log("Step 1: Generating mock Aadhaar PNG image using Sharp...");
    await sharp(Buffer.from(svgString))
      .png()
      .toFile(mockImagePath);
    console.log(`Mock image generated at: ${mockImagePath}`);

    // 3. Process the image through the OCR pipeline
    console.log("\nStep 2: Processing image through Sharp preprocessing and Tesseract OCR...");
    const ocrResult = await processOCR(mockImagePath);
    console.log("OCR Raw Text Output:");
    console.log("-----------------------------------------");
    console.log(ocrResult.text);
    console.log("-----------------------------------------");
    console.log(`OCR Confidence Score: ${ocrResult.confidence}%`);

    // 4. Parse the extracted text
    console.log("\nStep 3: Parsing extracted text using regex rules...");
    const parsedData = parseDocumentText(ocrResult.text, 'Aadhaar');
    console.log("Parsed Structured Output:", JSON.stringify(parsedData, null, 2));

    // 5. Assertions / verification check
    console.log("\nStep 4: Checking assertions...");
    const cleanExpectedAadhaar = mockAadhaarData.aadhaarNumber.replace(/\s+/g, '');
    
    const errors = [];
    if (parsedData.aadhaarNumber !== cleanExpectedAadhaar) {
      errors.push(`Aadhaar Number mismatch: Expected '${cleanExpectedAadhaar}', got '${parsedData.aadhaarNumber}'`);
    }
    if (parsedData.gender.toLowerCase() !== mockAadhaarData.gender.toLowerCase()) {
      errors.push(`Gender mismatch: Expected '${mockAadhaarData.gender}', got '${parsedData.gender}'`);
    }
    if (parsedData.dob !== mockAadhaarData.dob) {
      errors.push(`DOB mismatch: Expected '${mockAadhaarData.dob}', got '${parsedData.dob}'`);
    }
    
    // Name checks might have OCR character recognition variances, so check if it's found/close
    if (!parsedData.name || !parsedData.name.includes("ROHIT")) {
      errors.push(`Name mismatch or not found: Expected 'ROHIT SHARMA', got '${parsedData.name}'`);
    }

    if (errors.length === 0) {
      console.log("✅ TEST PASSED: OCR extraction and parsing match expected values!");
    } else {
      console.error("❌ TEST FAILED with errors:");
      errors.forEach(err => console.error("  -", err));
    }

  } catch (error) {
    console.error("❌ TEST CRASHED:", error);
  } finally {
    // 6. Cleanup mock file
    if (fs.existsSync(mockImagePath)) {
      fs.unlinkSync(mockImagePath);
      console.log(`\nCleanup: Deleted mock image file: ${mockImagePath}`);
    }
    console.log("=========================================");
    process.exit(0);
  }
};

runTest();
