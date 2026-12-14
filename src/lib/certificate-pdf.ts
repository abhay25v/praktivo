import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { BRAND } from '@/config/brand';
import { formatDate } from '@/lib/utils';
import { fetchCertificateConfig } from '@/services/api';
import type { Certificate, CertificateConfig } from '@/types/database';

export function buildVerificationUrl(verificationId: string): string {
  const base =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : BRAND.appUrl;
  return `${base.replace(/\/$/, '')}/verify/${encodeURIComponent(verificationId)}`;
}

/**
 * Generates and downloads a professional, verifiable landscape PDF certificate
 * with an embedded QR code pointing to `/verify/:verificationId`.
 */
export async function downloadCertificatePdf(
  certificate: Certificate,
  configOverride?: CertificateConfig
): Promise<void> {
  const certConfig = configOverride || (await fetchCertificateConfig());
  const verifyUrl = buildVerificationUrl(certificate.verification_id);
  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 240,
    margin: 1,
    color: { dark: '#0F172A', light: '#FFFFFF' },
  });

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 841.89
  const pageHeight = doc.internal.pageSize.getHeight(); // 595.28

  // Clean neutral background
  doc.setFillColor(252, 253, 255);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Outer border (deep navy)
  doc.setDrawColor(30, 41, 59);
  doc.setLineWidth(2.5);
  doc.rect(28, 28, pageWidth - 56, pageHeight - 56);

  // Inner subtle indigo border
  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(0.75);
  doc.rect(38, 38, pageWidth - 76, pageHeight - 76);

  // Top accent bar
  doc.setFillColor(79, 70, 229);
  doc.rect(38, 38, pageWidth - 76, 8, 'F');

  // Issuer header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(79, 70, 229);
  doc.text((certificate.issuer_name || BRAND.issuerName).toUpperCase(), pageWidth / 2, 92, {
    align: 'center',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(BRAND.issuerSubtitle, pageWidth / 2, 108, { align: 'center' });

  // Main Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(30);
  doc.setTextColor(15, 23, 42);
  doc.text('Certificate of Completion', pageWidth / 2, 162, { align: 'center' });

  // Divider line
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(1);
  doc.line(pageWidth / 2 - 120, 178, pageWidth / 2 + 120, 178);

  // Presentation line
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(71, 85, 105);
  doc.text('This is to certify that', pageWidth / 2, 214, { align: 'center' });

  // Student Name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.setTextColor(15, 23, 42);
  doc.text(certificate.holder_name, pageWidth / 2, 256, { align: 'center' });

  // Description
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'has successfully satisfied all project milestones, mentor evaluations, and completion requirements for',
    pageWidth / 2,
    292,
    { align: 'center' }
  );

  // Internship Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.setTextColor(79, 70, 229);
  const titleLines = doc.splitTextToSize(certificate.internship_title, pageWidth - 180);
  doc.text(titleLines, pageWidth / 2, 326, { align: 'center' });

  // Completion Period
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(`Completion Period: ${certificate.completion_period}`, pageWidth / 2, 366, {
    align: 'center',
  });

  // Footer Metadata Columns (Left: Issuer & Dates, Right: QR Verification)
  const footerY = 445;

  // Left signature / issuer block
  if (certConfig.signature_data_url) {
    try {
      const format = certConfig.signature_data_url.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
      doc.addImage(certConfig.signature_data_url, format, 82, footerY - 22, 130, 44);
    } catch {
      // Fallback to typographic signature if image fails to decode
    }
  } else if (certConfig.signatory_name) {
    doc.setFont('times', 'italic');
    doc.setFontSize(20);
    doc.setTextColor(30, 41, 59);
    doc.text(certConfig.signatory_name, 78, footerY + 18);
  }

  doc.setDrawColor(148, 163, 184);
  doc.line(74, footerY + 26, 260, footerY + 26);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(certConfig.signatory_name || certificate.issuer_name || BRAND.issuerName, 74, footerY + 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    certConfig.signatory_title || `Authorized Program Evaluation Issuer · ${certificate.issuer_name || BRAND.issuerName}`,
    74,
    footerY + 56
  );

  // Center metadata block
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text('CERTIFICATE ID', 320, footerY + 6);
  doc.text('ISSUE DATE', 320, footerY + 40);

  doc.setFont('courier', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(certificate.certificate_number, 320, footerY + 22);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(formatDate(certificate.issued_at), 320, footerY + 56);

  // Right QR code block
  const qrSize = 86;
  const qrX = pageWidth - 74 - qrSize;
  const qrY = footerY - 18;
  doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Scan to Verify', qrX + qrSize / 2, qrY + qrSize + 12, { align: 'center' });

  // Bottom verification URL bar
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Verify authenticity online: ${verifyUrl}`, pageWidth / 2, pageHeight - 48, {
    align: 'center',
  });

  const safeName = certificate.certificate_number.replace(/[^a-zA-Z0-9-_]/g, '_');
  doc.save(`${BRAND.name}_Certificate_${safeName}.pdf`);
}
