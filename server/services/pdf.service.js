async function extractPdfText(buffer) {
  // Loaded on demand: pdf-parse touches browser-only globals (DOMMatrix) at import
  // time, which crashes serverless hosts such as Vercel when the app starts.
  const { PDFParse } = require('pdf-parse');
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText({ pageJoiner: '\n\n' });
    return result.text || '';
  } finally {
    await parser.destroy();
  }
}

module.exports = { extractPdfText };
