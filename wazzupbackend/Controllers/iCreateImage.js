const axios = require("axios");
const { decryptRequest, encryptResponse, sendWhatsAppMessage } = require("./ReuseableFuctions");
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");
const crypto = require('crypto');
const PRIVATE_KEY = process.env.PRIVATE_KEY;

// ============================================
// CREATE IMAGE FLOW HANDLER
// ============================================

const decryptWhatsAppMedia = (encryptedBuffer, encryptionMetadata) => {
  try {
    const { encryption_key, iv } = encryptionMetadata;
    
    console.log("🔑 Encryption metadata:", {
      keyLength: encryption_key.length,
      ivLength: iv.length,
      bufferSize: encryptedBuffer.length
    });
    
    // Decode base64 keys
    const key = Buffer.from(encryption_key, 'base64');
    const ivBuffer = Buffer.from(iv, 'base64');
    
    console.log("📊 Decoded sizes:", {
      keyBytes: key.length,
      ivBytes: ivBuffer.length
    });
    
    // WhatsApp uses AES-256-CBC with PKCS7 padding
    // But we need to remove the last 16 bytes (authentication tag for GCM)
    const ciphertext = encryptedBuffer.slice(0, -16);
    const authTag = encryptedBuffer.slice(-16);
    
    console.log("📦 Split buffer:", {
      ciphertextSize: ciphertext.length,
      authTagSize: authTag.length
    });
    
    // Try AES-256-GCM first (most common for WhatsApp)
    try {
      const decipher = crypto.createDecipheriv('aes-256-gcm', key, ivBuffer);
      decipher.setAuthTag(authTag);
      
      const decrypted = Buffer.concat([
        decipher.update(ciphertext),
        decipher.final()
      ]);
      
      console.log("✅ Image decrypted (GCM), size:", decrypted.length);
      return decrypted;
      
    } catch (gcmError) {
      console.log("⚠️ GCM failed, trying CBC:", gcmError.message);
      
      // Fallback to CBC
      const decipher = crypto.createDecipheriv('aes-256-cbc', key, ivBuffer);
      decipher.setAutoPadding(true);
      
      const decrypted = Buffer.concat([
        decipher.update(encryptedBuffer),
        decipher.final()
      ]);
      
      console.log("✅ Image decrypted (CBC), size:", decrypted.length);
      return decrypted;
    }
    
  } catch (error) {
    console.error("❌ Decryption error:", error.message);
    console.error("Stack:", error.stack);
    throw error;
  }
};

const createImageFlow = async (req, res) => {
  try {
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(
      req.body,
      PRIVATE_KEY
    );
    const { version, action, flow_token, data } = decryptedBody;

    console.log("🎨 Create Image Flow - Action:", action, "Flow Token:", flow_token);

    // Ping handler
    if (action === "ping") {
      const response = encryptResponse(
        { version, data: { status: "active" } },
        aesKeyBuffer,
        initialVectorBuffer
      );
      return res.send(response);
    }

    // INIT handler
    if (action === "INIT") {
      const response = encryptResponse(
        {
          version,
          screen: "IMAGE_FORM",
          data: {}
        },
        aesKeyBuffer,
        initialVectorBuffer
      );
      return res.send(response);
    }

    // Handle form submission
// Handle form submission
if (flow_token && flow_token.startsWith("CreateImage_") && action === "data_exchange") {
  const phoneNumber = flow_token.split("_")[1];
  const formData = data;

  console.log("📝 Form submitted by:", phoneNumber);
  console.log("👤 Name:", formData.userName);

  try {
    // Download and decrypt image
    let imageBuffer = null;
    let originalFileName = 'user_photo.jpg';

    if (formData.userImage && Array.isArray(formData.userImage) && formData.userImage.length > 0) {
      const imageData = formData.userImage[0];
      console.log("📸 Downloading encrypted image from CDN:", imageData.cdn_url);

      try {
        // Download encrypted image
        const imageResponse = await axios.get(imageData.cdn_url, {
          responseType: 'arraybuffer',
          headers: {
            'Authorization': `Bearer ${process.env.SYSTEMTOKEN}`
          }
        });

        let encryptedBuffer = Buffer.from(imageResponse.data);
        console.log("📦 Downloaded encrypted image, size:", encryptedBuffer.length, "bytes");

        // Decrypt the image
        const { encryption_key, iv, plaintext_hash } = imageData.encryption_metadata;
        
        const key = Buffer.from(encryption_key, 'base64');
        const ivBuffer = Buffer.from(iv, 'base64');
        
        console.log("🔓 Decrypting image...");
        console.log("Key length:", key.length, "IV length:", ivBuffer.length);
        
        // WhatsApp media format: remove last 10 bytes (MAC)
        const macSize = 10;
        const ciphertext = encryptedBuffer.slice(0, -macSize);
        
        console.log("Ciphertext size after MAC removal:", ciphertext.length);
        
        const crypto = require('crypto');
        const decipher = crypto.createDecipheriv('aes-256-cbc', key, ivBuffer);
        decipher.setAutoPadding(true);
        
        imageBuffer = Buffer.concat([
          decipher.update(ciphertext),
          decipher.final()
        ]);
        
        originalFileName = imageData.file_name || 'user_photo.jpg';
        console.log("✅ Image decrypted, size:", imageBuffer.length, "bytes");

        // Verify it's a valid image
        const magic = imageBuffer.slice(0, 2).toString('hex');
        console.log("🔍 Image magic bytes:", magic, "(ffd8 = JPEG, 8950 = PNG)");
        
        // Verify hash if available
        if (plaintext_hash) {
          const hash = crypto.createHash('sha256').update(imageBuffer).digest('base64');
          console.log("Hash match:", hash === plaintext_hash);
        }

      } catch (downloadError) {
        console.error("❌ Failed to download/decrypt image:", downloadError.message);
        console.error("Stack:", downloadError.stack);
        
        const response = encryptResponse(
          { version, screen: "ERROR_SCREEN", data: {} },
          aesKeyBuffer,
          initialVectorBuffer
        );
        return res.send(response);
      }
    } else {
      console.error("❌ No image provided");
      const response = encryptResponse(
        { version, screen: "ERROR_SCREEN", data: {} },
        aesKeyBuffer,
        initialVectorBuffer
      );
      return res.send(response);
    }

    // Save decrypted image
    const timestamp = Date.now();
    const inputImagePath = path.resolve(__dirname, '../s3_uploads', `input_${timestamp}_${originalFileName}`);
    const outputImagePath = path.resolve(__dirname, '../s3_uploads', `output_${timestamp}.jpg`);

    // Ensure directory exists
    const uploadsDir = path.join(__dirname, '../s3_uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    fs.writeFileSync(inputImagePath, imageBuffer);
    console.log("💾 Saved decrypted image:", inputImagePath);

    // Return processing screen
    const response = encryptResponse(
      { version, screen: "PROCESSING_SCREEN", data: {} },
      aesKeyBuffer,
      initialVectorBuffer
    );
    res.send(response);

    // Process in background
    setTimeout(() => {
      processImageInBackground(phoneNumber, formData.userName.trim(), inputImagePath, outputImagePath);
    }, 200);

  } catch (error) {
    console.error("❌ Error processing form:", error);
    const response = encryptResponse(
      { version, screen: "ERROR_SCREEN", data: {} },
      aesKeyBuffer,
      initialVectorBuffer
    );
    return res.send(response);
  }

  return;
}


    // Unknown action
    const response = encryptResponse(
      { version, screen: "ERROR_SCREEN", data: {} },
      aesKeyBuffer,
      initialVectorBuffer
    );
    return res.send(response);

  } catch (err) {
    console.error("💥 createImageFlow error:", err);
    return res.status(500).send("Failed");
  }
};

// ============================================
// PROCESS IMAGE IN BACKGROUND
// ============================================

const processImageInBackground = async (phoneNumber, userName, inputImagePath, outputImagePath) => {
  console.log("🔄 Starting background image processing...");
  
    console.log("📁 File check before Python:");
  console.log("   Input exists?", fs.existsSync(inputImagePath));
  console.log("   Input path:", inputImagePath);
  console.log("   Username:", userName);
  console.log("   Output path:", outputImagePath);

  try {
    const pythonScript = path.join(__dirname, '../dussera.py');
    const pythonPath = path.join(__dirname, '../venv/bin/python');

    // 🔥 FIX: Match Python's argument order - name_text FIRST, then paths
    const pythonProcess = spawn(pythonPath, [
    pythonScript,
    inputImagePath,    // ← Image first
    userName,          // ← Name second
    outputImagePath    // ← Output third
  ]);

    let pythonOutput = '';
    let pythonError = '';

    pythonProcess.stdout.on('data', (data) => {
      pythonOutput += data.toString();
      console.log("🐍 Python output:", data.toString());
    });

    pythonProcess.stderr.on('data', (data) => {
      pythonError += data.toString();
      console.error("🐍 Python error:", data.toString());
    });

    pythonProcess.on('close', async (code) => {
      console.log("🐍 Python process exited with code:", code);

      // Clean up input image
      try {
        fs.unlinkSync(inputImagePath);
        console.log("🗑️ Cleaned up input image");
      } catch (cleanupError) {
        console.error("⚠️ Failed to clean up input image:", cleanupError.message);
      }

      if (code === 0 && fs.existsSync(outputImagePath)) {
        // Success - send image to user
        console.log("✅ Image created successfully!");
        await sendImageToUser(phoneNumber, outputImagePath, userName);

        // Clean up output image after sending
        try {
          fs.unlinkSync(outputImagePath);
          console.log("🗑️ Cleaned up output image");
        } catch (cleanupError) {
          console.error("⚠️ Failed to clean up output image:", cleanupError.message);
        }

      } else {
        // Failed - check error type
        const isFaceDetectionError = pythonError.includes("face") ||
                                     pythonError.includes("Face") ||
                                     pythonError.includes("no face or multiple faces");

        const isNameTooLongError = pythonError.includes("greater than 19 characters");

        console.error("❌ Image creation failed");

        if (isFaceDetectionError) {
          await sendFaceDetectionError(phoneNumber);
        } else if (isNameTooLongError) {
          await sendNameTooLongError(phoneNumber);
        } else {
          await sendGenericError(phoneNumber);
        }
      }
    });

  } catch (error) {
    console.error("💥 Background processing error:", error);
    await sendGenericError(phoneNumber);
  }
};



// ============================================
// SEND IMAGE TO USER
// ============================================
const sendImageToUser = async (phoneNumber, imagePath, userName) => {
  try {
    console.log("📤 Sending image to:", phoneNumber);

    // Upload image to WhatsApp
    const FormData = require('form-data');
    const form = new FormData();
    form.append('messaging_product', 'whatsapp');
    form.append('file', fs.createReadStream(imagePath), {
      filename: 'dussehra_greeting.jpg',
      contentType: 'image/jpeg'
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
    console.log("✅ Image uploaded, media ID:", mediaId);

    // Send image message
    const messagePayload = {
      messaging_product: "whatsapp",
      to: phoneNumber,
      type: "image",
      image: {
        id: mediaId,
        caption: `🎉 Happy Dussehra, ${userName}! 🎊\n\nHere's your personalized greeting card!`
      }
    };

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

    console.log("✅ Image sent successfully");

  } catch (error) {
    console.error("❌ Failed to send image:", error.response?.data || error.message);
  }
};

// ============================================
// SEND FACE DETECTION ERROR
// ============================================
const sendFaceDetectionError = async (phoneNumber) => {
  try {
    const messagePayload = {
      messaging_product: "whatsapp",
      to: phoneNumber,
      type: "text",
      text: {
        body: "❌ *Face Detection Failed*\n\nWe couldn't detect a clear face in your photo. Please try again with:\n\n✓ A clear, front-facing photo\n✓ Good lighting\n✓ Your face clearly visible\n\nSend *#demoicimage* to try again."
      }
    };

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

    console.log("✅ Face detection error message sent");

  } catch (error) {
    console.error("❌ Failed to send error message:", error.response?.data || error.message);
  }
};

// ============================================
// SEND GENERIC ERROR
// ============================================
const sendGenericError = async (phoneNumber) => {
  try {
    const messagePayload = {
      messaging_product: "whatsapp",
      to: phoneNumber,
      type: "text",
      text: {
        body: "❌ *Error Creating Image*\n\nSomething went wrong while creating your greeting card. Please try again.\n\nSend *#demoicimage* to retry."
      }
    };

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

    console.log("✅ Generic error message sent");

  } catch (error) {
    console.error("❌ Failed to send error message:", error.response?.data || error.message);
  }
};

// ============================================
// SEND IMAGE CREATION FLOW
// ============================================
const sendImageCreationFlow = async (recipientPhoneNumber) => {
  console.log("🎨 Sending image creation flow to:", recipientPhoneNumber);

  const FLOW_ID = "673672649135590"; // Replace with actual Flow ID
  const flowToken = `CreateImage_${recipientPhoneNumber}`;

  const messagePayload = {
    messaging_product: "whatsapp",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",
      body: {
        text: "🎉 Create your personalized Dussehra greeting card!"
      },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: FLOW_ID,
          flow_cta: "Create Image",
          flow_token: flowToken,
          flow_action: "data_exchange"
        }
      }
    }
  };

  try {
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

    console.log("✅ Image creation flow sent successfully");
    return response.data;
  } catch (error) {
    console.error("❌ Failed to send image creation flow:", error.response?.data || error.message);
    throw error;
  }
};

module.exports = {
  createImageFlow,
  sendImageCreationFlow
};

