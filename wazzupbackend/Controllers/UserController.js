const UserModel = require("../Models/UsersModel");
const TrackRequest = require("../Models/TrackRequest");
const exec1 = require("util").promisify(require("child_process").exec);
const { v4: uuidv4 } = require("uuid");
const path = require("path");
const fs = require("fs");
var request = require("request");
const crypto = require("crypto");
const axios = require("axios");
const XLSX = require("xlsx");
// const manageScaling = require("../que");

const PRIVATE_KEY = process.env.PRIVATE_KEY;
const token = process.env.TOKEN;
const mytoken = process.env.MYTOKEN;


const AddUserDetails = async (req, res) => {
  try {

    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(
      req.body,
      PRIVATE_KEY
    );
    const {
      Name,
      Phone,
      MotherName,
      screen,
      data,
      version,
      action,
      flow_token,
    } = decryptedBody;
    //console.log("Received decrypted body:", decryptedBody);

    // Handle ping request
    if (action === "ping") {
      const response = encryptResponse(
        {
          version,
          data: { status: "active" },
        },
        aesKeyBuffer,
        initialVectorBuffer
      );
      return res.send(response);
    }

    // Handle flow_token specific cases
    if (flow_token === "Gaurav") {
      if (action === "INIT") {
        //console.log("INIT Called");
        const response = encryptResponse(
          {
            ...SCREEN_RESPONSES.USER_FORM,
            data: {
              ...SCREEN_RESPONSES.USER_FORM.data,
              is_location_enabled: false,
            },
          },
          aesKeyBuffer,
          initialVectorBuffer
        );
        return res.send(response);
      }

      if (action === "data_exchange") {
        //console.log("Data Exchange Called");

        // Extract form data from the data object
        const formData = decryptedBody.data;
        //console.log("Form data received:", formData);

        if (!formData?.Name || !formData?.Phone || !formData?.MotherName) {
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

        // Save user data to database
        const UserData = await UserModel.create({
          Name: formData.Name,
          Phone: formData.Phone,
          MotherName: formData.MotherName,
        });

        await TrackRequest.updateOne(
          {},
          { $push: { ids: { _id: UserData._id, status: false } } },
          { upsert: true }
        );

        const trackRequest = await TrackRequest.findOne({});
        // await manageScaling(trackRequest.ids.length);

        // Send success response
        const successResponse = encryptResponse(
          {
            screen: "COMPLETE",
            data: { message: "Data Added Successfully" },
          },
          aesKeyBuffer,
          initialVectorBuffer
        );
        return res.send(successResponse);
      }
    }

    // If none of the above conditions matched
    const errorResponse = encryptResponse(
      {
        screen: "ERROR_SCREEN",
        data: { message: "Invalid request" },
      },
      aesKeyBuffer,
      initialVectorBuffer
    );
    return res.status(400).send(errorResponse);
  } catch (error) {
    console.error("Error in AddUserDetails:", error);
    try {
      const errorResponse = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: { message: "Internal Server Error" },
        },
        aesKeyBuffer,
        initialVectorBuffer
      );
      res.status(500).send(errorResponse);
    } catch (encryptionError) {

     // console.log(encryptionError);
      res.status(500).json({
        success: false,
        message: "Internal Server Error",
      });
    }
  }
};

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

const sendMotherDayFlow = async (recipientPhoneNumber) => {
  const FLOW_ID = "24203354889260857"; // Get this from Flow Manager

  // Generate a unique flow token for tracking
  const flowToken = "Gaurav";

  const messagePayload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",
      header: {
        type: "text",
        text: "Mother's Day Special 🎉",
      },
      body: {
        text: "Help us make this Mother's Day special by filling out this quick form!",
      },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3", // Must match your flow version
          flow_token: flowToken,
          flow_id: FLOW_ID,
          flow_cta: "Enter Details",
          flow_action: "navigate",
          flow_action_payload: {
            screen: "USER_FORM", // Your starting screen ID
          },
        },
      },
    },
  };

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v22.0/674013022456577/messages`,
      messagePayload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    console.log("Flow sent successfully:", response.data);
    return response.data;
  } catch (error) {
    console.error("Error sending flow:", error.response?.data || error.message);
    throw error;
  }
};



module.exports = {
  AddUserDetails,
};

