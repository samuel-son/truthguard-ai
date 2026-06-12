/**
 * Report Routes
 * PDF report generation and download
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const { verifyToken } = require('../middleware/auth');
const { generateReport } = require('../services/pdfService');
const { getResponseByQuestionId, getClaimsByResponseId, saveReport, getUserById } = require('../services/dbService');

/**
 * POST /api/reports/generate/:questionId
 * Generate and return PDF report for a question analysis
 */
router.post('/generate/:questionId', verifyToken, async (req, res) => {
  try {
    const { questionId } = req.params;

    // Fetch response data
    const response = await getResponseByQuestionId(questionId);
    if (!response) {
      return res.status(404).json({ error: 'Analysis not found' });
    }

    const claims = await getClaimsByResponseId(response.id);
    const user = await getUserById(req.user.uid);

    // Build report data
    const reportData = {
      question: req.body.question || 'Question not available',
      answer: response.response,
      claims,
      reliabilityScore: response.reliabilityScore,
      summary: response.summary,
      userName: user?.fullName || req.user.email,
      timestamp: response.createdAt?.toDate?.() || new Date()
    };

    // Generate PDF
    const pdfPath = await generateReport(reportData);
    const filename = path.basename(pdfPath);

    // Save report record
    await saveReport(response.id, pdfPath);

    // Stream PDF to client
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    const fileStream = fs.createReadStream(pdfPath);
    fileStream.pipe(res);

    fileStream.on('end', () => {
      // Clean up temp file after sending
      setTimeout(() => {
        fs.unlink(pdfPath, () => {});
      }, 5000);
    });

  } catch (error) {
    console.error('Report generation error:', error);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

module.exports = router;
