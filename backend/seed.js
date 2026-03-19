/**
 * seed.js
 * First-run database seeder — creates a default admin user and sample candidates.
 *
 * Usage:
 *   node seed.js
 *
 * Only run in development. Will skip if data already exists.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const User      = require('./models/User');
const Candidate = require('./models/Candidate');
const logger    = require('./config/logger');

const ADMIN = {
  name:     'Admin User',
  email:    'admin@mbie.dev',
  password: 'Admin@1234',
  role:     'admin',
};

const INTERVIEWERS = [
  { name: 'Sneha Reddy',    email: 'sneha@mbie.dev',    password: 'Test@1234', role: 'interviewer' },
  { name: 'Vikram Nair',    email: 'vikram@mbie.dev',   password: 'Test@1234', role: 'interviewer' },
];

const CANDIDATES = [
  { firstName: 'Arjun',   lastName: 'Krishnamurthy', email: 'arjun.k@candidate.dev',  role: 'Senior Product Manager',  yearsOfExp: 7, domain: ['ML', 'Product'], status: 'shortlisted' },
  { firstName: 'Priya',   lastName: 'Venkataraman',  email: 'priya.v@candidate.dev',  role: 'ML Engineer',             yearsOfExp: 5, domain: ['ML', 'Backend'], status: 'interviewing' },
  { firstName: 'Rahul',   lastName: 'Dasgupta',      email: 'rahul.d@candidate.dev',  role: 'Backend Engineer',        yearsOfExp: 4, domain: ['Backend'],        status: 'shortlisted' },
  { firstName: 'Sneha',   lastName: 'Iyer',          email: 'sneha.i@candidate.dev',  role: 'Data Scientist',          yearsOfExp: 3, domain: ['ML', 'Analytics'], status: 'applied' },
  { firstName: 'Kiran',   lastName: 'Mehta',         email: 'kiran.m@candidate.dev',  role: 'Frontend Engineer',       yearsOfExp: 4, domain: ['Frontend'],        status: 'applied' },
  { firstName: 'Divya',   lastName: 'Rajagopalan',   email: 'divya.r@candidate.dev',  role: 'Product Designer',        yearsOfExp: 6, domain: ['Design', 'Product'], status: 'shortlisted' },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/mbie');
    logger.info('Connected to MongoDB');

    // ── Users ─────────────────────────────────────────────────
    const existingAdmin = await User.findOne({ email: ADMIN.email });
    if (!existingAdmin) {
      await User.create(ADMIN);
      logger.info(`✅ Admin created: ${ADMIN.email} / ${ADMIN.password}`);
    } else {
      logger.info('ℹ️  Admin already exists, skipping.');
    }

    for (const interviewer of INTERVIEWERS) {
      const exists = await User.findOne({ email: interviewer.email });
      if (!exists) {
        await User.create(interviewer);
        logger.info(`✅ Interviewer created: ${interviewer.email} / ${interviewer.password}`);
      }
    }

    // ── Candidates ────────────────────────────────────────────
    const existingCandidates = await Candidate.countDocuments();
    if (existingCandidates === 0) {
      await Candidate.insertMany(CANDIDATES);
      logger.info(`✅ ${CANDIDATES.length} sample candidates created.`);
    } else {
      logger.info(`ℹ️  ${existingCandidates} candidates already exist, skipping.`);
    }

    logger.info('\n─────────────────────────────────────────');
    logger.info('🧠 MBIE Seed Complete');
    logger.info('─────────────────────────────────────────');
    logger.info(`Admin login:       ${ADMIN.email} / ${ADMIN.password}`);
    logger.info(`Interviewer login: sneha@mbie.dev / Test@1234`);
    logger.info('─────────────────────────────────────────\n');

  } catch (err) {
    logger.error(`Seed failed: ${err.message}`);
  } finally {
    await mongoose.disconnect();
  }
}

seed();
