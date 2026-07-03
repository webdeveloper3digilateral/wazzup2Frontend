const axios = require("axios");
const crypto = require("crypto");
const { decryptRequest, encryptResponse, sendWhatsAppMessage } = require("./ReuseableFuctions");
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const sharp = require("sharp"); // You'll need to install: npm install sharp
const iCreateVideoLog = require('../Models/iCreateVideoLog');
const PRIVATE_KEY = process.env.PRIVATE_KEY;
const Whatsapp = require("../Models/whatsappDataModel");
const profileNameCache = {};
// ============================================
// SEND VIDEO TYPE SELECTION BUTTONS
// ============================================

const sendVideoTypeSelection = async (recipientPhoneNumber, profileName = "there") => {
  console.log("🎬 Sending video type selection to:", recipientPhoneNumber);
  console.log("👤 Profile name:", profileName);

  try {
    const messagePayload = {
      messaging_product: "whatsapp",
      to: recipientPhoneNumber,
      type: "interactive",
      interactive: {
        type: "button",
        body: {
          text: `Hey *${profileName}*,\n\nLet's create a dummy Personalized Doctor's Day Video`
        },
        footer: {
          text: "_Team *digiLATERAL*_\nDigital Solutions for Pharma Marketeers"
        },
        action: {
          buttons: [
            {
              type: "reply",
              reply: {
                id: "doctor_video",
                title: "Start"
              }
            }
          ]
        }
      }
    };

    const response = await axios.post(
      `https://graph.facebook.com/v22.0/${process.env.PHONE_ID}/messages`,
      messagePayload,
      {
        headers: {
          Authorization: `Bearer ${process.env.SYSTEMTOKEN}`,
          "Content-Type": "application/json"
        }
      }
    );

    console.log("✅ Video type selection sent");
    return response.data;
  } catch (error) {
    console.error("❌ Failed to send selection:", error.response?.data || error.message);
    throw error;
  }
};





// ============================================
// SEND KIDNEY FLOW
// ============================================
const sendKidneyFlow = async (recipientPhoneNumber) => {
  const FLOW_ID = "807174405259388"; // Replace after uploading JSON
  const flowToken = `KidneyVideo_${recipientPhoneNumber}`;

  const messagePayload = {
    messaging_product: "whatsapp",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",
      body: {
        text: "🫘 Create your World Kidney Day video!"
      },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: FLOW_ID,
          flow_cta: "Create Video",
          flow_token: flowToken,
          flow_action: "data_exchange"
        }
      }
    }
  };

  try {
    await axios.post(
      `https://graph.facebook.com/v22.0/${process.env.PHONE_ID}/messages`,
      messagePayload,
      {
        headers: {
          Authorization: `Bearer ${process.env.SYSTEMTOKEN}`,
          "Content-Type": "application/json"
        }
      }
    );
    console.log("✅ Kidney flow sent");
  } catch (error) {
    console.error("❌ Failed to send kidney flow:", error.response?.data || error.message);
  }
};

// ============================================
// SEND DOCTOR FLOW
// ============================================
const sendDoctorFlow = async (recipientPhoneNumber, profileName = "there") => {
  const FLOW_ID = "1338719920960621"; // Replace after uploading JSON
  const flowToken = `DoctorVideo_${recipientPhoneNumber}`;
 
  profileNameCache[recipientPhoneNumber] = profileName;
  console.log(`📝 Stored profile name for ${recipientPhoneNumber}: ${profileName}`);

  const messagePayload = {
    messaging_product: "whatsapp",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",
      body: {
        text: "Enter Your Details"
      },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: FLOW_ID,
          flow_cta: "Fill Details",
          flow_token: flowToken,
          flow_action: "data_exchange"
        }
      }
    }
  };

  try {
    await axios.post(
      `https://graph.facebook.com/v22.0/${process.env.PHONE_ID}/messages`,
      messagePayload,
      {
        headers: {
          Authorization: `Bearer ${process.env.SYSTEMTOKEN}`,
          "Content-Type": "application/json"
        }
      }
    );
    console.log("✅ Doctor flow sent");
  } catch (error) {
    console.error("❌ Failed to send doctor flow:", error.response?.data || error.message);
  }
};

// ============================================
// DECRYPT WHATSAPP MEDIA
// ============================================
const decryptWhatsAppMedia = (encryptedBuffer, encryptionMetadata) => {
  try {
    const { encryption_key, iv } = encryptionMetadata;
    const key = Buffer.from(encryption_key, 'base64');
    const ivBuffer = Buffer.from(iv, 'base64');
    
    const hmacSize = 10;
    const ciphertext = encryptedBuffer.slice(0, -hmacSize);
    
    const decipher = crypto.createDecipheriv('aes-256-cbc', key, ivBuffer);
    decipher.setAutoPadding(true);
    
    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final()
    ]);
    
    console.log("✅ Image decrypted, size:", decrypted.length);
    return decrypted;
  } catch (error) {
    console.error("❌ Decryption error:", error.message);
    throw error;
  }
};

// ============================================
// RESIZE IMAGE FOR SCRIPT
// ============================================
const resizeImageForScript = async (imageBuffer, targetWidth, targetHeight) => {
  try {
    const resized = await sharp(imageBuffer)
      .resize(targetWidth, targetHeight, {
        fit: 'cover',
        position: 'center'
      })
      .jpeg({ quality: 90 })
      .toBuffer();
    
    console.log("✅ Image resized to", targetWidth, "x", targetHeight);
    return resized;
  } catch (error) {
    console.error("❌ Resize error:", error.message);
    throw error;
  }
};

// ============================================
// CREATE KIDNEY VIDEO FLOW HANDLER
// ============================================
const createKidneyVideoFlow = async (req, res) => {
  try {
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(req.body, PRIVATE_KEY);
    const { version, action, flow_token, data } = decryptedBody;

    console.log("🫘 Kidney Video Flow - Action:", action);

    if (action === "ping") {
      return res.send(encryptResponse({ version, data: { status: "active" } }, aesKeyBuffer, initialVectorBuffer));
    }

    if (action === "INIT") {
      return res.send(encryptResponse({ version, screen: "KIDNEY_FORM", data: {} }, aesKeyBuffer, initialVectorBuffer));
    }

    if (flow_token && flow_token.startsWith("KidneyVideo_") && action === "data_exchange") {
      const phoneNumber = flow_token.split("_")[1];
      const formData = data;

      console.log("📝 Kidney form submitted by:", phoneNumber);

      try {
        // Download and decrypt image
        const imageData = formData.userImage[0];
        const imageResponse = await axios.get(imageData.cdn_url, {
          responseType: 'arraybuffer',
          headers: { 'Authorization': `Bearer ${process.env.SYSTEMTOKEN}` }
        });

        let imageBuffer = Buffer.from(imageResponse.data);
        if (imageData.encryption_metadata) {
          imageBuffer = decryptWhatsAppMedia(imageBuffer, imageData.encryption_metadata);
        }

        // Resize for kidney script (adjust dimensions as needed for your script)
        imageBuffer = await resizeImageForScript(imageBuffer, 800, 800);

        // Save image
        const timestamp = Date.now();
        const inputImagePath = path.resolve(__dirname, '../s3_uploads', `kidney_input_${timestamp}.jpg`);
        const outputVideoPath = path.resolve(__dirname, '../s3_uploads', `kidney_output_${timestamp}.mp4`);

        const uploadsDir = path.join(__dirname, '../s3_uploads');
        if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

        fs.writeFileSync(inputImagePath, imageBuffer);
        console.log("💾 Saved image:", inputImagePath);

        // Return processing screen
        res.send(encryptResponse({ version, screen: "PROCESSING_SCREEN", data: {} }, aesKeyBuffer, initialVectorBuffer));

        // Process video in background
        setTimeout(() => {
          processKidneyVideo(phoneNumber, formData, inputImagePath, outputVideoPath);
        }, 200);

      } catch (error) {
        console.error("❌ Error:", error);
        return res.send(encryptResponse({ version, screen: "ERROR_SCREEN", data: {} }, aesKeyBuffer, initialVectorBuffer));
      }

      return;
    }

    return res.send(encryptResponse({ version, screen: "ERROR_SCREEN", data: {} }, aesKeyBuffer, initialVectorBuffer));

  } catch (err) {
    console.error("💥 Kidney flow error:", err);
    return res.status(500).send("Failed");
  }
};

// ============================================
// CREATE DOCTOR VIDEO FLOW HANDLER
// ============================================
const createDoctorVideoFlow = async (req, res) => {
  try {
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(req.body, PRIVATE_KEY);
    const { version, action, flow_token, data } = decryptedBody;

    console.log("👨‍⚕️ Doctor Video Flow - Action:", action);

    if (action === "ping") {
      return res.send(encryptResponse({ version, data: { status: "active" } }, aesKeyBuffer, initialVectorBuffer));
    }

    if (action === "INIT") {
      return res.send(encryptResponse({ version, screen: "DOCTOR_FORM", data: {} }, aesKeyBuffer, initialVectorBuffer));
    }

    if (flow_token && flow_token.startsWith("DoctorVideo_") && action === "data_exchange") {
      const phoneNumber = flow_token.split("_")[1];
      const formData = data;
      
      
      const profileName = profileNameCache[phoneNumber] || "there";
      console.log(`👤 Retrieved profile name for ${phoneNumber}: ${profileName}`);

      console.log("📝 Doctor form submitted by:", phoneNumber);

      try {
        // Download and decrypt image
        const imageData = formData.doctorImage[0];
        const imageResponse = await axios.get(imageData.cdn_url, {
          responseType: 'arraybuffer',
          headers: { 'Authorization': `Bearer ${process.env.SYSTEMTOKEN}` }
        });

        let imageBuffer = Buffer.from(imageResponse.data);
        if (imageData.encryption_metadata) {
          imageBuffer = decryptWhatsAppMedia(imageBuffer, imageData.encryption_metadata);
        }

        // Resize for doctor script
        imageBuffer = await resizeImageForScript(imageBuffer, 600, 600);

        // Save image
        const timestamp = Date.now();
        const inputImagePath = path.resolve(__dirname, '../s3_uploads', `doctor_input_${timestamp}.jpg`);
        const outputVideoPath = path.resolve(__dirname, '../s3_uploads', `doctor_output_${timestamp}.mp4`);

        const uploadsDir = path.join(__dirname, '../s3_uploads');
        if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

        fs.writeFileSync(inputImagePath, imageBuffer);
        console.log("💾 Saved image:", inputImagePath);

        // Return processing screen
        res.send(encryptResponse({ version, screen: "PROCESSING_SCREEN", data: {} }, aesKeyBuffer, initialVectorBuffer));

        // Process video in background
       setTimeout(() => {
  processDoctorVideo(phoneNumber, formData.doctorName.trim(), inputImagePath, outputVideoPath, profileName);
}, 200);


      } catch (error) {
        console.error("❌ Error:", error);
        return res.send(encryptResponse({ version, screen: "ERROR_SCREEN", data: {} }, aesKeyBuffer, initialVectorBuffer));
      }

      return;
    }

    return res.send(encryptResponse({ version, screen: "ERROR_SCREEN", data: {} }, aesKeyBuffer, initialVectorBuffer));

  } catch (err) {
    console.error("💥 Doctor flow error:", err);
    return res.status(500).send("Failed");
  }
};

// ============================================
// PROCESS KIDNEY VIDEO
// ============================================
const processKidneyVideo = async (phoneNumber, formData, inputImagePath, outputVideoPath) => {
  console.log("🔄 Processing kidney video...");

  try {
    const pythonScript = path.join(__dirname, '../kidney.py'); // Rename your script to kidney.py
    const pythonPath = path.join(__dirname, '../venv/bin/python');

    const args = [
      pythonScript,
      inputImagePath,
      outputVideoPath,
      formData.name.trim(),
      formData.specialty.trim(),
      formData.hospital.trim(),
      formData.city.trim()
    ];

    console.log("🐍 Running kidney script:", args);

    const pythonProcess = spawn(pythonPath, args);

    let output = '';
    let errors = '';

    pythonProcess.stdout.on('data', (data) => {
      output += data.toString();
      console.log("🐍", data.toString());
    });

    pythonProcess.stderr.on('data', (data) => {
      errors += data.toString();
      console.error("🐍 Error:", data.toString());
    });

    pythonProcess.on('close', async (code) => {
      console.log("🐍 Python exited with code:", code);

      // Clean up input
      try { fs.unlinkSync(inputImagePath); } catch (e) {}

      if (code === 0 && fs.existsSync(outputVideoPath)) {
        console.log("✅ Video created successfully!");
        await sendVideoViaTemplate(phoneNumber, outputVideoPath, "world_kidney_day");

        // Clean up output
        try { fs.unlinkSync(outputVideoPath); } catch (e) {}
      } else {
        console.error("❌ Video creation failed");
        await sendErrorMessage(phoneNumber, "Failed to create your video. Please try again.");
      }
    });

  } catch (error) {
    console.error("💥 Processing error:", error);
    await sendErrorMessage(phoneNumber, "Something went wrong. Please try again.");
  }
};

// ============================================
// PROCESS DOCTOR VIDEO
// ============================================


const processDoctorVideo = async (phoneNumber, doctorName, inputImagePath, outputVideoPath, profileName = "there") => {
  let logEntry = null;

  try {
    console.log("👨‍⚕️ Doctor video processing started by:", phoneNumber);

    // Create log entry with pending status
    logEntry = new iCreateVideoLog({
      phoneNumber: phoneNumber,
      doctorName: doctorName,
      videoType: 'doctor_day',
      status: 'pending',
      timeStarted: new Date()
    });
    await logEntry.save();
    console.log(`📝 Created log entry: ${logEntry._id}`);

    // Update status to processing
    logEntry.status = 'processing';
    logEntry.outputPath = outputVideoPath;
    await logEntry.save();
    console.log("🔄 Processing doctor video...");

    const pythonProcess = spawn('/var/www/Wazzup/Server/venv/bin/python3', [
      path.join(__dirname, '../doctor_retina.py'),
      inputImagePath,
      outputVideoPath,
      `Dr. ${doctorName}`
    ]);

    console.log("🐍 Running doctor script with:", {
      script: path.join(__dirname, '../doctor_retina.py'),
      image: inputImagePath,
      output: outputVideoPath,
      name: `Dr. ${doctorName}`
    });

    let stderrOutput = '';

    pythonProcess.stdout.on('data', (data) => {
      console.log("🐍", data.toString().trim());
    });

    pythonProcess.stderr.on('data', (data) => {
      const errorText = data.toString().trim();
      console.log("🐍 Error:", errorText);
      stderrOutput += errorText + '\n';
    });

    pythonProcess.on('close', async (code) => {
      console.log("🐍 Python exited with code:", code);

      // Clean up input image
      /*try {
        fs.unlinkSync(inputImagePath);
        console.log("🗑️ Cleaned up input image");
      } catch (e) {
        console.log("⚠️ Could not delete input image:", e.message);
      }*/

      if (code === 0 && fs.existsSync(outputVideoPath)) {
        console.log("✅ Video created successfully!");

        // Get file size
        const stats = fs.statSync(outputVideoPath);
        const fileSizeMB = stats.size / (1024 * 1024);
        console.log(`📊 Video size: ${fileSizeMB.toFixed(2)} MB`);

        // Calculate processing duration
        const timeEnd = new Date();
        const processingDuration = Math.round((timeEnd - logEntry.timeStarted) / 1000);

        // Update log with success
        logEntry.status = 'success';
        logEntry.timeEnd = timeEnd;
        logEntry.processingDuration = processingDuration;
        logEntry.fileSizeMB = parseFloat(fileSizeMB.toFixed(2));
        await logEntry.save();
        console.log(`✅ Log updated: ${processingDuration}s, ${fileSizeMB.toFixed(2)} MB`);

        // Send video via template
        await sendVideoViaTemplate(phoneNumber, outputVideoPath, "doctor_day");

        // Clean up output
        try {
          fs.unlinkSync(outputVideoPath);
          console.log("🗑️ Cleaned up output video");
        } catch (e) {
          console.log("⚠️ Could not delete output video:", e.message);
        }
      } else {
        console.log("❌ Video creation failed");

        // Parse error type from stderr
        let errorMessage = 'Video processing failed';
        let userMessage = '';

        if (stderrOutput.includes('Multiple similar faces detected')) {
          errorMessage = 'Multiple faces detected in image';
          userMessage = `❌ *Multiple Faces Detected*\n\nPlease upload a  clearly visible photo with only *one person's face*.\n\nLet's try again! 📸`;
          console.log("🔍 Error type: Multiple faces");
        } else if (stderrOutput.includes('No face detected')) {
          errorMessage = 'No face detected in image';
          userMessage = `❌ *No Face Detected*\n\nPlease upload a clear photo where the *face is clearly visible*.\n\nLet's try again! 📸`;
          console.log("🔍 Error type: No face detected");
        } else {
          errorMessage = 'Unknown error during processing';
          userMessage = `❌ *Processing Error*\n\nSomething went wrong while creating your video.\n\nPlease try again with:\n• A clear, well-lit photo\n• Only one person in the photo\n• Face clearly visible\n\nLet's try again! 📸`;
          console.log("🔍 Error type: Unknown error");
        }

        // Update log with failure
        logEntry.status = 'failed';
        logEntry.timeEnd = new Date();
        logEntry.errorMessage = `${errorMessage} (code: ${code})`;
        await logEntry.save();

        // Send error message to user
        try {
          await axios.post(
            `https://graph.facebook.com/v22.0/${process.env.PHONE_ID}/messages`,
            {
              messaging_product: "whatsapp",
              to: phoneNumber,
              type: "text",
              text: {
                body: userMessage
              }
            },
            {
              headers: {
                Authorization: `Bearer ${process.env.SYSTEMTOKEN}`,
                "Content-Type": "application/json"
              }
            }
          );
          console.log("✅ Error message sent to user");

          // Wait a bit then send the flow again
          setTimeout(async () => {
            await sendVideoTypeSelection(phoneNumber, profileName);
            console.log("✅ Resent video selection flow");
          }, 2000);

        } catch (msgError) {
          console.error("❌ Failed to send error message:", msgError.message);
        }
      }
    });

  } catch (error) {
    console.error("❌ Error processing doctor video:", error);

    // Update log with error
    if (logEntry) {
      logEntry.status = 'failed';
      logEntry.timeEnd = new Date();
      logEntry.errorMessage = error.message;
      await logEntry.save();
    }

    // Send generic error message to user
    try {
      await axios.post(
        `https://graph.facebook.com/v22.0/${process.env.PHONE_ID}/messages`,
        {
          messaging_product: "whatsapp",
          to: phoneNumber,
          type: "text",
          text: {
            body: `❌ *Unexpected Error*\n\nSomething went wrong. Please try again!\n\nIf the issue persists, contact support.`
          }
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.SYSTEMTOKEN}`,
            "Content-Type": "application/json"
          }
        }
      );

      setTimeout(async () => {
        await sendVideoTypeSelection(phoneNumber, profileName);
      }, 2000);

    } catch (msgError) {
      console.error("❌ Failed to send error message:", msgError.message);
    }
  }
};

// ============================================
// SEND PRICING MESSAGE
// ============================================
const sendPricingMessage = async (phoneNumber, profileName = "there", messages, value) => {
  console.log("💰 Sending pricing to:", phoneNumber);

  try {
    const pricingText = `*Per Video - Slab Pricing:*\n\n5000 videos @ ₹ 35\n2500 videos @ ₹ 55\n1000 videos @ ₹ 85\n500 videos @ ₹ 125\n200 videos @ ₹ 200\n\n📞 Contact us for bulk orders or custom pricing!`;

    const response = await axios.post(
      `https://graph.facebook.com/v22.0/${process.env.PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: phoneNumber,
        type: "text",
        text: {
          body: pricingText
        }
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.SYSTEMTOKEN}`,
          "Content-Type": "application/json"
        }
      }
    );

    console.log("✅ Pricing message sent to:", phoneNumber);

    // ============================================
    // SAVE MESSAGE TO DATABASE
    // ============================================
    const whatsappMessageId = response.data.messages[0].id;
    const timestamp = messages?.timestamp || Math.floor(Date.now() / 1000).toString();
    const userType = "System";

    const newMessage = {
      timestamp,
      body: `*Pricing Information Sent*`,  // Store as system action
      id: whatsappMessageId,
      userType,
      statusId: whatsappMessageId,
      status: "sent",
      replyId: messages?.context?.id || "",
      messageCategory: "pricing_info",
      pricingModel: null,
      pricingUpdated: true,  // Mark as pricing related
      messageCharge: 0
    };

    let existingDoc = await Whatsapp.findOne({ From: phoneNumber });

    if (existingDoc) {
      // Push new message to existing doc
      existingDoc.lastTimeStamp = timestamp;
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      await existingDoc.save();
      console.log("✅ Pricing message saved to existing user record");
    } else {
      // Create new doc
      const profile = profileName;
      const newDoc = await Whatsapp.create({
        profile: profile,
        From: phoneNumber,
        lastTimeStamp: timestamp,
        To: value?.metadata?.display_phone_number || process.env.PHONE_ID,
        Messages: [newMessage],
        msgCount: [newMessage]
      });
      console.log("✅ Pricing message saved to new user record");
    }

  } catch (error) {
    console.error("❌ Failed to send pricing message:", error.response?.data || error.message);
  }
};
 

// ============================================
// SEND VIDEO TO USER
// ============================================

const sendVideoViaTemplate = async (phoneNumber, videoPath, templateName) => {
  try {
    console.log(`📤 Uploading video for template: ${templateName}...`);

    // Upload video to WhatsApp
    const FormData = require('form-data');
    const form = new FormData();
    form.append('messaging_product', 'whatsapp');
    form.append('file', fs.createReadStream(videoPath), {
      filename: 'video.mp4',
      contentType: 'video/mp4'
    });

    const uploadResponse = await axios.post(
      `https://graph.facebook.com/v22.0/${process.env.PHONE_ID}/media`,
      form,
      {
        headers: {
          Authorization: `Bearer ${process.env.SYSTEMTOKEN}`,
          ...form.getHeaders()
        }
      }
    );

    const mediaId = uploadResponse.data.id;
    console.log("✅ Video uploaded, media ID:", mediaId);

    // Send template message with video
    const templatePayload = {
      messaging_product: "whatsapp",
      to: phoneNumber,
      type: "template",
      template: {
        name: templateName,
        language: {
          code: "en_US"
        },
        components: [
          {
            type: "header",
            parameters: [
              {
                type: "video",
                video: {
                  id: mediaId
                }
              }
            ]
          }
        ]
      }
    };

    await axios.post(
      `https://graph.facebook.com/v22.0/${process.env.PHONE_ID}/messages`,
      templatePayload,
      {
        headers: {
          Authorization: `Bearer ${process.env.SYSTEMTOKEN}`,
          "Content-Type": "application/json"
        }
      }
    );

    console.log(`✅ Video sent via template: ${templateName}`);

  } catch (error) {
    console.error("❌ Failed to send video via template:", error.response?.data || error.message);
  }
};


// ============================================
// SEND ERROR MESSAGE
// ============================================
const sendErrorMessage = async (phoneNumber, message) => {
  try {
    await axios.post(
      `https://graph.facebook.com/v22.0/${process.env.PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: phoneNumber,
        type: "text",
        text: { body: `❌ ${message}\n\nSend *#demoicvideo* to try again.` }
      },
      {
        headers: {
          Authorization: `Bearer ${process.env.SYSTEMTOKEN}`,
          "Content-Type": "application/json"
        }
      }
    );
  } catch (error) {
    console.error("❌ Failed to send error:", error.message);
  }
};

module.exports = {
  sendVideoTypeSelection,
  sendKidneyFlow,
  sendDoctorFlow,
  createKidneyVideoFlow,
  createDoctorVideoFlow,
  sendPricingMessage
};

