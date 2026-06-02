/**
 * Parse raw OCR text based on the selected document type.
 */

const parseAadhaar = (text) => {
  const result = {
    aadhaarNumber: '',
    name: '',
    dob: '',
    gender: '',
    address: ''
  };

  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  // 1. Aadhaar Number: Allow optional spaces or hyphens and normalize to 12 digits
  const aadhaarRegex = /\b\d{4}[ -]\d{4}[ -]\d{4}\b|\b\d{12}\b/;
  const matchAadhaar = text.match(aadhaarRegex);
  if (matchAadhaar) {
    result.aadhaarNumber = matchAadhaar[0].replace(/[ -]/g, '');
  }

  // 2. Gender: Male / Female / Transgender
  if (/female/i.test(text)) {
    result.gender = 'Female';
  } else if (/male/i.test(text)) {
    result.gender = 'Male';
  } else if (/transgender/i.test(text)) {
    result.gender = 'Transgender';
  }

  // 3. DOB: DD/MM/YYYY or DD-MM-YYYY or YYYY (Year of Birth)
  const dobRegex = /(?:DOB|Birth|Date\s+of\s+Birth)\s*[:\s-]*\s*(\d{2}[-\/]\d{2}[-\/]\d{4})/i;
  const yobRegex = /(?:Year\s+of\s+Birth|YOB)\s*[:\s-]*\s*(\d{4})/i;
  
  const matchDob = text.match(dobRegex);
  if (matchDob) {
    result.dob = matchDob[1].replace(/-/g, '/');
  } else {
    const matchYob = text.match(yobRegex);
    if (matchYob) {
      result.dob = `01/01/${matchYob[1]}`; // fallback default
    } else {
      // Find any DD/MM/YYYY or DD-MM-YYYY date
      const generalDateRegex = /\b(\d{2}[-\/]\d{2}[-\/]\d{4})\b/;
      const matchGeneralDate = text.match(generalDateRegex);
      if (matchGeneralDate) {
        result.dob = matchGeneralDate[1].replace(/-/g, '/');
      }
    }
  }

  // 4. Name: Check for explicit "Name:" pattern first (allowing space separator), then fallback to candidate lines
  const explicitNameRegex = /(?:Name|Full\s+Name)\s*[:\s-]+\s*([A-Za-z ]+)/i;
  const matchExplicitName = text.match(explicitNameRegex);
  if (matchExplicitName) {
    result.name = matchExplicitName[1].trim();
  } else {
    const nameBlacklist = [
      'government', 'india', 'unique', 'identification', 'authority', 
      'enrollment', 'help', 'yojana', 'download', 'phone', 'signature',
      'female', 'male', 'transgender', 'dob', 'birth', 'yob', 'address',
      'relation', 'father', 'mother', 'husband', 'wife', 'card', 'no'
    ];

    let nameCandidates = [];
    lines.forEach((line) => {
      // Clean up common labels from the line before testing
      const cleanLine = line.replace(/^(?:Name|Full\s+Name)\s*[:\s-]+/i, '').trim();
      // Allow letters, spaces, dots, and hyphens for initials e.g. K. P. SHARMA
      const isAlphabetic = /^[A-Za-z\s.-]{3,40}$/.test(cleanLine);
      const hasBlacklist = nameBlacklist.some(word => new RegExp(word, 'i').test(cleanLine));
      if (isAlphabetic && !hasBlacklist) {
        nameCandidates.push(cleanLine);
      }
    });

    if (nameCandidates.length > 0) {
      result.name = nameCandidates[0];
    }
  }

  // 5. Address (for back side of Aadhaar, starts with "Address:" or "C/O")
  const addressRegex = /(?:Address|C\/O|S\/O|D\/O|W\/O)\s*[:\s-]*\s*([\s\S]+)/i;
  const matchAddress = text.match(addressRegex);
  if (matchAddress) {
    let cleanAddress = matchAddress[1].split(/\n\n/)[0]; // stop at double newline
    
    // Stop capturing address when we see common footer keywords to avoid garbage
    const stopKeywords = [/unique/i, /identification/i, /authority/i, /help/i, /yojana/i, /toll-free/i, /email/i, /www\./i, /telephone/i, /phone/i];
    const addrLines = cleanAddress.split('\n');
    let validAddrLines = [];
    for (let line of addrLines) {
      if (stopKeywords.some(regex => regex.test(line))) {
        break;
      }
      validAddrLines.push(line);
    }
    cleanAddress = validAddrLines.join('\n');
    cleanAddress = cleanAddress.replace(/\d{4}\s\d{4}\s\d{4}/g, ''); // remove aadhaar number
    result.address = cleanAddress.replace(/\s+/g, ' ').trim();
  }

  return result;
};

const parsePan = (text) => {
  const result = {
    panNumber: '',
    name: '',
    fathersName: '',
    dob: ''
  };

  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  // 1. PAN Number: Allow optional spaces in the format [A-Z]{5}[0-9]{4}[A-Z]
  const panRegex = /\b[A-Za-z]{5}\s*\d{4}\s*[A-Za-z]\b/;
  const matchPan = text.match(panRegex);
  if (matchPan) {
    result.panNumber = matchPan[0].replace(/\s+/g, '').toUpperCase();
  }

  // 2. DOB: DD/MM/YYYY or DD-MM-YYYY
  const dateRegex = /\b(\d{2}[-\/]\d{2}[-\/]\d{4})\b/;
  const matchDate = text.match(dateRegex);
  if (matchDate) {
    result.dob = matchDate[1].replace(/-/g, '/');
  }

  // 3. Name and Father's Name: Check for explicit labels first, then fallback to candidates
  const explicitPanName = text.match(/(?:Name|Card\s+Holder\s+Name)\s*[:\s-]+\s*([A-Za-z ]+)/i);
  const explicitFatherName = text.match(/(?:Father's\s+Name|Father\s+Name|Fathers\s+Name)\s*[:\s-]+\s*([A-Za-z ]+)/i);

  if (explicitPanName) {
    result.name = explicitPanName[1].trim();
  }
  if (explicitFatherName) {
    result.fathersName = explicitFatherName[1].trim();
  }

  if (!result.name || !result.fathersName) {
    const panHeaders = [
      'income', 'tax', 'department', 'govt', 'government', 'india', 
      'permanent', 'account', 'card', 'signature', 'number', 'holder',
      'name', 'father'
    ];

    const candidates = [];
    lines.forEach((line) => {
      const cleanLine = line.replace(/^(?:Name|Father(?:'s)?\s+Name)\s*[:\s-]+/i, '').trim();
      // Allow letters, spaces, dots, and hyphens for initials e.g. K. P. SHARMA
      const isAlphabetic = /^[A-Za-z\s.-]{3,40}$/.test(cleanLine);
      const hasHeader = panHeaders.some(header => new RegExp(header, 'i').test(cleanLine));
      if (isAlphabetic && !hasHeader) {
        candidates.push(cleanLine);
      }
    });

    if (!result.name && candidates.length >= 1) {
      result.name = candidates[0];
    }
    if (!result.fathersName && candidates.length >= 2) {
      result.fathersName = (result.name === candidates[0]) ? candidates[1] : candidates[0];
    }
  }

  return result;
};

const parseRationCard = (text) => {
  const result = {
    rationCardNumber: '',
    name: '',
    address: '',
    dob: ''
  };

  // 1. Ration Card Number: Allow spaces and hyphens
  const rcRegex = /(?:Ration\s*Card|Card|RC|Household)\s*(?:No|Number)?\s*[:\s-]*\s*([A-Z0-9-\/ ]{6,22})/i;
  const matchRc = text.match(rcRegex);
  if (matchRc) {
    result.rationCardNumber = matchRc[1].replace(/\s+/g, '').toUpperCase();
  } else {
    // fallback alphanumeric sequence of length 10-15
    const fallbackRc = /\b[A-Z0-9]{10,15}\b/i;
    const matchFallback = text.match(fallbackRc);
    if (matchFallback) {
      result.rationCardNumber = matchFallback[0].toUpperCase();
    }
  }

  // 2. Name: Look for "Head of Family", "Hof Name", "Name"
  const nameRegex = /(?:Name\s*of\s*Head|Head\s*of\s*Family|Name|HOF)\s*[:\s-]*\s*([A-Za-z\s.-]{3,30})/i;
  const matchName = text.match(nameRegex);
  if (matchName) {
    result.name = matchName[1].trim();
  }

  // 3. Address
  const addressRegex = /(?:Address|Resi)\s*[:\s-]*\s*([\s\S]+)/i;
  const matchAddress = text.match(addressRegex);
  if (matchAddress) {
    result.address = matchAddress[1].split('\n\n')[0].replace(/\s+/g, ' ').trim();
  }

  // 4. DOB / Date of Issue: Support hyphens and normalize to slashes
  const dateRegex = /\b(\d{2}[-\/]\d{2}[-\/]\d{4})\b/;
  const matchDate = text.match(dateRegex);
  if (matchDate) {
    result.dob = matchDate[1].replace(/-/g, '/');
  }

  return result;
};

const parseDocumentText = (text, documentType) => {
  // Normalize text - remove noise, make line endings clean
  const cleanText = text.replace(/\r/g, '\n').replace(/\n\s*\n/g, '\n');

  let data = {};
  switch (documentType) {
    case 'Aadhaar':
      data = parseAadhaar(cleanText);
      break;
    case 'PAN':
      data = parsePan(cleanText);
      break;
    case 'Ration Card':
      data = parseRationCard(cleanText);
      break;
    default:
      // Attempt auto-detection
      if (/income\s*tax|permanent\s*account/i.test(cleanText) || /[A-Z]{5}\d{4}[A-Z]/.test(cleanText)) {
        data = parsePan(cleanText);
        data.detectedType = 'PAN';
      } else if (/aadhaar|unique\s*identification/i.test(cleanText) || /\d{4}\s\d{4}\s\d{4}/.test(cleanText)) {
        data = parseAadhaar(cleanText);
        data.detectedType = 'Aadhaar';
      } else {
        data = parseRationCard(cleanText);
        data.detectedType = 'Ration Card';
      }
      break;
  }

  return data;
};

module.exports = {
  parseDocumentText
};
