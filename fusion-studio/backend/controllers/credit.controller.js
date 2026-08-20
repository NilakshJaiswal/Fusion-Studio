const CreditHistory = require('../models/CreditHistory');
const asyncHandler = require('../utils/asyncHandler');

const getCreditSummary = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [totals] = await CreditHistory.aggregate([
    { $match: { user: userId } },
    {
      $group: {
        _id: null,
        totalSpent: { $sum: { $cond: [{ $eq: ['$type', 'debit'] }, '$amount', 0] } },
        totalPurchased: {
          $sum: { $cond: [{ $and: [{ $eq: ['$type', 'credit'] }, { $eq: ['$reason', 'purchase'] }] }, '$amount', 0] },
        },
        totalEarned: { $sum: { $cond: [{ $eq: ['$type', 'credit'] }, '$amount', 0] } },
        generationsRun: {
          $sum: { $cond: [{ $and: [{ $eq: ['$type', 'debit'] }, { $eq: ['$reason', 'generation'] }] }, 1, 0] },
        },
      },
    },
  ]);

  res.json({
    success: true,
    summary: {
      balance: req.user.credits,
      totalSpent: totals?.totalSpent || 0,
      totalPurchased: totals?.totalPurchased || 0,
      totalEarned: totals?.totalEarned || 0,
      generationsRun: totals?.generationsRun || 0,
    },
  });
});

const getCreditHistory = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
  const skip = (page - 1) * limit;

  const [entries, total] = await Promise.all([
    CreditHistory.find({ user: req.user._id }).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('generation', 'prompt status'),
    CreditHistory.countDocuments({ user: req.user._id }),
  ]);

  res.json({ success: true, entries, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
});

const getCreditUsage = asyncHandler(async (req, res) => {
  const days = Math.min(90, Math.max(7, parseInt(req.query.days, 10) || 30));
  const since = new Date();
  since.setDate(since.getDate() - days);

  const rows = await CreditHistory.aggregate([
    { $match: { user: req.user._id, type: 'debit', createdAt: { $gte: since } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, spent: { $sum: '$amount' } } },
    { $sort: { _id: 1 } },
  ]);

  const byDate = new Map(rows.map((r) => [r._id, r.spent]));
  const series = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i + 1);
    const key = d.toISOString().slice(0, 10);
    series.push({ date: key, spent: byDate.get(key) || 0 });
  }

  res.json({ success: true, usage: series });
});

module.exports = { getCreditSummary, getCreditHistory, getCreditUsage };
