const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/auth');
const { getQuestions, buildQuestionSet, getQuestion } = require('../services/questionBankService');

// GET /api/questions — list/filter questions
router.get('/', protect, (req, res) => {
  const { category, difficulty, tags, limit } = req.query;
  const questions = getQuestions({
    category,
    difficulty,
    tags:  tags ? tags.split(',') : undefined,
    limit: limit ? parseInt(limit) : undefined,
  });
  res.json({ questions, total: questions.length });
});

// GET /api/questions/build — generate a question set for a session
router.get('/build', protect, (req, res) => {
  const { interviewType, count, focusTags } = req.query;
  const set = buildQuestionSet({
    interviewType,
    count:     count     ? parseInt(count) : 6,
    focusTags: focusTags ? focusTags.split(',') : [],
  });
  res.json({ questions: set, count: set.length });
});

// GET /api/questions/:id
router.get('/:id', protect, (req, res) => {
  const q = getQuestion(req.params.id);
  if (!q) return res.status(404).json({ error: 'Question not found.' });
  res.json({ question: q });
});

module.exports = router;
