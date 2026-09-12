const { PDFParse } = require('pdf-parse');

async function extractPdfText(buffer) {
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText({ pageJoiner: '\n\n' });
    return result.text || '';
  } finally {
    await parser.destroy();
  }
}

module.exports = { extractPdfText };
