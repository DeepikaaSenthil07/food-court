import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema(
  {
    collegeId: { type: mongoose.Schema.Types.ObjectId, ref: 'College', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    customerName: String,
    customerRole: String,
    orderNumber: { type: Number, required: true },
    items: [
      {
        menuItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem' },
        name: String,
        price: Number,
        qty: Number,
        isVeg: Boolean,
        addOns: [{ name: String, price: Number }],
      },
    ],
    total: { type: Number, required: true },
    mode: { type: String, enum: ['dine-in', 'parcel'], default: 'dine-in' },
    status: { type: String, enum: ['pending', 'preparing', 'ready', 'collected', 'cancelled'], default: 'pending', index: true },
    paymentMethod: String,
    paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    estimatedMinutes: Number,
    estimatedReadyAt: Date,
    readyAt: Date,
    collectedAt: Date,
    cancelledAt: Date,
    feedbackGiven: { type: Boolean, default: false },
  },
  { timestamps: true }
);
orderSchema.index({ collegeId: 1, createdAt: -1 });

export default mongoose.model('Order', orderSchema);
