import mongoose from 'mongoose';

const menuItemSchema = new mongoose.Schema(
  {
    collegeId: { type: mongoose.Schema.Types.ObjectId, ref: 'College', required: true, index: true },
    name: { type: String, required: [true, 'Item name is required'], trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    image: { type: String, default: '' },
    category: { type: String, default: 'General' },
    isVeg: { type: Boolean, default: true },
    addOns: [{ name: String, price: { type: Number, default: 0 } }],
    stock: { type: Number, default: 0, min: 0 },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('MenuItem', menuItemSchema);
