import Complaint from '../models/Complaint.js';
import Counter from '../models/Counter.js';
import Feedback from '../models/Feedback.js';
import User from '../models/User.js';
import Department from '../models/Department.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import escapeRegex from '../utils/escapeRegex.js';
import { saveImage } from '../utils/upload.js';
import { PENDING_STATUSES } from '../utils/constants.js';
import { dueDateFor, escalateOverdueComplaints } from '../utils/sla.js';

// ---------- helpers ----------
export const nextComplaintId = async () => {
  const counter = await Counter.findOneAndUpdate({ _id: 'complaint' }, { $inc: { seq: 1 } }, { new: true, upsert: true });
  return `CD-${new Date().getFullYear()}-${String(counter.seq).padStart(5, '0')}`;
};

const readCoordinates = (value) => (typeof value === 'string' ? JSON.parse(value) : value);

const withRefs = (q) =>
  q
    .populate('citizen', 'name email phone')
    .populate('department', 'name')
    .populate('officer', 'name email designation')
    .populate('history.updatedBy', 'name role');

// Which complaints can this user see?
const scopeFor = (user) => {
  if (user.role === 'citizen') return { citizen: user._id };
  if (user.role === 'officer') return { officer: user._id };
  return {};
};

// Loads a complaint and checks that the current user is allowed to access it
const loadAuthorized = async (req) => {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) throw new ApiError(404, 'Complaint not found');
  const { user } = req;
  const allowed =
    user.role === 'admin' ||
    (user.role === 'citizen' && String(complaint.citizen) === String(user._id)) ||
    (user.role === 'officer' && String(complaint.officer) === String(user._id));
  if (!allowed) throw new ApiError(403, 'You do not have access to this complaint');
  return complaint;
};

const addHistory = (complaint, status, remarks, userId) => {
  complaint.status = status;
  complaint.history.push({ status, remarks, updatedBy: userId, at: new Date() });
};

// ---------- public ----------
// GET /api/public/stats  (landing page numbers)
export const publicStats = asyncHandler(async (req, res) => {
  const [total, resolved, departments, citizens] = await Promise.all([
    Complaint.countDocuments(),
    Complaint.countDocuments({ status: 'Resolved' }),
    Department.countDocuments(),
    User.countDocuments({ role: 'citizen' }),
  ]);
  res.json({ success: true, stats: { total, resolved, departments, citizens } });
});

// ---------- CRUD ----------
// POST /api/complaints  (citizen)
export const createComplaint = asyncHandler(async (req, res) => {
  const { title, description, category, location, priority, coordinates } = req.body;
  const image = await saveImage(req.file);
  const complaint = await Complaint.create({
    complaintId: await nextComplaintId(),
    title,
    description,
    category,
    location,
    priority: priority || 'Medium',
    coordinates: coordinates ? readCoordinates(coordinates) : undefined,
    dueDate: dueDateFor(category, priority || 'Medium'),
    image,
    citizen: req.user._id,
    history: [{ status: 'Submitted', remarks: 'Complaint submitted', updatedBy: req.user._id }],
  });
  res.status(201).json({ success: true, complaint: await withRefs(Complaint.findById(complaint._id)) });
});

// GET /api/complaints?search=&status=&category=&priority=&department=&officer=&sort=&page=&limit=
export const getComplaints = asyncHandler(async (req, res) => {
  const { search, status, category, priority, department, officer, sort = 'newest' } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 10, 100);

  const filter = scopeFor(req.user);
  if (req.query.overdue === 'true') {
    filter.$and = [{ status: { $nin: ['Resolved', 'Rejected'] } }, { dueDate: { $lt: new Date() } }];
  }
  if (status === 'Pending') filter.status = { $in: PENDING_STATUSES };
  else if (status) filter.status = status;
  if (category) filter.category = category;
  if (priority) filter.priority = priority;
  if (req.user.role === 'admin') {
    if (department) filter.department = department;
    if (officer) filter.officer = officer;
  }
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: rx }, { complaintId: rx }, { location: rx }, { description: rx }];
  }

  const sortMap = { newest: '-createdAt', oldest: 'createdAt', title: 'title' };
  const [total, complaints] = await Promise.all([
    Complaint.countDocuments(filter),
    withRefs(Complaint.find(filter).sort(sortMap[sort] || '-createdAt').skip((page - 1) * limit).limit(limit)),
  ]);
  res.json({ success: true, complaints, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
});

export const getMapComplaints = asyncHandler(async (req, res) => {
  const filter = { 'coordinates.lat': { $exists: true }, 'coordinates.lng': { $exists: true } };
  if (req.query.category) filter.category = req.query.category;
  if (req.query.status) filter.status = req.query.status;
  const [complaints, totalComplaints, mappedCount] = await Promise.all([
    Complaint.find(filter).select('complaintId title category status coordinates').lean(),
    Complaint.countDocuments(),
    Complaint.countDocuments({ 'coordinates.lat': { $exists: true }, 'coordinates.lng': { $exists: true } }),
  ]);
  res.json({ success: true, complaints, totalComplaints, mappedCount, withoutCoordinates: totalComplaints - mappedCount });
});

export const escalateComplaints = asyncHandler(async (req, res) => {
  const count = await escalateOverdueComplaints();
  res.json({ success: true, escalated: count });
});

// GET /api/complaints/:id
export const getComplaint = asyncHandler(async (req, res) => {
  await loadAuthorized(req);
  const complaint = await withRefs(Complaint.findById(req.params.id));
  const feedback = await Feedback.findOne({ complaint: complaint._id }).populate('citizen', 'name');
  res.json({ success: true, complaint, feedback });
});

// PUT /api/complaints/:id  (citizen edits own "Submitted" complaint; admin edits any)
export const updateComplaint = asyncHandler(async (req, res) => {
  const complaint = await loadAuthorized(req);
  if (req.user.role === 'officer') throw new ApiError(403, 'Officers update progress, not complaint details');
  if (req.user.role === 'citizen' && complaint.status !== 'Submitted')
    throw new ApiError(400, 'You can only edit a complaint before it is reviewed');

  let slaChanged = false;
  ['title', 'description', 'category', 'location', 'priority'].forEach((k) => {
    if (['category', 'priority'].includes(k) && req.body[k] !== undefined && req.body[k] !== complaint[k]) slaChanged = true;
    if (req.body[k] !== undefined) complaint[k] = req.body[k];
  });
  if (req.body.coordinates !== undefined) complaint.set('coordinates', req.body.coordinates ? readCoordinates(req.body.coordinates) : undefined);
  if (slaChanged) complaint.dueDate = dueDateFor(complaint.category, complaint.priority, complaint.createdAt);
  if (req.file) complaint.image = await saveImage(req.file);
  await complaint.save();
  res.json({ success: true, complaint: await withRefs(Complaint.findById(complaint._id)) });
});

// DELETE /api/complaints/:id  (citizen deletes own "Submitted" complaint; admin deletes any)
export const deleteComplaint = asyncHandler(async (req, res) => {
  const complaint = await loadAuthorized(req);
  if (req.user.role === 'officer') throw new ApiError(403, 'Officers cannot delete complaints');
  if (req.user.role === 'citizen' && complaint.status !== 'Submitted')
    throw new ApiError(400, 'You can only delete a complaint before it is reviewed');
  await Feedback.deleteMany({ complaint: complaint._id });
  await complaint.deleteOne();
  res.json({ success: true, message: 'Complaint deleted' });
});

// ---------- workflow ----------
// PUT /api/complaints/:id/assign  (admin) body: { department, officer, priority }
export const assignComplaint = asyncHandler(async (req, res) => {
  const complaint = await Complaint.findById(req.params.id);
  if (!complaint) throw new ApiError(404, 'Complaint not found');
  if (['Resolved', 'Rejected'].includes(complaint.status)) throw new ApiError(400, `A ${complaint.status.toLowerCase()} complaint cannot be reassigned`);

  const { department, officer, priority } = req.body;
  let dept = department ? await Department.findById(department) : null;
  if (department && !dept) throw new ApiError(400, 'Selected department does not exist');
  let off = null;
  if (officer) {
    off = await User.findOne({ _id: officer, role: 'officer' });
    if (!off) throw new ApiError(400, 'Selected officer does not exist');
    if (!dept && off.department) dept = await Department.findById(off.department);
    if (dept && off.department && String(off.department) !== String(dept._id))
      throw new ApiError(400, 'That officer does not belong to the selected department');
  }
  if (!dept) throw new ApiError(400, 'Choose a department (or an officer who belongs to one)');

  complaint.department = dept._id;
  complaint.officer = off ? off._id : null;
  if (priority) complaint.priority = priority;
  const remarks = `Assigned to ${dept.name}${off ? ` – Officer ${off.name}` : ''}`;
  if (['Submitted', 'Under Review'].includes(complaint.status) && off) addHistory(complaint, 'Assigned', remarks, req.user._id);
  else if (complaint.status === 'Submitted') addHistory(complaint, 'Under Review', remarks, req.user._id);
  else complaint.history.push({ status: complaint.status, remarks, updatedBy: req.user._id, at: new Date() });
  await complaint.save();
  res.json({ success: true, complaint: await withRefs(Complaint.findById(complaint._id)) });
});

// PUT /api/complaints/:id/status  (admin: any status, officer: In Progress / Resolved on own complaints)
export const updateStatus = asyncHandler(async (req, res) => {
  const complaint = await loadAuthorized(req);
  const { status, remarks = '' } = req.body;
  if (req.user.role === 'citizen') throw new ApiError(403, 'Citizens cannot change complaint status');
  if (req.user.role === 'officer' && !['In Progress', 'Resolved'].includes(status))
    throw new ApiError(403, 'Officers can only mark complaints In Progress or Resolved');
  if (['Resolved', 'Rejected'].includes(status) && !remarks.trim())
    throw new ApiError(400, status === 'Resolved' ? 'Add resolution remarks before resolving' : 'Add a reason for rejecting');
  if (['Assigned', 'In Progress'].includes(status) && !complaint.officer)
    throw new ApiError(400, 'Assign an officer before moving the complaint to this status');

  addHistory(complaint, status, remarks.trim(), req.user._id);
  if (status === 'Resolved') {
    complaint.resolutionRemarks = remarks.trim();
    complaint.resolvedAt = new Date();
  }
  await complaint.save();
  res.json({ success: true, complaint: await withRefs(Complaint.findById(complaint._id)) });
});

// ---------- dashboard ----------
// GET /api/complaints/stats  (scoped by role)
export const getStats = asyncHandler(async (req, res) => {
  const scope = scopeFor(req.user);
  const from = new Date();
  from.setDate(1);
  from.setHours(0, 0, 0, 0);
  from.setMonth(from.getMonth() - 5);

  const [byStatus, byCategory, monthly, recent] = await Promise.all([
    Complaint.aggregate([{ $match: scope }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
    Complaint.aggregate([{ $match: scope }, { $group: { _id: '$category', n: { $sum: 1 } } }, { $sort: { n: -1 } }]),
    Complaint.aggregate([
      { $match: { ...scope, createdAt: { $gte: from } } },
      {
        $group: {
          _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } },
          total: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
        },
      },
    ]),
    withRefs(Complaint.find(scope).sort('-createdAt').limit(5)),
  ]);

  const s = Object.fromEntries(byStatus.map((x) => [x._id, x.n]));
  const total = byStatus.reduce((a, x) => a + x.n, 0);
  const pending = PENDING_STATUSES.reduce((a, k) => a + (s[k] || 0), 0);

  // Fill in months with zero complaints so the chart always shows 6 bars
  const lookup = Object.fromEntries(monthly.map((m) => [`${m._id.y}-${m._id.m}`, m]));
  const months = [];
  for (let i = 0; i < 6; i++) {
    const d = new Date(from.getFullYear(), from.getMonth() + i, 1);
    const hit = lookup[`${d.getFullYear()}-${d.getMonth() + 1}`];
    months.push({
      month: d.toLocaleString('en-US', { month: 'short' }) + ' ' + String(d.getFullYear()).slice(2),
      total: hit?.total || 0,
      resolved: hit?.resolved || 0,
    });
  }

  const stats = {
    total,
    pending,
    overdue: await Complaint.countDocuments({ ...scope, status: { $nin: ['Resolved', 'Rejected'] }, dueDate: { $lt: new Date() } }),
    inProgress: s['In Progress'] || 0,
    resolved: s['Resolved'] || 0,
    rejected: s['Rejected'] || 0,
    byStatus: s,
    byCategory: byCategory.map((c) => ({ name: c._id, value: c.n })),
    monthly: months,
  };

  if (req.user.role === 'admin') {
    const [citizens, officers, departments, rating] = await Promise.all([
      User.countDocuments({ role: 'citizen' }),
      User.countDocuments({ role: 'officer' }),
      Department.countDocuments(),
      Feedback.aggregate([{ $group: { _id: null, avg: { $avg: '$rating' }, n: { $sum: 1 } } }]),
    ]);
    Object.assign(stats, { citizens, officers, departments, avgRating: rating[0] ? Number(rating[0].avg.toFixed(1)) : 0, ratingCount: rating[0]?.n || 0 });
  }
  res.json({ success: true, stats, recent });
});
