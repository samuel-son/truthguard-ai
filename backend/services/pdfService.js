/**
 * PDF Report Generation Service
 * Generates professional academic-style verification reports
 */

const PDFDocument = require('pdfkit');
const path = require('path');
const fs = require('fs');

// Ensure reports directory exists
const REPORTS_DIR = path.join(__dirname, '../reports');
if (!fs.existsSync(REPORTS_DIR)) {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
}

// Color constants
const COLORS = {
  primary: '#1E3A5F',
  accent: '#3B82F6',
  verified: '#10B981',
  partial: '#F59E0B',
  unverified: '#F97316',
  hallucination: '#EF4444',
  dark: '#111827',
  gray: '#6B7280',
  lightGray: '#E5E7EB'
};

/**
 * Get badge color by verification status
 */
function getStatusColor(status) {
  const map = {
    verified: COLORS.verified,
    partially_verified: COLORS.partial,
    unverified: COLORS.unverified,
    hallucination: COLORS.hallucination
  };
  return map[status] || COLORS.gray;
}

/**
 * Format status label
 */
function formatStatus(status) {
  const map = {
    verified: 'VERIFIED',
    partially_verified: 'PARTIALLY VERIFIED',
    unverified: 'UNVERIFIED',
    hallucination: 'HALLUCINATION DETECTED'
  };
  return map[status] || status.toUpperCase();
}

/**
 * Generate a PDF verification report
 * @param {Object} reportData
 * @returns {Promise<string>} - Path to generated PDF file
 */
async function generateReport(reportData) {
  const {
    question,
    answer,
    claims,
    reliabilityScore,
    summary,
    userName,
    timestamp
  } = reportData;

  const filename = `truthguard_report_${Date.now()}.pdf`;
  const filepath = path.join(REPORTS_DIR, filename);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 60, bottom: 60, left: 60, right: 60 },
      info: {
        Title: 'TruthGuard AI Verification Report',
        Author: 'TruthGuard AI System',
        Subject: 'AI Hallucination Detection Report'
      }
    });

    const stream = fs.createWriteStream(filepath);
    doc.pipe(stream);

    // ─── Header ───────────────────────────────────────────────────────────────
    doc.rect(0, 0, doc.page.width, 100).fill(COLORS.primary);

    doc.fillColor('#FFFFFF')
       .fontSize(24)
       .font('Helvetica-Bold')
       .text('TRUTHGUARD AI', 60, 25);

    doc.fontSize(11)
       .font('Helvetica')
       .text('AI Hallucination Detection & Verification Report', 60, 55);

    doc.fontSize(9)
       .text(`Generated: ${new Date(timestamp).toLocaleString()}  |  User: ${userName || 'Anonymous'}`, 60, 75);

    // ─── Reliability Score Banner ──────────────────────────────────────────────
    const scoreColor = reliabilityScore >= 70 ? COLORS.verified : reliabilityScore >= 50 ? COLORS.partial : COLORS.hallucination;

    doc.rect(60, 115, doc.page.width - 120, 55).fill(scoreColor).fillOpacity(0.1);
    doc.rect(60, 115, 6, 55).fill(scoreColor);

    doc.fillColor(COLORS.dark)
       .fontSize(12)
       .font('Helvetica-Bold')
       .text('OVERALL RELIABILITY SCORE', 78, 122);

    doc.fillColor(scoreColor)
       .fontSize(28)
       .font('Helvetica-Bold')
       .text(`${reliabilityScore}%`, 78, 138);

    doc.fillColor(COLORS.gray)
       .fontSize(9)
       .font('Helvetica')
       .text(getScoreLabel(reliabilityScore), 130, 150);

    // ─── Question Section ──────────────────────────────────────────────────────
    doc.moveDown(4);
    doc.fillColor(COLORS.primary)
       .fontSize(13)
       .font('Helvetica-Bold')
       .text('QUESTION ANALYZED', 60);

    doc.moveTo(60, doc.y + 3).lineTo(doc.page.width - 60, doc.y + 3).stroke(COLORS.accent);
    doc.moveDown(0.5);

    doc.fillColor(COLORS.dark)
       .fontSize(11)
       .font('Helvetica')
       .text(question, 60, doc.y, { width: doc.page.width - 120 });

    // ─── AI Response Section ───────────────────────────────────────────────────
    doc.moveDown(1.5);
    doc.fillColor(COLORS.primary)
       .fontSize(13)
       .font('Helvetica-Bold')
       .text('AI-GENERATED RESPONSE');

    doc.moveTo(60, doc.y + 3).lineTo(doc.page.width - 60, doc.y + 3).stroke(COLORS.accent);
    doc.moveDown(0.5);

    doc.rect(60, doc.y, doc.page.width - 120, 10).fill('#F8FAFF');
    doc.fillColor(COLORS.dark)
       .fontSize(10)
       .font('Helvetica')
       .text(answer, 65, doc.y, { width: doc.page.width - 130 });

    // ─── Claims Section ────────────────────────────────────────────────────────
    doc.moveDown(2);
    doc.fillColor(COLORS.primary)
       .fontSize(13)
       .font('Helvetica-Bold')
       .text(`CLAIM VERIFICATION RESULTS (${claims.length} claims extracted)`);

    doc.moveTo(60, doc.y + 3).lineTo(doc.page.width - 60, doc.y + 3).stroke(COLORS.accent);
    doc.moveDown(0.5);

    claims.forEach((claim, index) => {
      // Check if we need a new page
      if (doc.y > doc.page.height - 180) {
        doc.addPage();
      }

      const statusColor = getStatusColor(claim.status);

      // Claim box
      const boxY = doc.y;
      doc.rect(60, boxY, doc.page.width - 120, 5).fill(statusColor);

      doc.fillColor(COLORS.dark)
         .fontSize(10)
         .font('Helvetica-Bold')
         .text(`Claim ${index + 1}: ${claim.claimText || claim.text}`, 60, boxY + 10, {
           width: doc.page.width - 180
         });

      const statusLabel = formatStatus(claim.status);
      doc.fillColor(statusColor)
         .fontSize(9)
         .font('Helvetica-Bold')
         .text(statusLabel, doc.page.width - 170, boxY + 10);

      doc.fillColor(COLORS.gray)
         .fontSize(9)
         .font('Helvetica')
         .text(`Confidence: ${claim.confidenceScore}%  |  ${claim.verdict || ''}`, 60, doc.y + 2);

      if (claim.explanation) {
        doc.fillColor(COLORS.dark)
           .fontSize(9)
           .font('Helvetica')
           .text(claim.explanation, 60, doc.y + 4, { width: doc.page.width - 120 });
      }

      // Sources
      if (claim.sources && claim.sources.length > 0) {
        doc.fillColor(COLORS.accent)
           .fontSize(8)
           .font('Helvetica-Bold')
           .text('Sources:', 60, doc.y + 4);

        claim.sources.slice(0, 2).forEach(src => {
          doc.fillColor(COLORS.accent)
             .fontSize(8)
             .font('Helvetica')
             .text(`• ${src.source || src.title}: ${src.link || ''}`, 70, doc.y + 2, {
               width: doc.page.width - 140
             });
        });
      }

      doc.moveDown(1.2);
      doc.moveTo(60, doc.y).lineTo(doc.page.width - 60, doc.y).lineWidth(0.5).stroke(COLORS.lightGray);
      doc.moveDown(0.5);
    });

    // ─── Summary Section ───────────────────────────────────────────────────────
    if (summary) {
      if (doc.y > doc.page.height - 200) doc.addPage();

      doc.moveDown(1);
      doc.fillColor(COLORS.primary)
         .fontSize(13)
         .font('Helvetica-Bold')
         .text('ANALYSIS SUMMARY');

      doc.moveTo(60, doc.y + 3).lineTo(doc.page.width - 60, doc.y + 3).stroke(COLORS.accent);
      doc.moveDown(0.5);

      if (summary.overallAssessment) {
        doc.fillColor(COLORS.dark)
           .fontSize(10)
           .font('Helvetica')
           .text(summary.overallAssessment, 60, doc.y, { width: doc.page.width - 120 });
      }

      if (summary.keyFindings?.length) {
        doc.moveDown(0.8);
        doc.fillColor(COLORS.dark).fontSize(10).font('Helvetica-Bold').text('Key Findings:');
        summary.keyFindings.forEach(f => {
          doc.fillColor(COLORS.dark)
             .fontSize(9)
             .font('Helvetica')
             .text(`• ${f}`, 65, doc.y + 2, { width: doc.page.width - 130 });
        });
      }

      if (summary.recommendations?.length) {
        doc.moveDown(0.8);
        doc.fillColor(COLORS.dark).fontSize(10).font('Helvetica-Bold').text('Recommendations:');
        summary.recommendations.forEach(r => {
          doc.fillColor(COLORS.dark)
             .fontSize(9)
             .font('Helvetica')
             .text(`• ${r}`, 65, doc.y + 2, { width: doc.page.width - 130 });
        });
      }
    }

    // ─── Statistics Summary ────────────────────────────────────────────────────
    if (doc.y > doc.page.height - 150) doc.addPage();

    doc.moveDown(1.5);
    const verifiedCount = claims.filter(c => c.status === 'verified').length;
    const hallCount = claims.filter(c => c.status === 'hallucination').length;
    const partialCount = claims.filter(c => c.status === 'partially_verified').length;
    const unverifiedCount = claims.filter(c => c.status === 'unverified').length;

    doc.rect(60, doc.y, doc.page.width - 120, 70).fill('#F8FAFF');

    doc.fillColor(COLORS.primary).fontSize(11).font('Helvetica-Bold').text('VERIFICATION STATISTICS', 70, doc.y + 8);

    const statsY = doc.y + 4;
    const colW = (doc.page.width - 140) / 4;

    const stats = [
      { label: 'Verified', count: verifiedCount, color: COLORS.verified },
      { label: 'Partial', count: partialCount, color: COLORS.partial },
      { label: 'Unverified', count: unverifiedCount, color: COLORS.unverified },
      { label: 'Hallucinations', count: hallCount, color: COLORS.hallucination }
    ];

    stats.forEach((s, i) => {
      const x = 70 + i * colW;
      doc.fillColor(s.color).fontSize(20).font('Helvetica-Bold').text(s.count.toString(), x, statsY + 15);
      doc.fillColor(COLORS.gray).fontSize(8).font('Helvetica').text(s.label, x, statsY + 38);
    });

    // ─── Footer ────────────────────────────────────────────────────────────────
    doc.rect(0, doc.page.height - 40, doc.page.width, 40).fill(COLORS.primary);
    doc.fillColor('#FFFFFF')
       .fontSize(8)
       .font('Helvetica')
       .text(
         'TruthGuard AI  |  AI Hallucination Detection System  |  For verification purposes only',
         60, doc.page.height - 25,
         { align: 'center', width: doc.page.width - 120 }
       );

    doc.end();

    stream.on('finish', () => resolve(filepath));
    stream.on('error', reject);
  });
}

function getScoreLabel(score) {
  if (score >= 90) return 'Highly Reliable';
  if (score >= 70) return 'Reliable';
  if (score >= 50) return 'Needs Review';
  return 'Possible Hallucination';
}

module.exports = { generateReport };
