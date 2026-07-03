const mongoose = require('mongoose');

const iCreateVideoLogSchema = new mongoose.Schema({
  phoneNumber: {
    type: String,
    required: true,
    index: true
  },
  doctorName: {
    type: String,
    required: true
  },
  videoType: {
    type: String,
    default: 'doctor_day',
    enum: ['doctor_day', 'kidney_day']
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'success', 'failed'],
    default: 'pending'
  },
  timeStarted: {
    type: Date,
    default: Date.now
  },
  timeEnd: {
    type: Date
  },
  processingDuration: {
    type: Number, // in seconds
  },
  fileSizeMB: {
    type: Number
  },
  outputPath: {
    type: String
  },
  errorMessage: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Add indexes for better query performance
iCreateVideoLogSchema.index({ createdAt: -1 });
iCreateVideoLogSchema.index({ status: 1 });
iCreateVideoLogSchema.index({ phoneNumber: 1, createdAt: -1 });

module.exports = mongoose.model('iCreateVideoLog', iCreateVideoLogSchema);

