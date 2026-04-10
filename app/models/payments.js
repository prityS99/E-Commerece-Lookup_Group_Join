const mongoose = require('mongoose');

const PaymentSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  paymentMethod: String,
  amount: Number,
  status: String,
  paidAt: Date
});
module.exports = mongoose.model('payment', PaymentSchema);