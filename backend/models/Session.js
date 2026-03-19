const mongoose = require('mongoose');

const signalSnapshotSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now },
  vocalConfidence: { type: Number, min: 0, max: 100 },
  eyeContact: { type: Number, min: 0, max: 100 },
  stressLevel: { type: Number, min: 0, max: 100 },
  authenticityIndex: { type: Number, min: 0, max: 100 },
  wpm: Number,
  fillerRate: Number,
  dominantEmotion: String,
  emotionBreakdown: {
    confident: Number,
    engaged: Number,
    neutral: Number,
    stressed: Number,
    happy: Number,
    confused: Number,
  },
}, { _id: false });

const questionResponseSchema = new mongoose.Schema({
  questionId: String,
  questionText: String,
  category: { type: String, enum: ['behavioral', 'technical', 'situational'] },
  transcript: String,
  nlpAnnotations: {
    entities: [{ text: String, type: String, start: Number, end: Number }],
    keywords: [String],
    sentimentScore: Number,
    starStructure: {
      situation: Boolean,
      task: Boolean,
      action: Boolean,
      result: Boolean,
      completionScore: Number,
    },
  },
  signalsAtResponse: signalSnapshotSchema,
  responseLatencyMs: Number,
  durationMs: Number,
  chips: [{ label: String, type: { type: String, enum: ['positive','neutral','flag'] } }],
  score: { type: Number, min: 0, max: 100 },
}, { timestamps: true });

const competencyScoresSchema = new mongoose.Schema({
  communication: { type: Number, min: 0, max: 100 },
  leadership: { type: Number, min: 0, max: 100 },
  analytical: { type: Number, min: 0, max: 100 },
  adaptability: { type: Number, min: 0, max: 100 },
  techDepth: { type: Number, min: 0, max: 100 },
  empathy: { type: Number, min: 0, max: 100 },
}, { _id: false });

const sessionSchema = new mongoose.Schema({
  sessionId: { type: String, unique: true, required: true },
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', required: true },
  interviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  status: {
    type: String,
    enum: ['scheduled', 'active', 'completed', 'cancelled'],
    default: 'scheduled',
  },

  round: { type: String, default: 'Round 1' },
  interviewType: {
    type: String,
    enum: ['behavioral', 'technical', 'mixed'],
    default: 'mixed',
  },

  startedAt: Date,
  endedAt: Date,
  durationSeconds: Number,

  // Live signal snapshots (time-series)
  signalHistory: [signalSnapshotSchema],

  // Per-question responses
  responses: [questionResponseSchema],

  // Final computed scores
  competencyScores: competencyScoresSchema,
  compositeScore: { type: Number, min: 0, max: 100 },

  // AI-generated insights
  insights: [{
    type: { type: String, enum: ['strength', 'flag', 'observation', 'pattern', 'comparative'] },
    text: String,
    confidence: Number,
    signalSource: [String], // e.g. ['vocal', 'facial', 'nlp']
  }],

  verdict: {
    type: String,
    enum: ['strong_hire', 'hire', 'hold', 'no_hire', 'strong_no_hire', null],
    default: null,
  },

  // Recording references
  videoRecordingUrl: String,
  audioRecordingUrl: String,
  transcriptUrl: String,

  notes: String,
  tags: [String],

  cohortPercentile: Number,
  cohortArchetype: String,

}, { timestamps: true });

sessionSchema.index({ sessionId: 1 });
sessionSchema.index({ candidate: 1, createdAt: -1 });
sessionSchema.index({ interviewer: 1, status: 1 });

sessionSchema.virtual('durationMinutes').get(function () {
  if (this.startedAt && this.endedAt) {
    return Math.round((this.endedAt - this.startedAt) / 60000);
  }
  return null;
});

sessionSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Session', sessionSchema);
