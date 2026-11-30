const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  amount: { type: Number, required: true },
  commission: { type: Number, required: true },
  vendorAmount: { type: Number, required: true },
  status: { 
    type: String, 
    enum: ['pending', 'processed', 'paid'], 
    default: 'pending' 
  },
  payoutDate: Date,
  paymentMethod: String,
  transactionId: String
}, {
  timestamps: true
});

module.exports = mongoose.model('Transaction', transactionSchema);