const mongoose = require('mongoose');

const OrderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, 
    ref: 'user' },
  totalAmount: Number,
  status: { type: String, 
  enum: ['pending', 'completed', 'cancelled'] },
  createdAt: { type: Date, default: Date.now }
});
module.exports = mongoose.model('order', OrderSchema);