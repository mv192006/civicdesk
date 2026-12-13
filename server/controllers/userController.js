import User from '../models/User.js';
import Complaint from '../models/Complaint.js';
import Feedback from '../models/Feedback.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import escapeRegex from '../utils/escapeRegex.js';

// POST /api/users  (admin) - create a citizen or another admin account
export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, phone, address, role = 'citizen' } = req.body;
  if (!['citizen', 'admin'].includes(role)) throw new ApiError(400, 'Use the Officers page to create officers');
  if (await User.findOne({ email })) throw new ApiError(409, 'An account with this email already exists');
  const user = await User.create({ name, email, password, phone, address, role });
  res.status(201).json({ success: true, user });
});

// GET /api/users?role=citizen&search=  (admin)
export const getUsers = asyncHandler(async (req, res) => {
  const { role = 'citizen', search } = req.query;
  const filter = { role };
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  const users = await User.find(filter).sort('-createdAt');
  // attach complaint counts for the admin table
  const counts = await Complaint.aggregate([{ $group: { _id: '$citizen', count: { $sum: 1 } } }]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  res.json({ success: true, users: users.map((u) => ({ ...u.toJSON(), complaintCount: map[String(u._id)] || 0 })) });
});

// GET /api/users/:id  (admin or the user themself)
export const getUser = asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin' && String(req.user._id) !== req.params.id) throw new ApiError(403, 'Not allowed');
  const user = await User.findById(req.params.id).populate('department', 'name');
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ success: true, user });
});

// PUT /api/users/profile  (any logged-in user updates their own details)
export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, address } = req.body;
  const user = await User.findById(req.user._id);
  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (address !== undefined) user.address = address;
  await user.save();
  res.json({ success: true, user: await user.populate('department', 'name') });
});

// PUT /api/users/:id  (admin)
export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  const { name, phone, address, isActive } = req.body;
  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (address !== undefined) user.address = address;
  if (isActive !== undefined) {
    if (String(user._id) === String(req.user._id) && !isActive) throw new ApiError(400, 'You cannot deactivate yourself');
    user.isActive = isActive;
  }
  await user.save();
  res.json({ success: true, user });
});

// DELETE /api/users/:id  (admin) - removes a citizen together with their complaints and feedback
export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  if (String(user._id) === String(req.user._id)) throw new ApiError(400, 'You cannot delete your own account');
  if (user.role === 'admin') throw new ApiError(400, 'Admin accounts cannot be deleted here');
  if (user.role === 'citizen') {
    const ids = (await Complaint.find({ citizen: user._id }).select('_id')).map((c) => c._id);
    await Feedback.deleteMany({ complaint: { $in: ids } });
    await Complaint.deleteMany({ citizen: user._id });
  }
  await user.deleteOne();
  res.json({ success: true, message: 'User deleted' });
});
