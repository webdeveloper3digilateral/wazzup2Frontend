// models/DiwaliGreeting.js
const mongoose = require('mongoose');

const DiwaliGreetingSchema = new mongoose.Schema({
  // User who created the greeting
  senderPhoneNumber: {
    type: String,
    required: true,
    index: true
  },
  senderName: {
    type: String,
    required: true
  },
  
  // Recipient details
  receiverFirstName: {
    type: String,
    required: true
  },
  receiverLastName: {
    type: String,
    default: null
  },
  receiverFullName: {
    type: String,
    required: true
  },
  
  // Video/Media details
  videoPath: {
    type: String
  },
  videoMediaId: {
    type: String
  },
  videoUrl: {
    type: String
  },
  
  // Status tracking
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
  },
  
  // Timestamps
  requestedAt: {
    type: Date,
    default: Date.now
  },
  processedAt: {
    type: Date
  },
  sentAt: {
    type: Date
  },
  
  // WhatsApp message details
  messageId: {
    type: String
  },
  templateName: {
    type: String,
    default: 'diwali_greeting_video'
  },
  
  // Error tracking
  error: {
    type: String
  },
  
  // Additional metadata
  flowSessionId: {
    type: String
  },
  ipAddress: {
    type: String
  }
  
}, { timestamps: true });

// Indexes for queries
DiwaliGreetingSchema.index({ senderPhoneNumber: 1, createdAt: -1 });
DiwaliGreetingSchema.index({ status: 1 });
DiwaliGreetingSchema.index({ createdAt: -1 });

const DiwaliGreeting = mongoose.model('DiwaliGreeting', DiwaliGreetingSchema);

module.exports = DiwaliGreeting;

