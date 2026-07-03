const MrModel = require("../Models/MrModel");
const axios = require("axios");
const socket = require("../WebSocket");
const PRIVATE_KEY = process.env.PRIVATE_KEY;
const systemToken = process.env.SYSTEMTOKEN;
const crypto = require("crypto");


// const Whatsapp = require("../models/Whatsapp");


const decryptRequest = (body, privatePem) => {
  const { encrypted_aes_key, encrypted_flow_data, initial_vector } = body;

  console.log("Received encrypted data:", {
    encrypted_aes_key_length: encrypted_aes_key.length,
    encrypted_flow_data_length: encrypted_flow_data.length,
    initial_vector_length: initial_vector.length,
  });

  const privateKeyObject = crypto.createPrivateKey({
    key: privatePem,
    format: "pem",
    passphrase: "digi@100",
  });

  const decryptedAesKey = crypto.privateDecrypt(
    {
      key: privateKeyObject,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: "sha256",
    },
    Buffer.from(encrypted_aes_key, "base64")
  );

  const flowDataBuffer = Buffer.from(encrypted_flow_data, "base64");
  const initialVectorBuffer = Buffer.from(initial_vector, "base64");

  const TAG_LENGTH = 16;
  const encrypted_flow_data_body = flowDataBuffer.subarray(0, -TAG_LENGTH);
  const encrypted_flow_data_tag = flowDataBuffer.subarray(-TAG_LENGTH);

  console.log("Decryption components:", {
    iv: initialVectorBuffer.toString("hex"),
    tag: encrypted_flow_data_tag.toString("hex"),
    body_length: encrypted_flow_data_body.length,
  });

  const decipher = crypto.createDecipheriv(
    "aes-128-gcm",
    decryptedAesKey,
    initialVectorBuffer
  );
  decipher.setAuthTag(encrypted_flow_data_tag);

  const decryptedJSONString = Buffer.concat([
    decipher.update(encrypted_flow_data_body),
    decipher.final(),
  ]).toString("utf-8");

  console.log("Complete decrypted string:", decryptedJSONString);

  try {
    const decryptedBody = JSON.parse(decryptedJSONString);
    console.log("Parsed decrypted body:", decryptedBody);
    return {
      decryptedBody,
      aesKeyBuffer: decryptedAesKey,
      initialVectorBuffer,
    };
  } catch (error) {
    console.error("JSON parsing error:", error);
    throw new Error("Failed to parse decrypted data");
  }
};


// Helper functions
const encryptResponse = (response, aesKeyBuffer, initialVectorBuffer) => {
  // Flip the initialization vector
  const flipped_iv = [];
  for (const pair of initialVectorBuffer.entries()) {
    flipped_iv.push(~pair[1]);
  }
  // Encrypt the response data
  const cipher = crypto.createCipheriv(
    "aes-128-gcm",
    aesKeyBuffer,
    Buffer.from(flipped_iv)
  );
  return Buffer.concat([
    cipher.update(JSON.stringify(response), "utf-8"),
    cipher.final(),
    cipher.getAuthTag(),
  ]).toString("base64");
};


const addMr = async (req, res) => {
  try {
    const { MrId, MrName, Password, CompanyName } = req.body;

    if (!MrId || !MrName || !Password || !CompanyName) {
      return res.status(400).json({ message: "All fields are required." });
    }

    const existingMr = await MrModel.findOne({ MrId });
    if (existingMr) {
      return res
        .status(409)
        .json({ message: "MR with this ID already exists." });
    }

    const newMr = new MrModel({
      MrId,
      MrName,
      Password,
      CompanyName,
    });

    await newMr.save();

    return res
      .status(201)
      .json({ message: "MR added successfully", mr: newMr });
  } catch (error) {
    console.error("Error adding MR:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const sendiCreateImageFlow = async (recipientPhoneNumber) => {
  const io = socket.getIo();
  const FLOW_ID = "1500476707520673"; // Replace with actual Flow ID
  const flowToken = "SignIn";

  const messagePayload = {
    messaging_product: "whatsapp",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",
      header: {
        type: "text",
        text: `Hey there!`,
      },
      body: {
        text: "Welcome to ASCVD 10 year risk calculator.\n Sign in to proceed!",
      },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: FLOW_ID,
          flow_cta: "Sign in",
          flow_token: flowToken,
          flow_action: "navigate", // 👈 string, not object
        },
      },
    },
  };

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v22.0/${PHONE_ID}/messages`,
      messagePayload,
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
      }
    );

    console.log("✅ Flow sent successfully:", response.data);

    /*
    const profile = "DefaultProfile";
    const timestamp = new Date().toISOString();
    const newMessage = {
      timestamp,
      body: "**Interactive Flow**",
      status: "",
      userType: "Admin",
      interactiveMsg:{
        type: "flow",
        body: {
          text: "Hey there!\nForget weblink & mobile apps.\nFirst time ever, create personalised cards on WhatsApp Chatbot."
        },
        buttons: [
          { text: "Fill Form Now" }
        ]
      }
    };

    let existingDoc = await Whatsapp.findOne({ From: recipientPhoneNumber });
    if (existingDoc) {
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
      io.emit("UpdateMsg", data);
      io.emit("StatusChange", data);
    } else {
      const data = await Whatsapp.create({
        profile,
        From: recipientPhoneNumber,
        lastTimeStamp: timestamp,
        To: recipientPhoneNumber,
        Messages: [newMessage],
        msgCount: [newMessage],
      });
      io.emit("UpdateMsg", data);
      io.emit("StatusChange", data);
    }
    */

    return response.data;
  } catch (error) {
    console.error(
      "❌ Error sending flow:",
      error.response?.data || error.message
    );
  }
};

//sendiCreateImageFlow("918097795451");


const createSignIn = async (req, res) => {
  try {
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(
      req.body,
      PRIVATE_KEY
    );
    const { version, action, flow_token } = decryptedBody;

    // Handle ping request
    if (action === "ping") {
      const response = encryptResponse(
        { version, data: { status: "active" } },
        aesKeyBuffer,
        initialVectorBuffer
      );
      return res.send(response);
    }

    if (flow_token === "SignIn") {
      if (action === "INIT") {
        const response = encryptResponse(
          {
            ...SCREEN_RESPONSES.SIGN_IN,
            data: {
              ...SCREEN_RESPONSES.SIGN_IN.data,
              is_location_enabled: false,
            },
                      },
          aesKeyBuffer,
          initialVectorBuffer
        );
        return res.send(response);
      }

      if (action === "data_exchange") {
        const formData = decryptedBody.data;

        if (!formData?.mrid || !formData?.password) {
          const errorResponse = encryptResponse(
            {
              screen: "ERROR_SCREEN",
              data: { message: "All fields are required" },
                          },
            aesKeyBuffer,
            initialVectorBuffer
          );
          return res.status(400).send(errorResponse);
        }

       // Step 1: Check if MRID exists

  const existingMR = await MrModel.findOne({ MrId: formData.mrid });
 
  if (!existingMR) {

    const errorResponse = encryptResponse(

      {

        screen: "ERROR_SCREEN",

        data: { message: "User not found. Please contact your company head office." },

      },

      aesKeyBuffer,

      initialVectorBuffer

    );

    return res.send(errorResponse);

  }
 
  // Step 2: Check password

  if (existingMR.Password !== formData.password) {

    const errorResponse = encryptResponse(

      {

        screen: "ERROR_SCREEN",

        data: { message: "Invalid credentials. Please try again." },

      },

      aesKeyBuffer,

      initialVectorBuffer

    );

    return res.send(errorResponse);

  }
 

        // If validation passes send success
        const successResponse = encryptResponse(
          {
            screen: "COMPLETE",
            data: { message: "You’ve successfully signed in!" },
          
          },
          aesKeyBuffer,
          initialVectorBuffer
        );
        return res.send(successResponse);
      }
    }

    //        const newCardEntry = {
    //       doctorName: formData?.doctorName,
    //       dateOfCreation: Date.now(),
    //     };

    //     const existingEntry = await IcreateModel.findOne({ phoneNumber: formData?.phone });

    //       console.log('edi',existingEntry)
    //   if (existingEntry) {
    //       existingEntry.data.push(newCardEntry);
    //       existingEntry.errorIndex = 0;
    //       existingEntry.isComplete = false;
    //       existingEntry.Timer = 2000;
    //       await existingEntry.save();
    //     } else {
    //       await IcreateModel.create({
    //         phoneNumber: formData?.phone,
    //         data: [newCardEntry],
    //         Timer: 2000,
    //       });
    //     }

    // fallback invalid request
    const errorResponse = encryptResponse(
      {
        screen: "ERROR_SCREEN",
        data: { message: "Invalid request" },
      },
      aesKeyBuffer,
      initialVectorBuffer
    );
    return res.send(errorResponse);
  } catch (error) {
    console.error("Error in SignIn:", error);

    let response;
    try {
      response = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: { message: "Internal Server Error" },
        },
        aesKeyBuffer,
        initialVectorBuffer
      );
    } catch (encryptionError) {
      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
        error: encryptionError.message,
      });
    }

    return res.status(500).send(response);
  }
};




module.exports = {
  addMr,
  createSignIn,
};


