import mongoose from 'mongoose';

// Auto-increment counter used to build complaint IDs like CD-2026-00012
const counterSchema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } });
export default mongoose.model('Counter', counterSchema);
