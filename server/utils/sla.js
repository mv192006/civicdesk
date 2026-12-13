import Complaint from '../models/Complaint.js';

export const SLA_DAYS = {
  'Potholes & Roads': 7, 'Water Supply': 2, 'Garbage Collection': 2,
  Streetlights: 5, 'Drainage & Sanitation': 3, 'Public Property Damage': 10, Other: 7,
};

export const dueDateFor = (category, priority = 'Medium', createdAt = new Date()) =>
  new Date(new Date(createdAt).getTime() + (SLA_DAYS[category] || SLA_DAYS.Other) * (priority === 'High' ? 0.5 : 1) * 86400000);

// Backfill pre-SLA records once; the query is safe to run on every server start.
export async function backfillMissingDueDates() {
  const complaints = await Complaint.find({ $or: [{ dueDate: { $exists: false } }, { dueDate: null }] });
  for (const complaint of complaints) {
    complaint.dueDate = dueDateFor(complaint.category, complaint.priority, complaint.createdAt);
    await complaint.save();
  }
  return complaints.length;
}

export async function escalateOverdueComplaints() {
  const now = new Date();
  const items = await Complaint.find({
    status: { $nin: ['Resolved', 'Rejected'] },
    dueDate: { $lt: now },
    escalatedAt: null,
  }).select('_id status priority').lean();
  let escalated = 0;
  for (const complaint of items) {
    const priority = { Low: 'Medium', Medium: 'High', High: 'High' }[complaint.priority] || 'High';
    const result = await Complaint.updateOne(
      {
        _id: complaint._id,
        status: { $nin: ['Resolved', 'Rejected'] },
        dueDate: { $lt: now },
        escalatedAt: null,
      },
      {
        $set: { priority, escalatedAt: now },
        $push: { history: { status: complaint.status, remarks: 'Auto-escalated: SLA deadline missed', at: now } },
      }
    );
    escalated += result.modifiedCount;
  }
  return escalated;
}
