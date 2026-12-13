import mongoose from 'mongoose';
import { CATEGORIES, STATUSES, PRIORITIES } from '../utils/constants.js';

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    remarks: { type: String, default: '' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const coordinatesSchema = new mongoose.Schema(
  {
    lat: { type: Number, min: -90, max: 90 },
    lng: { type: Number, min: -180, max: 180 },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    complaintId: { type: String, unique: true, index: true },
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 120 },
    description: { type: String, required: [true, 'Description is required'], trim: true, maxlength: 2000 },
    category: { type: String, enum: CATEGORIES, required: [true, 'Category is required'] },
    location: { type: String, required: [true, 'Location is required'], trim: true, maxlength: 200 },
    coordinates: { type: coordinatesSchema },
    image: { type: String, default: '' },
    citizen: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
    officer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    dueDate: { type: Date, index: true },
    escalatedAt: { type: Date },
    status: { type: String, enum: STATUSES, default: 'Submitted', index: true },
    history: [historySchema],
    resolutionRemarks: { type: String, default: '' },
    resolvedAt: { type: Date },
  },
  { timestamps: true }
);

complaintSchema.virtual('isOverdue').get(function () {
  return !['Resolved', 'Rejected'].includes(this.status) && this.dueDate && this.dueDate < new Date();
});
complaintSchema.virtual('daysLeft').get(function () {
  return this.dueDate ? Math.ceil((this.dueDate - Date.now()) / 86400000) : null;
});
complaintSchema.set('toJSON', { virtuals: true });
complaintSchema.set('toObject', { virtuals: true });

complaintSchema.pre('validate', function (next) {
  const { lat, lng } = this.coordinates || {};
  if ((lat == null) !== (lng == null)) this.invalidate('coordinates', 'Latitude and longitude must be provided together');
  next();
});

export default mongoose.model('Complaint', complaintSchema);
