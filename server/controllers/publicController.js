import Complaint from '../models/Complaint.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const trackPublicComplaint = asyncHandler(async (req, res) => {
  const complaintId = String(req.params.complaintId || '').trim().toUpperCase();
  if (!/^CD-\d{4}-\d{5}$/.test(complaintId)) throw new ApiError(400, 'Enter a valid complaint ID');
  const complaint = await Complaint.findOne({ complaintId }).populate('department', 'name').select('complaintId category status createdAt department history');
  if (!complaint) throw new ApiError(404, 'No complaint was found for that ID');
  res.json({ success: true, complaint: {
    complaintId: complaint.complaintId, category: complaint.category, status: complaint.status,
    createdAt: complaint.createdAt, departmentName: complaint.department?.name || null,
    history: complaint.history.map(({ status, at }) => ({ status, at })),
  } });
});

export const transparency = asyncHandler(async (req, res) => {
  const [summary, departments, categories, monthly] = await Promise.all([
    Complaint.aggregate([{ $group: { _id: null, total: { $sum: 1 }, resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } }, avgMs: { $avg: { $cond: [{ $eq: ['$status', 'Resolved'] }, { $subtract: ['$resolvedAt', '$createdAt'] }, null] } } } }]),
    Complaint.aggregate([
      { $match: { department: { $ne: null } } },
      { $group: { _id: '$department', total: { $sum: 1 }, resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } }, avgMs: { $avg: { $cond: [{ $eq: ['$status', 'Resolved'] }, { $subtract: ['$resolvedAt', '$createdAt'] }, null] } } } },
      { $lookup: { from: 'departments', localField: '_id', foreignField: '_id', as: 'department' } }, { $unwind: '$department' },
      { $project: { _id: 0, name: '$department.name', total: 1, resolutionRate: { $multiply: [{ $divide: ['$resolved', '$total'] }, 100] }, averageResolutionDays: { $divide: ['$avgMs', 86400000] } } }, { $sort: { resolutionRate: -1, total: -1 } },
    ]),
    Complaint.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    Complaint.aggregate([{ $match: { createdAt: { $gte: new Date(new Date().getFullYear(), new Date().getMonth() - 5, 1) } } }, { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, count: { $sum: 1 } } }]),
  ]);
  const s = summary[0] || { total: 0, resolved: 0, avgMs: null };
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(new Date().getFullYear(), new Date().getMonth() - 5 + i, 1);
    const hit = monthly.find((m) => m._id.year === d.getFullYear() && m._id.month === d.getMonth() + 1);
    return { month: d.toLocaleString('en-US', { month: 'short', year: '2-digit' }), count: hit?.count || 0 };
  });
  res.json({ success: true, transparency: {
    totalComplaints: s.total, resolutionRate: s.total ? Number((s.resolved * 100 / s.total).toFixed(1)) : 0,
    averageResolutionDays: s.avgMs == null ? 0 : Number((s.avgMs / 86400000).toFixed(1)),
    departments, categories: categories.map((x) => ({ category: x._id, count: x.count })), monthly: months,
  } });
});
