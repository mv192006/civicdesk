import Department from '../models/Department.js';
import User from '../models/User.js';
import Complaint from '../models/Complaint.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

// GET /api/departments  (any logged-in user) - includes officer and complaint counts
export const getDepartments = asyncHandler(async (req, res) => {
  const departments = await Department.find().sort('name').lean();
  const [officers, complaints] = await Promise.all([
    User.aggregate([{ $match: { role: 'officer' } }, { $group: { _id: '$department', n: { $sum: 1 } } }]),
    Complaint.aggregate([{ $group: { _id: '$department', n: { $sum: 1 } } }]),
  ]);
  const o = Object.fromEntries(officers.map((x) => [String(x._id), x.n]));
  const c = Object.fromEntries(complaints.map((x) => [String(x._id), x.n]));
  res.json({
    success: true,
    departments: departments.map((d) => ({ ...d, officerCount: o[String(d._id)] || 0, complaintCount: c[String(d._id)] || 0 })),
  });
});

export const getDepartment = asyncHandler(async (req, res) => {
  const department = await Department.findById(req.params.id);
  if (!department) throw new ApiError(404, 'Department not found');
  res.json({ success: true, department });
});

export const createDepartment = asyncHandler(async (req, res) => {
  const { name, description, contactEmail, contactPhone } = req.body;
  const department = await Department.create({ name, description, contactEmail, contactPhone });
  res.status(201).json({ success: true, department });
});

export const updateDepartment = asyncHandler(async (req, res) => {
  const department = await Department.findById(req.params.id);
  if (!department) throw new ApiError(404, 'Department not found');
  ['name', 'description', 'contactEmail', 'contactPhone'].forEach((k) => {
    if (req.body[k] !== undefined) department[k] = req.body[k];
  });
  await department.save();
  res.json({ success: true, department });
});

export const deleteDepartment = asyncHandler(async (req, res) => {
  const department = await Department.findById(req.params.id);
  if (!department) throw new ApiError(404, 'Department not found');
  const [officers, complaints] = await Promise.all([
    User.countDocuments({ department: department._id }),
    Complaint.countDocuments({ department: department._id }),
  ]);
  if (officers || complaints)
    throw new ApiError(400, `Cannot delete: ${officers} officer(s) and ${complaints} complaint(s) use this department`);
  await department.deleteOne();
  res.json({ success: true, message: 'Department deleted' });
});
