import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import QRCode from 'qrcode';

export interface CertificateRenderLayout {
  qrX: number;
  qrY: number;
  qrSize: number;
  nameX: number;
  nameY: number;
  courseX: number;
  courseY: number;
  gradeX: number;
  gradeY: number;
  dateX: number;
  dateY: number;
}

export interface CertificateRenderInput {
  templateBuffer?: Buffer | null;
  templateMimeType?: string | null;
  studentName: string;
  rollNumber?: string | null;
  courseName: string;
  grade: string;
  completionDate: string;
  issuerName: string;
  credentialId: string;
  blockIndex: number;
  blockHash: string;
  verificationUrl: string;
  layout?: Partial<CertificateRenderLayout>;
}

const DEFAULT_LAYOUT: CertificateRenderLayout = {
  qrX: 60,
  qrY: 54,
  qrSize: 92,
  nameX: 421,
  nameY: 325,
  courseX: 421,
  courseY: 258,
  gradeX: 421,
  gradeY: 218,
  dateX: 421,
  dateY: 180,
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export async function renderCertificatePdf(input: CertificateRenderInput): Promise<Buffer> {
  const layout: CertificateRenderLayout = {
    ...DEFAULT_LAYOUT,
    ...input.layout,
  };

  let pdfDoc: PDFDocument;
  let usedCustomTemplate = false;

  if (input.templateBuffer && input.templateMimeType === 'application/pdf') {
    pdfDoc = await PDFDocument.load(input.templateBuffer);
    usedCustomTemplate = true;
  } else if (
    input.templateBuffer &&
    (input.templateMimeType === 'image/png' || input.templateMimeType === 'image/jpeg')
  ) {
    pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([842, 595]); // A4 Landscape
    const embeddedImage =
      input.templateMimeType === 'image/png'
        ? await pdfDoc.embedPng(input.templateBuffer)
        : await pdfDoc.embedJpg(input.templateBuffer);
    page.drawImage(embeddedImage, { x: 0, y: 0, width: 842, height: 595 });
    usedCustomTemplate = true;
  } else {
    pdfDoc = await PDFDocument.create();
    pdfDoc.addPage([842, 595]); // A4 Landscape
  }

  const page = pdfDoc.getPages()[0];
  const { width, height } = page.getSize();
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  if (!usedCustomTemplate) {
    // Clean built-in institutional certificate design
    page.drawRectangle({
      x: 0,
      y: 0,
      width,
      height,
      color: rgb(0.99, 0.99, 0.985),
    });
    page.drawRectangle({
      x: 24,
      y: 24,
      width: width - 48,
      height: height - 48,
      borderColor: rgb(0.04, 0.145, 0.25),
      borderWidth: 2,
    });
    page.drawRectangle({
      x: 32,
      y: 32,
      width: width - 64,
      height: height - 64,
      borderColor: rgb(0.77, 0.54, 0.16),
      borderWidth: 0.75,
    });

    const issuerText = input.issuerName.toUpperCase();
    const issuerWidth = fontBold.widthOfTextAtSize(issuerText, 12);
    page.drawText(issuerText, {
      x: (width - issuerWidth) / 2,
      y: height - 88,
      size: 12,
      font: fontBold,
      color: rgb(0.055, 0.39, 0.85),
    });

    const headingText = 'Certificate of Completion';
    const headingWidth = fontBold.widthOfTextAtSize(headingText, 30);
    page.drawText(headingText, {
      x: (width - headingWidth) / 2,
      y: height - 134,
      size: 30,
      font: fontBold,
      color: rgb(0.04, 0.145, 0.25),
    });

    const subText = 'This certifies that';
    const subWidth = fontRegular.widthOfTextAtSize(subText, 13);
    page.drawText(subText, {
      x: (width - subWidth) / 2,
      y: height - 190,
      size: 13,
      font: fontRegular,
      color: rgb(0.32, 0.38, 0.46),
    });
  }

  // Stamp Student Name (centered around nameX)
  const nameSize = 26;
  const nameText = input.studentName.trim();
  const nameWidth = fontBold.widthOfTextAtSize(nameText, nameSize);
  page.drawText(nameText, {
    x: clamp(layout.nameX - nameWidth / 2, 40, width - nameWidth - 40),
    y: clamp(layout.nameY, 40, height - 40),
    size: nameSize,
    font: fontBold,
    color: rgb(0.04, 0.145, 0.25),
  });

  // Stamp Course Name
  const courseSize = 16;
  const courseText = input.courseName.trim();
  const courseWidth = fontBold.widthOfTextAtSize(courseText, courseSize);
  page.drawText(courseText, {
    x: clamp(layout.courseX - courseWidth / 2, 40, width - courseWidth - 40),
    y: clamp(layout.courseY, 40, height - 40),
    size: courseSize,
    font: fontBold,
    color: rgb(0.12, 0.2, 0.32),
  });

  // Stamp Grade / Standing
  const gradeLabel = `Grade: ${input.grade.trim()}${
    input.rollNumber ? `  |  Roll No: ${input.rollNumber.trim()}` : ''
  }`;
  const gradeWidth = fontRegular.widthOfTextAtSize(gradeLabel, 12);
  page.drawText(gradeLabel, {
    x: clamp(layout.gradeX - gradeWidth / 2, 40, width - gradeWidth - 40),
    y: clamp(layout.gradeY, 40, height - 40),
    size: 12,
    font: fontRegular,
    color: rgb(0.26, 0.33, 0.4),
  });

  // Stamp Completion Date
  const dateLabel = `Completed on ${input.completionDate}`;
  const dateWidth = fontRegular.widthOfTextAtSize(dateLabel, 11);
  page.drawText(dateLabel, {
    x: clamp(layout.dateX - dateWidth / 2, 40, width - dateWidth - 40),
    y: clamp(layout.dateY, 40, height - 40),
    size: 11,
    font: fontRegular,
    color: rgb(0.32, 0.38, 0.46),
  });

  // Embed QR Code pointing to /verify/:credentialId
  const qrSize = clamp(layout.qrSize, 48, 180);
  const qrX = clamp(layout.qrX, 24, width - qrSize - 24);
  const qrY = clamp(layout.qrY, 24, height - qrSize - 24);

  const qrPng = await QRCode.toBuffer(input.verificationUrl, {
    type: 'png',
    width: 320,
    margin: 1,
    errorCorrectionLevel: 'M',
  });
  const qrImage = await pdfDoc.embedPng(qrPng);
  page.drawRectangle({
    x: qrX - 4,
    y: qrY - 4,
    width: qrSize + 8,
    height: qrSize + 8,
    color: rgb(1, 1, 1),
    borderColor: rgb(0.84, 0.87, 0.91),
    borderWidth: 0.75,
  });
  page.drawImage(qrImage, {
    x: qrX,
    y: qrY,
    width: qrSize,
    height: qrSize,
  });

  // Stamp Credential ID & Block Proof next to QR code
  const proofX = qrX + qrSize + 16;
  page.drawText(`Credential ID: ${input.credentialId}`, {
    x: proofX,
    y: qrY + qrSize - 24,
    size: 9,
    font: fontMono,
    color: rgb(0.25, 0.32, 0.4),
  });
  page.drawText(`Ledger Block #${input.blockIndex}  |  Hash: ${input.blockHash.slice(0, 20)}...`, {
    x: proofX,
    y: qrY + qrSize - 40,
    size: 8.5,
    font: fontMono,
    color: rgb(0.35, 0.42, 0.5),
  });
  page.drawText('Scan QR code or visit portal to verify authenticity', {
    x: proofX,
    y: qrY + qrSize - 56,
    size: 8.5,
    font: fontRegular,
    color: rgb(0.4, 0.46, 0.54),
  });

  const saved = await pdfDoc.save();
  return Buffer.from(saved);
}
