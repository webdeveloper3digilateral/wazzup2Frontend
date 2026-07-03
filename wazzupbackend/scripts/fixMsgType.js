const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

// Import your model
const Whatsapp = require('../Models/whatsappDataModel');

async function fixMsgType() {
  try {
    console.log('🔧 Starting msgType fix migration...');
    
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to database');

    // Find all documents with Messages array
    const docs = await Whatsapp.find({ 'Messages.0': { $exists: true } });
    console.log(`📊 Found ${docs.length} documents with messages`);

    let fixedCount = 0;
    let totalMessagesFixed = 0;

    for (const doc of docs) {
      let needsUpdate = false;
      
      doc.Messages.forEach((msg, index) => {
        // Check if msgType is an array or missing
        if (Array.isArray(msg.msgType) || !msg.msgType || msg.msgType === '') {
          // Determine correct msgType based on message content
          let correctType = 'text';
          
          // Check if it's a media message
          if (msg.mediaUrl) {
            const url = msg.mediaUrl || '';
            if (url.match(/\.(jpg|jpeg|png|gif|webp)/i)) {
              correctType = 'image';
            } else if (url.match(/\.(mp4|mov|avi|mkv)/i)) {
              correctType = 'video';
            } else if (url.match(/\.(pdf|doc|docx|xls|xlsx)/i)) {
              correctType = 'document';
            }
          } else if (msg.interactiveMsg && Object.keys(msg.interactiveMsg).length > 0) {
            correctType = 'interactive';
          } else if (msg.msgType === 'template' || msg.template) {
            correctType = 'template';
          } else if (msg.body && msg.body.includes('Template')) {
            correctType = 'template';
          }
          
          // Update the message
          doc.Messages[index].msgType = correctType;
          needsUpdate = true;
          totalMessagesFixed++;
        }
      });

      if (needsUpdate) {
        await doc.save();
        fixedCount++;
        console.log(`✅ Fixed document: ${doc.From || doc._id} (${fixedCount}/${docs.length})`);
      }
    }

    console.log(`🎉 Migration complete!`);
    console.log(`📊 Fixed ${fixedCount} documents`);
    console.log(`📝 Fixed ${totalMessagesFixed} messages`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

fixMsgType();