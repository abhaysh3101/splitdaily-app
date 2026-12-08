import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', default: null },
    type: {
      type: String,
      enum: ['expense_added', 'settlement', 'group_added', 'system'],
      default: 'expense_added',
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    amount: { type: Number, default: 0 },
    isRead: { type: Boolean, default: false },
    link: { type: String, default: '/' },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
