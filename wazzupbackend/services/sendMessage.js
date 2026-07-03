const client = require('./whatsappService');

async function sendMessage(to, text) {
  try {
    await client.sendMessage(to, text);
    console.log(`📤 Sent: ${text}`);
  } catch (err) {
    console.error('Send Error:', err);
  }
}

module.exports = sendMessage;