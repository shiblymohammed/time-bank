import * as fs from 'fs';
import * as path from 'path';
import PDFDocument from 'pdfkit';
import * as QRCode from 'qrcode';
import type { ReportFile } from './report-files';

export interface ParticipationCertificateData {
  certificateCode: string;
  organizationName: string;
  participantName: string;
  membershipNumber?: string | null;
  eventTitle: string;
  eventVenue: string;
  eventDate: Date;
  cohortLabel?: string | null;
  attendedMinutes?: number | null;
  mark?: string | null;
  signatoryName?: string | null;
  signatoryTitle?: string | null;
  signatureImage?: Buffer | null;
  secondarySignatoryName?: string | null;
  secondarySignatoryTitle?: string | null;
  secondarySignatureImage?: Buffer | null;
  sealImage?: Buffer | null;
  issuedAt: Date;
  isSample?: boolean;
}

export interface MilestoneCertificateData {
  certificateCode: string;
  organizationName: string;
  volunteerName: string;
  membershipNumber?: string | null;
  achievementName: string;
  verifiedHours: number;
  issuedAt: Date;
  signatoryName?: string | null;
  signatoryTitle?: string | null;
}

const MALAYALAM_RE = /[\u0D00-\u0D7F]/;
const NAVY = '#0B1736';
const INDIGO = '#3B49DF';
const CORAL = '#F25C3B';
const GOLD = '#C99A3E';
const GOLD_DARK = '#9A6B1C';
const GOLD_LIGHT = '#E8CB82';
const IVORY = '#FCFBF6';

function resolveAsset(relPath: string): Buffer | null {
  const candidates = [
    path.resolve(__dirname, 'assets', relPath),
    path.resolve(__dirname, '../../src/reports/assets', relPath),
    path.resolve(__dirname, '../../assets', relPath),
    path.resolve(__dirname, '../../../assets', relPath),
    path.resolve(process.cwd(), 'src/reports/assets', relPath),
    path.resolve(process.cwd(), 'apps/api/src/reports/assets', relPath),
    path.resolve(process.cwd(), 'assets', relPath),
  ];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) return fs.readFileSync(candidate);
    } catch {
      // Try next path.
    }
  }
  return null;
}

let cachedLogo: Buffer | null | undefined;
function getDefaultLogo(): Buffer | null {
  if (cachedLogo === undefined) cachedLogo = resolveAsset('ktb-logo.png');
  return cachedLogo;
}

let cachedSerifFont: Buffer | null | undefined;
function getSerifFont(): Buffer | null {
  if (cachedSerifFont === undefined) cachedSerifFont = resolveAsset('fonts/PlayfairDisplay.ttf');
  return cachedSerifFont;
}

let cachedScriptFont: Buffer | null | undefined;
function getScriptFont(): Buffer | null {
  if (cachedScriptFont === undefined) cachedScriptFont = resolveAsset('fonts/GreatVibes.ttf');
  return cachedScriptFont;
}

let cachedMalayalamFont: Buffer | null | undefined;
function getMalayalamFont(): Buffer | null {
  if (cachedMalayalamFont === undefined)
    cachedMalayalamFont = resolveAsset('fonts/NotoSansMalayalam.ttf');
  return cachedMalayalamFont;
}

function getVerifyUrl(certificateCode: string): string {
  const base = (
    process.env.PUBLIC_WEB_URL ||
    process.env.WEB_APP_URL ||
    'https://timebank-kottakkal.duckdns.org'
  ).replace(/\/+$/, '');
  return `${base}/verify/${encodeURIComponent(certificateCode)}`;
}

async function generateQrPng(certificateCode: string): Promise<Buffer | null> {
  try {
    return await QRCode.toBuffer(getVerifyUrl(certificateCode), {
      type: 'png',
      margin: 1,
      width: 140,
      color: { dark: NAVY, light: IVORY },
    });
  } catch {
    return null;
  }
}

function formatDate(value: Date): string {
  return value.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

function formatDuration(minutes?: number | null): string | null {
  if (!minutes || minutes <= 0) return null;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs > 0 && mins > 0) return `${hrs} hr ${mins} min`;
  if (hrs > 0) return `${hrs} ${hrs === 1 ? 'hour' : 'hours'}`;
  return `${mins} minutes`;
}

type FontPicker = (text: string, opts?: { serif?: boolean; script?: boolean; bold?: boolean }) => string;

function setupFonts(doc: PDFKit.PDFDocument): { pick: FontPicker; hasScript: boolean } {
  let hasSerif = false;
  let hasScript = false;
  let hasMalayalam = false;
  const serif = getSerifFont();
  if (serif) {
    try {
      doc.registerFont('KtbSerif', serif);
      hasSerif = true;
    } catch {
      hasSerif = false;
    }
  }
  const script = getScriptFont();
  if (script) {
    try {
      doc.registerFont('KtbScript', script);
      hasScript = true;
    } catch {
      hasScript = false;
    }
  }
  const mal = getMalayalamFont();
  if (mal) {
    try {
      doc.registerFont('KtbMalayalam', mal);
      hasMalayalam = true;
    } catch {
      hasMalayalam = false;
    }
  }
  return {
    hasScript,
    pick(text: string, opts?: { serif?: boolean; script?: boolean; bold?: boolean }) {
      if (hasMalayalam && MALAYALAM_RE.test(text)) return 'KtbMalayalam';
      if (opts?.script && hasScript) return 'KtbScript';
      if (opts?.serif && hasSerif) return 'KtbSerif';
      if (opts?.serif) return opts.bold ? 'Times-Bold' : 'Times-Roman';
      return opts?.bold ? 'Helvetica-Bold' : 'Helvetica';
    },
  };
}

/** Draws a vector gold starburst rosette seal with satin ribbon tails for authentic award prestige. */
function drawOfficialRosette(doc: PDFKit.PDFDocument, cx: number, cy: number, labelTop: string, labelBottom: string) {
  doc.save();

  // Satin ribbon tails hanging below the medallion
  doc
    .moveTo(cx - 16, cy + 20)
    .lineTo(cx - 24, cy + 58)
    .lineTo(cx - 12, cy + 49)
    .lineTo(cx - 2, cy + 58)
    .lineTo(cx - 2, cy + 20)
    .closePath()
    .fill(NAVY);
  doc
    .moveTo(cx + 2, cy + 20)
    .lineTo(cx + 2, cy + 58)
    .lineTo(cx + 12, cy + 49)
    .lineTo(cx + 24, cy + 58)
    .lineTo(cx + 16, cy + 20)
    .closePath()
    .fill(INDIGO);

  // Scalloped 24-point starburst outer rim
  const points = 24;
  const outerR = 32;
  const innerR = 27.5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) doc.moveTo(px, py);
    else doc.lineTo(px, py);
  }
  doc.closePath().fillAndStroke(GOLD, GOLD_DARK);

  // Concentric inner rings
  doc.circle(cx, cy, 24).fill(NAVY);
  doc.circle(cx, cy, 21.5).lineWidth(1).strokeColor(GOLD_LIGHT).stroke();
  doc.circle(cx, cy, 18.5).fill('#FFFDF5');
  doc.circle(cx, cy, 18.5).lineWidth(0.75).strokeColor(GOLD).stroke();

  // Micro-text inside medallion
  doc
    .fillColor(GOLD_DARK)
    .font('Helvetica-Bold')
    .fontSize(5.5)
    .text(labelTop, cx - 18, cy - 10, { width: 36, align: 'center', characterSpacing: 0.6 });
  doc
    .moveTo(cx - 10, cy - 1)
    .lineTo(cx + 10, cy - 1)
    .lineWidth(0.7)
    .strokeColor(CORAL)
    .stroke();
  doc
    .fillColor(NAVY)
    .font('Helvetica-Bold')
    .fontSize(6.2)
    .text(labelBottom, cx - 18, cy + 2, { width: 36, align: 'center', characterSpacing: 0.4 });

  doc.restore();
}

/** Draws diagonal corner ribbons, double gold filigree frame, corner diamonds, and crisp original logo. */
function drawFrameAndBrand(
  doc: PDFKit.PDFDocument,
  W: number,
  H: number,
  organizationName: string,
  pick: FontPicker,
  isSample?: boolean,
): number {
  // Warm ivory parchment background
  doc.rect(0, 0, W, H).fill(IVORY);

  // Signature Kottakkal Time Bank diagonal corner ribbons (top-left & bottom-right)
  doc.save();
  // Top-left navy + coral + gold ribbon
  doc.moveTo(0, 0).lineTo(132, 0).lineTo(0, 132).closePath().fill(NAVY);
  doc.moveTo(132, 0).lineTo(146, 0).lineTo(0, 146).lineTo(0, 132).closePath().fill(GOLD);
  doc.moveTo(116, 0).lineTo(123, 0).lineTo(0, 123).lineTo(0, 116).closePath().fill(CORAL);

  // Bottom-right navy + coral + gold ribbon
  doc.moveTo(W, H).lineTo(W - 132, H).lineTo(W, H - 132).closePath().fill(NAVY);
  doc
    .moveTo(W - 132, H)
    .lineTo(W - 146, H)
    .lineTo(W, H - 146)
    .lineTo(W, H - 132)
    .closePath()
    .fill(GOLD);
  doc
    .moveTo(W - 116, H)
    .lineTo(W - 123, H)
    .lineTo(W, H - 123)
    .lineTo(W, H - 116)
    .closePath()
    .fill(CORAL);
  doc.restore();

  // Outer deep navy border + double inner gold filigree borders
  doc.lineWidth(4.5).strokeColor(NAVY).rect(22, 22, W - 44, H - 44).stroke();
  doc.lineWidth(1.6).strokeColor(GOLD).rect(31, 31, W - 62, H - 62).stroke();
  doc.lineWidth(0.6).strokeColor(GOLD_LIGHT).rect(36, 36, W - 72, H - 72).stroke();

  // Subtle decorative diamonds at inner frame midpoints (top & bottom)
  for (const [dx, dy] of [
    [W / 2, 31],
    [W / 2, H - 31],
    [31, H / 2],
    [W - 31, H / 2],
  ] as [number, number][]) {
    doc
      .moveTo(dx, dy - 4)
      .lineTo(dx + 4, dy)
      .lineTo(dx, dy + 4)
      .lineTo(dx - 4, dy)
      .closePath()
      .fill(GOLD);
  }

  // Official vector rosette badge at top-right (inside frame)
  drawOfficialRosette(doc, W - 98, 98, 'VERIFIED', 'KTB');

  if (isSample) {
    doc.save();
    doc.roundedRect(W - 266, 44, 126, 22, 6).fill('#FEF2F2');
    doc
      .fillColor('#B91C1C')
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text('SAMPLE PREVIEW', W - 266, 51, {
        width: 126,
        align: 'center',
        characterSpacing: 0.8,
      });
    doc.restore();
  }

  // Crisp full-color original Kottakkal Time Bank logo at top-center (100% opacity, never greyed)
  let y = 46;
  const logo = getDefaultLogo();
  if (logo) {
    try {
      doc.image(logo, W / 2 - 112, y, { fit: [224, 46], align: 'center', valign: 'center' });
      y += 52;
    } catch {
      y += 8;
    }
  }

  const orgLabel = `COMMUNITY TIME EXCHANGE  ·  ${organizationName.toUpperCase()}`;
  doc
    .fillColor(INDIGO)
    .font(pick(orgLabel, { bold: true }))
    .fontSize(8.8)
    .text(orgLabel, 90, y, {
      width: W - 180,
      align: 'center',
      characterSpacing: 1.8,
    });

  return y + 17;
}

/** Draws symmetrical gold ornamental divider flanking a centered script subtitle. */
function drawCeremonialHeader(
  doc: PDFKit.PDFDocument,
  W: number,
  y: number,
  mainTitle: string,
  scriptSubtitle: string,
  pick: FontPicker,
  hasScript: boolean,
): number {
  doc
    .fillColor(NAVY)
    .font(pick(mainTitle, { serif: true, bold: true }))
    .fontSize(27)
    .text(mainTitle, 90, y, {
      width: W - 180,
      align: 'center',
      characterSpacing: 3.2,
    });
  y += 32;

  // Flanking gold lines around calligraphic subtitle
  const lineY = y + 14;
  const gap = Math.min(168, Math.max(112, scriptSubtitle.length * 6.2));
  doc
    .moveTo(W / 2 - gap - 90, lineY)
    .lineTo(W / 2 - gap, lineY)
    .lineWidth(1.1)
    .strokeColor(GOLD)
    .stroke();
  doc
    .moveTo(W / 2 + gap, lineY)
    .lineTo(W / 2 + gap + 90, lineY)
    .lineWidth(1.1)
    .strokeColor(GOLD)
    .stroke();

  doc
    .fillColor(GOLD_DARK)
    .font(pick(scriptSubtitle, { script: true, serif: !hasScript }))
    .fontSize(hasScript ? 26 : 16)
    .text(scriptSubtitle, 90, y, {
      width: W - 180,
      align: 'center',
    });

  return y + 34;
}

function drawSignatureBlock(
  doc: PDFKit.PDFDocument,
  x: number,
  y: number,
  width: number,
  pick: FontPicker,
  name: string,
  title: string,
  image?: Buffer | null,
) {
  if (image && image.length > 0) {
    try {
      doc.image(image, x + (width - 130) / 2, y - 4, {
        fit: [130, 40],
        align: 'center',
        valign: 'bottom',
      });
    } catch {
      // Ignore invalid image bytes.
    }
  }
  doc
    .moveTo(x, y + 40)
    .lineTo(x + width, y + 40)
    .lineWidth(1)
    .strokeColor('#94A3B8')
    .stroke();
  doc
    .fillColor(NAVY)
    .font(pick(name, { bold: true }))
    .fontSize(10.5)
    .text(name, x, y + 46, { width, align: 'center' });
  doc
    .fillColor('#64748B')
    .font(pick(title))
    .fontSize(8.8)
    .text(title, x, y + 60, { width, align: 'center' });
}

export async function renderParticipationCertificatePdf(
  data: ParticipationCertificateData,
): Promise<ReportFile> {
  const qrPng = await generateQrPng(data.certificateCode);
  const bytes = await new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margin: 0,
      info: {
        Title: `Certificate of Participation — ${data.eventTitle}`,
        Author: data.organizationName,
      },
    });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('error', reject);
    doc.on('end', () => resolve(Buffer.concat(chunks)));

    const W = doc.page.width; // 841.89
    const H = doc.page.height; // 595.28
    const { pick, hasScript } = setupFonts(doc);

    let y = drawFrameAndBrand(doc, W, H, data.organizationName, pick, data.isSample);
    y = drawCeremonialHeader(doc, W, y, 'CERTIFICATE', 'of Participation', pick, hasScript);

    // Optional Cohort Pill (e.g. SPC Cadets / NCC / School)
    if (data.cohortLabel?.trim()) {
      const badge = data.cohortLabel.trim().toUpperCase();
      const badgeWidth = Math.min(360, Math.max(160, badge.length * 7.6 + 38));
      const bx = (W - badgeWidth) / 2;
      doc.roundedRect(bx, y, badgeWidth, 21, 10.5).fillAndStroke('#EEF2FF', '#C7D2FE');
      doc
        .fillColor(INDIGO)
        .font(pick(badge, { bold: true }))
        .fontSize(9)
        .text(badge, bx, y + 6, { width: badgeWidth, align: 'center', characterSpacing: 0.9 });
      y += 28;
    }

    // Ceremonial recipient intro
    doc
      .fillColor('#475569')
      .font('Helvetica-Oblique')
      .fontSize(11.5)
      .text('This certificate is proudly presented to', 80, y, {
        width: W - 160,
        align: 'center',
      });
    y += 16;

    // Participant Name in flowing calligraphic script (or crisp Malayalam if Malayalam characters present)
    const recipient = data.participantName || 'Community Participant';
    const isMalayalam = MALAYALAM_RE.test(recipient);
    doc
      .fillColor(NAVY)
      .font(pick(recipient, { script: !isMalayalam, serif: isMalayalam, bold: true }))
      .fontSize(isMalayalam ? 24 : hasScript ? 36 : 26)
      .text(recipient, 80, y, {
        width: W - 160,
        align: 'center',
      });
    y = Math.max(y + (isMalayalam ? 30 : 40), doc.y + 2);

    // Delicate gold accent rule beneath recipient name
    doc
      .moveTo(W / 2 - 140, y)
      .lineTo(W / 2 + 140, y)
      .lineWidth(0.9)
      .strokeColor(GOLD)
      .stroke();
    y += 7;

    if (data.membershipNumber) {
      doc
        .fillColor('#64748B')
        .font('Helvetica')
        .fontSize(9.5)
        .text(`Member ID: ${data.membershipNumber}`, 80, y, {
          width: W - 160,
          align: 'center',
          characterSpacing: 0.5,
        });
      y += 15;
    }

    // Ceremonial citation
    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(11)
      .text(
        'in appreciation of valued contribution, civic spirit, and active participation in',
        90,
        y + 2,
        {
          width: W - 180,
          align: 'center',
        },
      );
    y += 19;

    doc
      .fillColor(NAVY)
      .font(pick(data.eventTitle, { serif: true, bold: true }))
      .fontSize(17)
      .text(data.eventTitle, 90, y, {
        width: W - 180,
        align: 'center',
      });
    y = Math.max(y + 24, doc.y + 4);

    const durationText = formatDuration(data.attendedMinutes);
    const metaLine = [
      `Held on ${formatDate(data.eventDate)}`,
      data.eventVenue ? `at ${data.eventVenue}` : null,
      durationText ? `(${durationText})` : null,
    ]
      .filter(Boolean)
      .join(' ');

    doc
      .fillColor('#525260')
      .font(pick(metaLine))
      .fontSize(10.5)
      .text(metaLine, 90, y, {
        width: W - 180,
        align: 'center',
      });
    y = Math.max(y + 18, doc.y + 4);

    // Optional Marks / Grade Ribbon Pill
    if (data.mark?.trim()) {
      const boxW = 248;
      const bx = (W - boxW) / 2;
      doc.roundedRect(bx, y + 2, boxW, 25, 12.5).fillAndStroke('#FFF7ED', '#F5B971');
      const markText = `Marks / Grade:  ${data.mark.trim()}`;
      doc
        .fillColor('#9A3412')
        .font(pick(markText, { bold: true }))
        .fontSize(10.5)
        .text(markText, bx, y + 8, {
          width: boxW,
          align: 'center',
        });
    }

    // Footer: Dual Signatory OR Single Signatory + Center QR + Optional Custom Seal
    const footerY = H - 128;
    const hasSecondary = Boolean(
      data.secondarySignatoryName?.trim() ||
        data.secondarySignatoryTitle?.trim() ||
        (data.secondarySignatureImage && data.secondarySignatureImage.length > 0),
    );

    const primaryName = data.signatoryName?.trim() || data.organizationName;
    const primaryTitle = data.signatoryTitle?.trim() || 'Authorized Signatory';

    // Optional uploaded official rubber stamp / seal
    if (data.sealImage && data.sealImage.length > 0) {
      try {
        doc.save();
        doc.opacity(0.88);
        doc.image(data.sealImage, W / 2 + 64, footerY - 8, {
          fit: [66, 66],
          align: 'center',
          valign: 'center',
        });
        doc.restore();
      } catch {
        // Ignore invalid seal bytes.
      }
    }

    // Center QR code (+ Certificate ID only when dual signatories occupy the left block)
    if (qrPng) {
      try {
        doc.image(qrPng, W / 2 - 27, footerY - 6, { fit: [54, 54] });
      } catch {
        // Ignore QR draw error.
      }
    }
    if (hasSecondary) {
      doc
        .fillColor(NAVY)
        .font('Helvetica-Bold')
        .fontSize(8.2)
        .text(data.certificateCode, W / 2 - 80, footerY + 51, { width: 160, align: 'center' });
      doc
        .fillColor('#64748B')
        .font('Helvetica')
        .fontSize(7.8)
        .text(`Scan to verify · Issued ${formatDate(data.issuedAt)}`, W / 2 - 110, footerY + 62, {
          width: 220,
          align: 'center',
        });
    } else {
      doc
        .fillColor('#64748B')
        .font('Helvetica')
        .fontSize(7.8)
        .text('Scan to verify authenticity', W / 2 - 90, footerY + 53, {
          width: 180,
          align: 'center',
        });
    }

    if (hasSecondary) {
      drawSignatureBlock(
        doc,
        74,
        footerY,
        200,
        pick,
        data.secondarySignatoryName?.trim() || 'Partner Signatory',
        data.secondarySignatoryTitle?.trim() || data.cohortLabel?.trim() || 'Co-Organiser',
        data.secondarySignatureImage,
      );
    } else {
      doc
        .fillColor('#64748B')
        .font('Helvetica-Bold')
        .fontSize(8.8)
        .text('CERTIFICATE ID', 74, footerY + 22);
      doc
        .fillColor(NAVY)
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .text(data.certificateCode, 74, footerY + 35);
      doc
        .fillColor('#64748B')
        .font('Helvetica')
        .fontSize(8.8)
        .text(`Issued on ${formatDate(data.issuedAt)}`, 74, footerY + 52);
    }

    drawSignatureBlock(
      doc,
      W - 274,
      footerY,
      200,
      pick,
      primaryName,
      primaryTitle,
      data.signatureImage,
    );

    doc.end();
  });

  const safeCode = data.certificateCode.replace(/[^A-Za-z0-9_-]/g, '');
  return {
    contentType: 'application/pdf',
    fileName: `certificate-${safeCode || 'participation'}.pdf`,
    bytes,
  };
}

export async function renderMilestoneCertificatePdf(
  data: MilestoneCertificateData,
): Promise<ReportFile> {
  const qrPng = await generateQrPng(data.certificateCode);
  const bytes = await new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      layout: 'landscape',
      margin: 0,
      info: {
        Title: `Certificate of Volunteer Recognition — ${data.achievementName}`,
        Author: data.organizationName,
      },
    });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('error', reject);
    doc.on('end', () => resolve(Buffer.concat(chunks)));

    const W = doc.page.width;
    const H = doc.page.height;
    const { pick, hasScript } = setupFonts(doc);

    let y = drawFrameAndBrand(doc, W, H, data.organizationName, pick);
    y = drawCeremonialHeader(doc, W, y, 'CERTIFICATE', 'of Volunteer Recognition', pick, hasScript);

    doc
      .fillColor('#475569')
      .font('Helvetica-Oblique')
      .fontSize(11.5)
      .text('Proudly awarded in grateful recognition to', 80, y + 2, {
        width: W - 160,
        align: 'center',
      });
    y += 18;

    const recipient = data.volunteerName || 'Community Volunteer';
    const isMalayalam = MALAYALAM_RE.test(recipient);
    doc
      .fillColor(NAVY)
      .font(pick(recipient, { script: !isMalayalam, serif: isMalayalam, bold: true }))
      .fontSize(isMalayalam ? 26 : hasScript ? 38 : 28)
      .text(recipient, 80, y, { width: W - 160, align: 'center' });
    y = Math.max(y + (isMalayalam ? 32 : 42), doc.y + 2);

    doc
      .moveTo(W / 2 - 140, y)
      .lineTo(W / 2 + 140, y)
      .lineWidth(0.9)
      .strokeColor(GOLD)
      .stroke();
    y += 7;

    if (data.membershipNumber) {
      doc
        .fillColor('#64748B')
        .font('Helvetica')
        .fontSize(9.5)
        .text(`Member ID: ${data.membershipNumber}`, 80, y, {
          width: W - 160,
          align: 'center',
          characterSpacing: 0.5,
        });
      y += 16;
    }

    doc
      .fillColor('#475569')
      .font('Helvetica')
      .fontSize(11.2)
      .text(
        'for selfless voluntary service, compassion, and community solidarity, achieving the milestone of',
        90,
        y + 2,
        {
          width: W - 180,
          align: 'center',
        },
      );
    y += 20;

    doc
      .fillColor(NAVY)
      .font(pick(data.achievementName, { serif: true, bold: true }))
      .fontSize(19)
      .text(data.achievementName, 90, y, { width: W - 180, align: 'center' });
    y = Math.max(y + 28, doc.y + 6);

    // Gold Milestone Medallion Pill
    const hoursLabel = Number.isInteger(data.verifiedHours)
      ? `${data.verifiedHours} VERIFIED VOLUNTEER HOURS`
      : `${data.verifiedHours.toFixed(1)} VERIFIED VOLUNTEER HOURS`;
    const pillW = 300;
    const px = (W - pillW) / 2;
    doc.roundedRect(px, y, pillW, 28, 14).fillAndStroke('#FEF8E6', GOLD);
    doc
      .fillColor('#854D0E')
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .text(hoursLabel, px, y + 8.5, { width: pillW, align: 'center', characterSpacing: 0.9 });

    // Footer: Left = Certificate ID, Center = QR Verification, Right = Municipal Signatory
    const footerY = H - 128;

    doc
      .fillColor('#64748B')
      .font('Helvetica-Bold')
      .fontSize(8.8)
      .text('CERTIFICATE ID', 74, footerY + 22);
    doc
      .fillColor(NAVY)
      .font('Helvetica-Bold')
      .fontSize(10.5)
      .text(data.certificateCode, 74, footerY + 35);
    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(8.8)
      .text(`Awarded on ${formatDate(data.issuedAt)}`, 74, footerY + 52);

    if (qrPng) {
      try {
        doc.image(qrPng, W / 2 - 27, footerY - 6, { fit: [54, 54] });
      } catch {
        // Ignore QR draw error.
      }
    }
    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(7.8)
      .text('Scan to verify authenticity', W / 2 - 90, footerY + 53, {
        width: 180,
        align: 'center',
      });

    drawSignatureBlock(
      doc,
      W - 274,
      footerY,
      200,
      pick,
      data.signatoryName?.trim() || data.organizationName,
      data.signatoryTitle?.trim() || 'Municipal Volunteer Recognition Program',
    );

    doc.end();
  });

  const safeCode = data.certificateCode.replace(/[^A-Za-z0-9_-]/g, '');
  return {
    contentType: 'application/pdf',
    fileName: `milestone-certificate-${safeCode || 'volunteer'}.pdf`,
    bytes,
  };
}

/**
 * Minimal, zero-dependency ZIP archive builder (STORE method, valid CRC-32) for bundling
 * event certificates into a single downloadable `.zip` for schools, SPC, or NCC cohorts.
 */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]!) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function buildZipBuffer(entries: { name: string; data: Buffer }[]): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const crc = crc32(entry.data);
    const size = entry.data.length;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    local.writeUInt16LE(0, 8); // STORE
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(size, 18);
    local.writeUInt32LE(size, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);

    localParts.push(local, nameBuf, entry.data);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(0, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(size, 20);
    central.writeUInt32LE(size, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt16LE(0, 38);
    central.writeUInt32LE(offset, 42);

    centralParts.push(central, nameBuf);
    offset += local.length + nameBuf.length + size;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}
