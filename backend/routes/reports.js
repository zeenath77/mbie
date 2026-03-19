const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Session = require('../models/Session');

/**
 * GET /api/reports/session/:sessionId
 * Generate structured report for a completed session
 */
router.get('/session/:sessionId', protect, async (req, res, next) => {
  try {
    const session = await Session.findById(req.params.sessionId)
      .populate('candidate', 'firstName lastName email role yearsOfExp domain')
      .populate('interviewer', 'name email');

    if (!session) return res.status(404).json({ error: 'Session not found.' });

    const report = {
      reportId:    `RPT-${session._id.toString().slice(-6).toUpperCase()}`,
      generatedAt: new Date().toISOString(),
      session: {
        id:        session.sessionId,
        round:     session.round,
        type:      session.interviewType,
        duration:  session.durationMinutes,
        status:    session.status,
      },
      candidate: session.candidate,
      interviewer: session.interviewer,
      competencyScores:  session.competencyScores,
      compositeScore:    session.compositeScore,
      verdict:           session.verdict,
      insights:          session.insights,
      responseSummaries: session.responses.map(r => ({
        question:         r.questionText,
        category:         r.category,
        score:            r.score,
        chips:            r.chips,
        starCompletion:   r.nlpAnnotations?.starStructure?.completionScore,
        duration:         r.durationMs,
      })),
      signalSummary: summarizeSignals(session.signalHistory),
      cohortPercentile: session.cohortPercentile,
      cohortArchetype:  session.cohortArchetype,
    };

    res.json(report);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/reports/cohort
 * Aggregate stats across all candidates
 */
router.get('/cohort', protect, authorize('admin'), async (req, res, next) => {
  try {
    const stats = await Session.aggregate([
      { $match: { status: 'completed', compositeScore: { $exists: true } } },
      {
        $group: {
          _id:       null,
          avgScore:  { $avg: '$compositeScore' },
          maxScore:  { $max: '$compositeScore' },
          minScore:  { $min: '$compositeScore' },
          total:     { $sum: 1 },
          hireCount: { $sum: { $cond: [{ $in: ['$verdict', ['hire', 'strong_hire']] }, 1, 0] } },
        },
      },
    ]);

    res.json({ cohortStats: stats[0] || {} });
  } catch (err) {
    next(err);
  }
});

function summarizeSignals(history = []) {
  if (!history.length) return {};
  const avg = key => {
    const vals = history.map(s => s[key]).filter(v => v != null);
    return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
  };
  return {
    avgVocalConfidence:  avg('vocalConfidence'),
    avgEyeContact:       avg('eyeContact'),
    avgStressLevel:      avg('stressLevel'),
    avgAuthenticity:     avg('authenticityIndex'),
    snapshots:           history.length,
  };
}

module.exports = router;
