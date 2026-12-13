import User from '../models/User.js';
import Department from '../models/Department.js';
import Complaint from '../models/Complaint.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import escapeRegex from '../utils/escapeRegex.js';

// Officers are Users with role = "officer", linked to a department.

// GET /api/officers?department=&search=
export const getOfficers = asyncHandler(async (req, res) => {
  const { department, search } = req.query;
  const filter = { role: 'officer' };
  if (department) filter.department = department;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { designation: rx }];
  }
  const officers = await User.find(filter).populate('department', 'name').sort('name');
  const counts = await Complaint.aggregate([
    { $match: { officer: { $ne: null }, status: { $in: ['Assigned', 'In Progress'] } } },
    { $group: { _id: '$officer', n: { $sum: 1 } } },
  ]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json({ success: true, officers: officers.map((o) => ({ ...o.toJSON(), activeCount: map[String(o._id)] || 0 })) });
});

export const getOfficer = asyncHandler(async (req, res) => {
  const officer = await User.findOne({ _id: req.params.id, role: 'officer' }).populate('department', 'name');
  if (!officer) throw new ApiError(404, 'Officer not found');
  res.json({ success: true, officer });
});

export const createOfficer = asyncHandler(async (req, res) => {
  const { name, email, password, phone, department, designation } = req.body;
  if (!(await Department.findById(department))) throw new ApiError(400, 'Selected department does not exist');
  if (await User.findOne({ email })) throw new ApiError(409, 'An account with this email already exists');
  const officer = await User.create({ name, email, password, phone, department, designation, role: 'officer' });
  res.status(201).json({ success: true, officer: await officer.populate('department', 'name') });
});

export const updateOfficer = asyncHandler(async (req, res) => {
  const officer = await User.findOne({ _id: req.params.id, role: 'officer' });
  if (!officer) throw new ApiError(404, 'Officer not found');
  const { name, phone, department, designation, isActive, password } = req.body;
  if (department) {
    if (!(await Department.findById(department))) throw new ApiError(400, 'Selected department does not exist');
    officer.department = department;
  }
  if (name !== undefined) officer.name = name;
  if (phone !== undefined) officer.phone = phone;
  if (designation !== undefined) officer.designation = designation;
  if (isActive !== undefined) officer.isActive = isActive;
  if (password) officer.password = password;
  await officer.save();
  res.json({ success: true, officer: await officer.populate('department', 'name') });
});

export const deleteOfficer = asyncHandler(async (req, res) => {
  const officer = await User.findOne({ _id: req.params.id, role: 'officer' });
  if (!officer) throw new ApiError(404, 'Officer not found');
  // Put active complaints back into the review queue
  await Complaint.updateMany(
    { officer: officer._id, status: { $in: ['Assigned', 'In Progress'] } },
    {
      $set: { officer: null, status: 'Under Review' },
      $push: { history: { status: 'Under Review', remarks: `Officer ${officer.name} was removed; complaint returned to review`, at: new Date() } },
    }
  );
  await officer.deleteOne();
  res.json({ success: true, message: 'Officer removed' });
});
