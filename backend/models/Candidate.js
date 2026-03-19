const mongoose = require('mongoose');

const candidateSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName:  { type: String, required: true, trim: true },
  email:     { type: String, required: true, unique: true, lowercase: true },
  phone:     String,

  role:       { type: String, required: true },
  department: String,
  yearsOfExp: { type: Number, min: 0, max: 50 },
  domain:     [String], // ['ML', 'Product', 'Backend']

  status: {
    type: String,
    enum: ['applied', 'shortlisted', 'interviewing', 'offered', 'rejected', 'hired'],
    default: 'applied',
  },

  resumeUrl:    String,
  linkedinUrl:  String,
  portfolioUrl: String,

  tags:   [String],
  notes:  String,

  sessions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Session' }],

  // Aggregated scores across all sessions
  aggregateProfile: {
    avgCompositeScore:  Number,
    lastVerdictSummary: String,
    totalSessions:      { type: Number, default: 0 },
    strengthTags:       [String],
    flagTags:           [String],
  },

}, { timestamps: true });

candidateSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

candidateSchema.virtual('initials').get(function () {
  return `${this.firstName[0]}${this.lastName[0]}`.toUpperCase();
});

candidateSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Candidate', candidateSchema);
