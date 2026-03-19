/**
 * questionBank.js
 * Curated interview question library organised by category and competency.
 * Used by SessionPage to load a question set for a session.
 */

export const QUESTION_BANK = {
  behavioral: [
    {
      id: 'b1',
      text: 'Tell me about a time you led a cross-functional team through a product launch with significant constraints.',
      competency: 'leadership',
      difficulty: 'medium',
      tags: ['leadership', 'cross-functional', 'execution'],
    },
    {
      id: 'b2',
      text: 'Describe a situation where you had to advocate for a user-centric decision against strong internal pressure to prioritize revenue.',
      competency: 'empathy',
      difficulty: 'hard',
      tags: ['conflict', 'user-advocacy', 'stakeholders'],
    },
    {
      id: 'b3',
      text: 'Tell me about your approach to managing stakeholder conflict in roadmap prioritization.',
      competency: 'communication',
      difficulty: 'medium',
      tags: ['stakeholders', 'prioritization', 'conflict-resolution'],
    },
    {
      id: 'b4',
      text: 'Describe a time when you had to make a significant decision with incomplete data. What was your process?',
      competency: 'analytical',
      difficulty: 'hard',
      tags: ['decision-making', 'ambiguity', 'data'],
    },
    {
      id: 'b5',
      text: 'Tell me about a significant product failure you\'ve experienced. What happened and what did you learn?',
      competency: 'adaptability',
      difficulty: 'hard',
      tags: ['failure', 'learning', 'growth'],
    },
    {
      id: 'b6',
      text: 'Give me an example of how you\'ve used data to change the direction of a product or feature.',
      competency: 'analytical',
      difficulty: 'medium',
      tags: ['data-driven', 'product-direction', 'metrics'],
    },
  ],

  technical: [
    {
      id: 't1',
      text: 'How would you define success metrics for an AI-powered recommendation engine? How do you balance precision vs recall for business outcomes?',
      competency: 'analytical',
      difficulty: 'hard',
      tags: ['ML', 'metrics', 'AI', 'tradeoffs'],
    },
    {
      id: 't2',
      text: 'Walk me through how you\'d design a feedback system for an LLM-powered enterprise product.',
      competency: 'techDepth',
      difficulty: 'hard',
      tags: ['LLM', 'system-design', 'feedback-loops'],
    },
    {
      id: 't3',
      text: 'How do you think about A/B testing when the product changes are highly visible and user trust is at stake?',
      competency: 'analytical',
      difficulty: 'medium',
      tags: ['experimentation', 'A/B testing', 'trust'],
    },
    {
      id: 't4',
      text: 'Explain how you would approach building a real-time analytics dashboard for a high-traffic consumer app.',
      competency: 'techDepth',
      difficulty: 'hard',
      tags: ['system-design', 'analytics', 'real-time'],
    },
    {
      id: 't5',
      text: 'What are the key challenges in taking an ML model from prototype to production? How have you navigated them?',
      competency: 'techDepth',
      difficulty: 'hard',
      tags: ['MLOps', 'production', 'deployment'],
    },
  ],

  situational: [
    {
      id: 's1',
      text: 'Your top engineer just quit two weeks before a critical launch. What do you do?',
      competency: 'adaptability',
      difficulty: 'hard',
      tags: ['crisis', 'team', 'pressure'],
    },
    {
      id: 's2',
      text: 'You discover mid-sprint that a feature you\'ve been building for 6 weeks won\'t solve the user problem you intended. What\'s your next move?',
      competency: 'adaptability',
      difficulty: 'hard',
      tags: ['pivot', 'sunk-cost', 'user-research'],
    },
    {
      id: 's3',
      text: 'A sales executive promises a major enterprise client a custom feature that your team hasn\'t scoped. How do you handle this?',
      competency: 'communication',
      difficulty: 'medium',
      tags: ['stakeholders', 'scope', 'negotiation'],
    },
    {
      id: 's4',
      text: 'Two engineering leads have a strong disagreement on technical architecture for a core service. As the PM, how do you resolve it?',
      competency: 'leadership',
      difficulty: 'hard',
      tags: ['conflict', 'technical', 'facilitation'],
    },
  ],
};

/**
 * buildSessionQuestionSet
 * Given a session type, returns a balanced set of questions.
 * @param {'behavioral'|'technical'|'mixed'} type
 * @param {number} count  Total questions (default 6)
 */
export function buildSessionQuestionSet(type = 'mixed', count = 6) {
  let pool = [];

  if (type === 'behavioral') {
    pool = [...QUESTION_BANK.behavioral, ...QUESTION_BANK.situational];
  } else if (type === 'technical') {
    pool = [...QUESTION_BANK.technical, ...QUESTION_BANK.behavioral.slice(0, 2)];
  } else {
    // mixed: 2 behavioral + 2 technical + 2 situational
    pool = [
      ...QUESTION_BANK.behavioral.slice(0, 2),
      ...QUESTION_BANK.technical.slice(0, 2),
      ...QUESTION_BANK.situational.slice(0, 2),
    ];
  }

  // Shuffle and trim to requested count
  return pool
    .sort(() => Math.random() - 0.5)
    .slice(0, count);
}

export default QUESTION_BANK;
