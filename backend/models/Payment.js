import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    collegeId: { type: mongoose.Schema.Types.ObjectId, ref: 'College', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    amount: { type: Number, required: true },
    method: { type: String, enum: ['upi', 'card', 'wallet', 'qr'], required: true },
    status: { type: String, enum: ['success', 'failed', 'refunded'], required: true },
    flagged: { type: Boolean, default: false },
    reason: String,
    txnRef: String,
  },
  { timestamps: true }
);

export default mongoose.model('Payment', paymentSchema);
