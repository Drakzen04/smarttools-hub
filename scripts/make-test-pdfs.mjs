import {PDFDocument, StandardFonts} from 'pdf-lib';
import {writeFileSync} from 'node:fs';

async function make(pages, label) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < pages; i++) {
    const page = doc.addPage([300, 400]);
    page.drawText(`${label} - Page ${i + 1}`, {x: 40, y: 200, size: 18, font});
  }
  writeFileSync(`/tmp/sth-test/${label}.pdf`, await doc.save());
}
await make(3, 'alpha');
await make(2, 'beta');
console.log('PDFs de test créés');
