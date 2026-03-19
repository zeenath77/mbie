/**
 * questionBankService.js
 * Manages the question library — categorised, searchable, taggable.
 * In production, these are stored in MongoDB. This file provides
 * a seeded in-memory bank for development and a DB-backed service layer.
 */

const QUESTION_BANK = [
  // ── BEHAVIORAL ──────────────────────────────────────────────
  {
    id: 'beh-001', category: 'behavioral', difficulty: 'medium',
    tags: ['leadership', 'cross-functional', 'execution'],
    text: 'Tell me about a time you led a cross-functional team through a product launch with significant constraints.',
    followUps: ['How did you handle conflicting priorities?', 'What would you do differently?'],
    scoringCriteria: { situation: true, task: true, action: true, result: true, metrics: true },
  },
  {
    id: 'beh-002', category: 'behavioral', difficulty: 'medium',
    tags: ['conflict', 'stakeholder', 'influence'],
    text: 'Describe a time you had to push back on a request from senior leadership. How did you approach it?',
    followUps: ['What was the outcome?', 'Would you handle it the same way today?'],
    scoringCriteria: { situation: true, task: true, action: true, result: true, metrics: false },
  },
  {
    id: 'beh-003', category: 'behavioral', difficulty: 'easy',
    tags: ['failure', 'learning', 'resilience'],
    text: 'Tell me about a significant professional failure and what you learned from it.',
    followUps: ['How did it change your approach?', 'How did it affect the team?'],
    scoringCriteria: { situation: true, task: true, action: true, result: true, metrics: false },
  },
  {
    id: 'beh-004', category: 'behavioral', difficulty: 'hard',
    tags: ['prioritization', 'roadmap', 'tradeoffs'],
    text: 'Walk me through a time when you had to make a hard prioritization call with incomplete information. What was your framework?',
    followUps: ['How did you communicate the decision?', 'What data would have changed your decision?'],
    scoringCriteria: { situation: true, task: true, action: true, result: true, metrics: true },
  },
  {
    id: 'beh-005', category: 'behavioral', difficulty: 'medium',
    tags: ['mentorship', 'team', 'growth'],
    text: 'Describe a time you helped a struggling team member improve their performance.',
    followUps: ['What was the specific challenge?', 'What was the long-term outcome?'],
    scoringCriteria: { situation: true, task: true, action: true, result: true, metrics: false },
  },

  // ── TECHNICAL ───────────────────────────────────────────────
  {
    id: 'tech-001', category: 'technical', difficulty: 'hard',
    tags: ['metrics', 'AI', 'ML', 'product'],
    text: 'How would you define success metrics for an AI-powered recommendation engine? Walk through precision vs recall tradeoffs for business outcomes.',
    followUps: ['How do you handle cold-start?', 'What offline eval would you set up?'],
    scoringCriteria: { situation: false, task: false, action: true, result: true, metrics: true },
  },
  {
    id: 'tech-002', category: 'technical', difficulty: 'medium',
    tags: ['system design', 'scalability', 'backend'],
    text: 'Design a notification system that needs to handle 10M users with real-time and scheduled delivery.',
    followUps: ['How would you handle failures?', 'How do you prioritize message delivery?'],
    scoringCriteria: { situation: false, task: true, action: true, result: true, metrics: true },
  },
  {
    id: 'tech-003', category: 'technical', difficulty: 'hard',
    tags: ['LLM', 'feedback', 'enterprise'],
    text: 'Walk me through how you\'d design a feedback system for an LLM-powered enterprise product.',
    followUps: ['How do you distinguish good vs bad model outputs?', 'How do you feed it back to training?'],
    scoringCriteria: { situation: false, task: true, action: true, result: true, metrics: true },
  },
  {
    id: 'tech-004', category: 'technical', difficulty: 'medium',
    tags: ['A/B testing', 'experimentation', 'data'],
    text: 'How would you set up an A/B test for a new checkout flow? What are the guardrail metrics and how long would you run it?',
    followUps: ['How do you handle novelty effects?', 'When do you stop a test early?'],
    scoringCriteria: { situation: false, task: true, action: true, result: true, metrics: true },
  },

  // ── SITUATIONAL ─────────────────────────────────────────────
  {
    id: 'sit-001', category: 'situational', difficulty: 'hard',
    tags: ['user advocacy', 'revenue', 'conflict'],
    text: 'You have data showing a new monetization feature will hurt retention by 12% but add $2M ARR. What do you recommend and how do you make the case?',
    followUps: ['Who are your key stakeholders?', 'What would change your recommendation?'],
    scoringCriteria: { situation: true, task: true, action: true, result: true, metrics: true },
  },
  {
    id: 'sit-002', category: 'situational', difficulty: 'medium',
    tags: ['deadline', 'scope', 'engineering'],
    text: 'Three weeks before launch, engineering tells you a core feature will take 2 more months. What do you do?',
    followUps: ['How do you communicate to stakeholders?', 'How do you decide what to cut?'],
    scoringCriteria: { situation: true, task: true, action: true, result: false, metrics: false },
  },
  {
    id: 'sit-003', category: 'situational', difficulty: 'easy',
    tags: ['ambiguity', 'strategy', 'discovery'],
    text: 'Your CEO says "make our mobile app better." You have no other context and 90 days. Where do you start?',
    followUps: ['How do you align on what "better" means?', 'How do you structure discovery?'],
    scoringCriteria: { situation: true, task: true, action: true, result: false, metrics: false },
  },
  {
    id: 'sit-004', category: 'situational', difficulty: 'hard',
    tags: ['data', 'intuition', 'decision'],
    text: 'Your data says users want Feature A. Your best designer and top engineer both strongly believe Feature B is the right move. What do you do?',
    followUps: ['How do you resolve the disagreement?', 'What if the data was inconclusive?'],
    scoringCriteria: { situation: true, task: true, action: true, result: true, metrics: false },
  },
];

/**
 * Get all questions or filter by category / difficulty / tags
 */
function getQuestions({ category, difficulty, tags, limit } = {}) {
  let results = [...QUESTION_BANK];

  if (category)   results = results.filter(q => q.category   === category);
  if (difficulty) results = results.filter(q => q.difficulty === difficulty);
  if (tags?.length) {
    results = results.filter(q => tags.some(t => q.tags.includes(t)));
  }
  if (limit) results = results.slice(0, limit);

  return results;
}

/**
 * Build a balanced question set for a session
 * @param {object} opts
 * @param {string} opts.interviewType - 'behavioral' | 'technical' | 'mixed'
 * @param {number} opts.count         - total questions
 * @param {string[]} opts.focusTags   - preferred topic tags
 */
function buildQuestionSet({ interviewType = 'mixed', count = 6, focusTags = [] } = {}) {
  let pool;

  if (interviewType === 'behavioral') {
    pool = QUESTION_BANK.filter(q => q.category === 'behavioral');
  } else if (interviewType === 'technical') {
    pool = QUESTION_BANK.filter(q => q.category === 'technical');
  } else {
    // Mixed: ~40% behavioral, 30% technical, 30% situational
    const beh = QUESTION_BANK.filter(q => q.category === 'behavioral');
    const tec = QUESTION_BANK.filter(q => q.category === 'technical');
    const sit = QUESTION_BANK.filter(q => q.category === 'situational');

    const nBeh = Math.round(count * 0.4);
    const nTec = Math.round(count * 0.3);
    const nSit = count - nBeh - nTec;

    pool = [
      ...shuffleAndPick(beh, nBeh, focusTags),
      ...shuffleAndPick(tec, nTec, focusTags),
      ...shuffleAndPick(sit, nSit, focusTags),
    ];
    return pool;
  }

  return shuffleAndPick(pool, count, focusTags);
}

/**
 * Prioritize questions matching focusTags, then shuffle the rest
 */
function shuffleAndPick(questions, n, focusTags = []) {
  const tagged   = focusTags.length
    ? questions.filter(q => focusTags.some(t => q.tags.includes(t)))
    : [];
  const untagged = questions.filter(q => !tagged.includes(q));

  const prioritised = [
    ...shuffle(tagged),
    ...shuffle(untagged),
  ];

  return prioritised.slice(0, n);
}

function shuffle(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

/**
 * Get a question by ID
 */
function getQuestion(id) {
  return QUESTION_BANK.find(q => q.id === id) || null;
}

module.exports = { getQuestions, buildQuestionSet, getQuestion, QUESTION_BANK };
