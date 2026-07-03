const { Client } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const client = new Client();

client.on('qr', (qr) => {
    console.log('Scan this QR:');
    qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
    console.log('✅ WhatsApp Ready');
});

client.on('message_create', async (msg) => {

    console.log('📩', msg.from, msg.body);
    console.log('fromMe:', msg.fromMe);

    if (msg.body?.toLowerCase() === '#hello') {

        await client.sendMessage(
            msg.from,
            'Welcome from Wazzup Flow Builder 🚀'
        );

        console.log('✅ Reply Sent');
    }
});

client.initialize();