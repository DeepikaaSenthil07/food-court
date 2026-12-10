import mongoose from 'mongoose';

const collegeSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'College name is required'], trim: true },
    city: { type: String, trim: true, default: '' },
    logo: { type: String, default: '' },
    code: { type: String, required: true, unique: true },
    studentDomain: { type: String, required: true, unique: true, lowercase: true, trim: true },
    facultyDomain: { type: String, required: true, unique: true, lowercase: true, trim: true },
    baseMinutes: { type: Number, default: 5, min: 0, max: 60 },
    perItemMinutes: { type: Number, default: 1, min: 0, max: 15 },
    categories: { type: [String], default: ['Meals', 'Snacks', 'Beverages', 'Desserts'] },
    orderCounter: { type: Number, default: 100 },
  },
  { timestamps: true }
);

export default mongoose.model('College', collegeSchema);
