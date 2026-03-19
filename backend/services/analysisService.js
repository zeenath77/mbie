/**
 * analysisService.js
 * Core AI pipeline — orchestrates facial, vocal, NLP, and multimodal analysis.
 *
 * In production, these methods call specialized microservices or external APIs.
 * Stubs are provided for local dev/testing.
 */

const logger = require('../config/logger');
const Session = require('../models/Session');

// ─── Helpers ──────────────────────────────────────────────────────────────────
const clamp = (v, min = 0, max = 100) => Math.max(min, Math.min(max, v));

/**
 * analyzeFrame
 * Accepts a base64 JPEG frame, returns facial landmarks + emotion + gaze.
 * Production: POST to a Python FastAPI microservice (e.g., DeepFace, MediaPipe).
 */
async function analyzeFrame({ sessionId, frameData, timestamp }) {
  try {
    if (process.env.FACE_MODEL_ENDPOINT) {
      const resp = await fetch(process.env.FACE_MODEL_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ frame: frameData }),
      });
      return await resp.json();
    }

    // ── Development stub ──
    return {
      sessionId,
      timestamp: timestamp || Date.now(),
      faceDetected: true,
      landmarks: generateMockLandmarks(),
      gazeVector: { x: (Math.random() - 0.5) * 0.2, y: (Math.random() - 0.5) * 0.1 },
      gazeScore: clamp(80 + (Math.random() - 0.5) * 20),
      headPose: { yaw: (Math.random() - 0.5) * 10, pitch: (Math.random() - 0.5) * 5, roll: 0 },
      emotions: {
        confident: clamp(55 + Math.random() * 15),
        engaged:   clamp(20 + Math.random() * 10),
        neutral:   clamp(10 + Math.random() * 8),
        stressed:  clamp(3  + Math.random() * 6),
        happy:     clamp(5  + Math.random() * 8),
      },
      dominantEmotion: 'confident',
      blinkRate: Math.round(12 + Math.random() * 6),
      microexpressionFlag: Math.random() < 0.05 ? 'asymmetric_smile' : null,
      authenticityScore: clamp(88 + (Math.random() - 0.5) * 10),
    };
  } catch (err) {
    logger.error(`analyzeFrame error: ${err.message}`);
    throw err;
  }
}

/**
 * analyzeAudioChunk
 * Accepts PCM audio data, returns STT transcript + vocal features.
 * Production: Whisper API + custom vocal feature extractor.
 */
async function analyzeAudioChunk({ sessionId, audioData, sampleRate = 16000 }) {
  try {
    // Production: call Whisper + Praat/openSMILE
    return {
      sessionId,
      partialTranscript: '',
      vocalFeatures: {
        wpm:             Math.round(130 + Math.random() * 30),
        pitchHz:         Math.round(110 + Math.random() * 40),
        energy:          clamp(60 + Math.random() * 20),
        confidence:      clamp(75 + (Math.random() - 0.5) * 15),
        fillerCount:     Math.floor(Math.random() * 2),
        pauseDurationMs: Math.round(800 + Math.random() * 600),
        tonality:        Math.random() > 0.5 ? 'warm' : 'assertive',
        decibelLevel:    -(12 + Math.random() * 6),
      },
    };
  } catch (err) {
    logger.error(`analyzeAudioChunk error: ${err.message}`);
    throw err;
  }
}

/**
 * analyzeTranscript
 * NLP analysis: entity extraction, STAR completeness, sentiment, keyword density.
 * Production: LLM call (Claude/GPT-4) + spaCy/Stanza for entity linking.
 */
async function analyzeTranscript({ sessionId, questionId, transcript, questionCategory }) {
  try {
    // Production: call Claude API for NLP analysis
    if (process.env.ANTHROPIC_API_KEY) {
      return await callClaudeForNLP(transcript, questionCategory);
    }

    // ── Development stub ──
    return {
      sessionId,
      questionId,
      entities: [
        { text: 'Q3 2022', type: 'DATE' },
        { text: '6 weeks', type: 'DURATION' },
        { text: 'logistics', type: 'ORG_FUNCTION' },
      ],
      keywords: ['deadline', 'cross-functional', 'dependency', 'SLA', 'launch'],
      sentimentScore: 0.72,
      sentimentLabel: 'positive',
      starStructure: {
        situation: true,
        task:      true,
        action:    true,
        result:    transcript.length > 200,
        completionScore: transcript.length > 200 ? 95 : 70,
      },
      narrativeCoherence: clamp(80 + (Math.random() - 0.5) * 15),
      specificity:        clamp(75 + (Math.random() - 0.5) * 20),
      chips: deriveChips(transcript, questionCategory),
    };
  } catch (err) {
    logger.error(`analyzeTranscript error: ${err.message}`);
    throw err;
  }
}

/**
 * computeFinalScores
 * Aggregates all session signals into competency scores, insights, verdict.
 */
async function computeFinalScores(sessionId) {
  try {
    const session = await Session.findById(sessionId).populate('candidate');
    if (!session) throw Object.assign(new Error('Session not found'), { statusCode: 404 });

    const signals = session.signalHistory;
    const responses = session.responses;

    // Average signal values
    const avg = (arr, key) => {
      const vals = arr.map(s => s[key]).filter(Boolean);
      return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
    };

    const avgVocal  = avg(signals, 'vocalConfidence');
    const avgGaze   = avg(signals, 'eyeContact');
    const avgAuth   = avg(signals, 'authenticityIndex');
    const avgStress = avg(signals, 'stressLevel');
    const avgNLP    = responses.reduce((s, r) => s + (r.score || 0), 0) / (responses.length || 1);

    const competencyScores = {
      communication: clamp(avgVocal * 0.6 + avgNLP * 0.4),
      leadership:    clamp(avgNLP   * 0.7 + avgGaze * 0.3),
      analytical:    clamp(avgNLP   * 0.8 + avgVocal * 0.2),
      adaptability:  clamp((100 - avgStress) * 0.5 + avgAuth * 0.5),
      techDepth:     clamp(avgNLP   * 0.9 + Math.random() * 10),
      empathy:       clamp(avgGaze  * 0.5 + avgAuth * 0.5),
    };

    const compositeScore = Math.round(
      Object.values(competencyScores).reduce((a, b) => a + b, 0) / 6
    );

    const verdict = compositeScore >= 80 ? 'strong_hire'
                  : compositeScore >= 65 ? 'hire'
                  : compositeScore >= 50 ? 'hold'
                  : compositeScore >= 35 ? 'no_hire'
                  : 'strong_no_hire';

    session.competencyScores = competencyScores;
    session.compositeScore   = compositeScore;
    session.verdict          = verdict;
    await session.save();

    return { competencyScores, compositeScore, verdict };
  } catch (err) {
    logger.error(`computeFinalScores error: ${err.message}`);
    throw err;
  }
}

async function processRecording({ sessionId, filePath, fileType }) {
  logger.info(`Processing recording for session ${sessionId}: ${filePath}`);
  // Production: queue a background job (Bull/BullMQ) to run full analysis
  return { status: 'queued', sessionId, filePath };
}

// ─── Internal Helpers ─────────────────────────────────────────────────────────
function generateMockLandmarks() {
  const points = [];
  for (let i = 0; i < 68; i++) {
    points.push({
      x: 0.3 + Math.random() * 0.4,
      y: 0.2 + Math.random() * 0.6,
    });
  }
  return points;
}

function deriveChips(transcript, category) {
  const chips = [];
  if (/\d+%|\d+ (month|week|day|year|point|percent)/i.test(transcript)) {
    chips.push({ label: 'SPECIFIC METRICS', type: 'positive' });
  }
  if (/I (led|managed|drove|owned|built)/i.test(transcript)) {
    chips.push({ label: 'LEADERSHIP SIGNAL', type: 'positive' });
  }
  if (/(STAR|situation|task|action|result)/i.test(transcript)) {
    chips.push({ label: 'STAR STRUCTURE', type: 'positive' });
  }
  if (transcript.length < 100) {
    chips.push({ label: 'BRIEF RESPONSE', type: 'flag' });
  }
  return chips;
}

async function callClaudeForNLP(transcript, category) {
  const { Anthropic } = await import('@anthropic-ai/sdk');
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const message = await client.messages.create({
    model: 'claude-opus-4-6',
    max_tokens: 512,
    messages: [{
      role: 'user',
      content: `Analyze this interview response for a ${category} question. Return JSON with: entities[], keywords[], sentimentScore (0-1), starStructure {situation,task,action,result,completionScore}, narrativeCoherence (0-100), specificity (0-100). Transcript: "${transcript}"`,
    }],
  });

  return JSON.parse(message.content[0].text);
}

module.exports = {
  analyzeFrame,
  analyzeAudioChunk,
  analyzeTranscript,
  computeFinalScores,
  processRecording,
};
