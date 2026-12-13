import Feedback from '../models/Feedback.js';
import Complaint from '../models/Complaint.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const populate = (q) => q.populate('complaint', 'complaintId title category').populate('citizen', 'name');

// GET /api/feedback  (admin: all feedback, citizen: own feedback)
export const getFeedback = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'citizen' ? { citizen: req.user._id } : {};
  const feedback = await populate(Feedback.find(filter).sort('-createdAt'));
  res.json({ success: true, feedback });
});

// POST /api/feedback  (citizen, only for own resolved complaints, once per complaint)
export const createFeedback = asyncHandler(async (req, res) => {
  const { complaint: complaintId, rating, comment } = req.body;
  const complaint = await Complaint.findById(complaintId);
  if (!complaint || String(complaint.citizen) !== String(req.user._id)) throw new ApiError(404, 'Complaint not found');
  if (complaint.status !== 'Resolved') throw new ApiError(400, 'Feedback can only be given after a complaint is resolved');
  if (await Feedback.findOne({ complaint: complaint._id })) throw new ApiError(409, 'You have already given feedback for this complaint');
  const feedback = await Feedback.create({ complaint: complaint._id, citizen: req.user._id, rating, comment });
  res.status(201).json({ success: true, feedback: await populate(Feedback.findById(feedback._id)) });
});

// PUT /api/feedback/:id  (owner)
export const updateFeedback = asyncHandler(async (req, res) => {
  const feedback = await Feedback.findById(req.params.id);
  if (!feedback) throw new ApiError(404, 'Feedback not found');
  if (String(feedback.citizen) !== String(req.user._id)) throw new ApiError(403, 'You can only edit your own feedback');
  if (req.body.rating !== undefined) feedback.rating = req.body.rating;
  if (req.body.comment !== undefined) feedback.comment = req.body.comment;
  await feedback.save();
  res.json({ success: true, feedback: await populate(Feedback.findById(feedback._id)) });
});

// DELETE /api/feedback/:id  (owner or admin)
export const deleteFeedback = asyncHandler(async (req, res) => {
  const feedback = await Feedback.findById(req.params.id);
  if (!feedback) throw new ApiError(404, 'Feedback not found');
  if (req.user.role !== 'admin' && String(feedback.citizen) !== String(req.user._id))
    throw new ApiError(403, 'You can only delete your own feedback');
  await feedback.deleteOne();
  res.json({ success: true, message: 'Feedback deleted' });
});
