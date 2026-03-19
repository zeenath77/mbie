const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Candidate = require('../models/Candidate');

router.route('/')
  .get(protect, async (req, res, next) => {
    try {
      const { status, domain, search, page = 1, limit = 20 } = req.query;
      const query = {};

      if (status) query.status = status;
      if (domain) query.domain = { $in: [domain] };
      if (search) query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName:  { $regex: search, $options: 'i' } },
        { email:     { $regex: search, $options: 'i' } },
        { role:      { $regex: search, $options: 'i' } },
      ];

      const total = await Candidate.countDocuments(query);
      const candidates = await Candidate.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(parseInt(limit));

      res.json({ candidates, total, page: parseInt(page), pages: Math.ceil(total / limit) });
    } catch (err) { next(err); }
  })
  .post(protect, authorize('admin', 'interviewer'), async (req, res, next) => {
    try {
      const candidate = await Candidate.create(req.body);
      res.status(201).json({ candidate });
    } catch (err) { next(err); }
  });

router.route('/:id')
  .get(protect, async (req, res, next) => {
    try {
      const candidate = await Candidate.findById(req.params.id).populate('sessions');
      if (!candidate) return res.status(404).json({ error: 'Candidate not found.' });
      res.json({ candidate });
    } catch (err) { next(err); }
  })
  .put(protect, authorize('admin', 'interviewer'), async (req, res, next) => {
    try {
      const candidate = await Candidate.findByIdAndUpdate(req.params.id, req.body, {
        new: true, runValidators: true,
      });
      if (!candidate) return res.status(404).json({ error: 'Candidate not found.' });
      res.json({ candidate });
    } catch (err) { next(err); }
  })
  .delete(protect, authorize('admin'), async (req, res, next) => {
    try {
      await Candidate.findByIdAndDelete(req.params.id);
      res.json({ message: 'Candidate deleted.' });
    } catch (err) { next(err); }
  });

module.exports = router;
