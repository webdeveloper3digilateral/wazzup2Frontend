const axios = require("axios");
const FormData = require("form-data");
const { decryptRequest, encryptResponse, sendWhatsAppMessage } = require("./ReuseableFuctions");
const PRIVATE_KEY = process.env.PRIVATE_KEY;
const POB_API_BASE_URL = process.env.POB_API_BASE_URL;
const API_AUTH_TOKEN = process.env.POB_API_AUTH_TOKEN;
const socket = require("../WebSocket");
//const crypto = require("crypto");
// Store authenticated MR sessions (use Redis/DB in production)
const globalMrSignInStore = {};
const pobFormTokens = new Map();

const sentFlowTokens = new Map();

// Before sending any flow, check if already sent recently
const hasSentFlowRecently = (phoneNumber, flowType) => {
  const key = `${phoneNumber}_${flowType}`;
  const lastSent = sentFlowTokens.get(key);

  if (lastSent && Date.now() - lastSent < 10 * 60 * 1000) { // 10 minutes
    console.log(`⚠️ Already sent ${flowType} to ${phoneNumber} recently`);
    return true;
  }

  return false;
};

// Mark a flow as sent
const markFlowAsSent = (phoneNumber, flowType) => {
  const key = `${phoneNumber}_${flowType}`;
  sentFlowTokens.set(key, Date.now());

  // Clean up old entries
  if (sentFlowTokens.size > 1000) {
    const entries = Array.from(sentFlowTokens.entries());
    entries.slice(0, 500).forEach(([key]) => sentFlowTokens.delete(key));
  }
};

// Generate token function
const generateToken = (mrId) => {
  const token = require('crypto').randomBytes(32).toString('hex');
  pobFormTokens.set(token, {
    mrId: mrId,
    timestamp: Date.now(),
    expiresAt: Date.now() + (30 * 60 * 1000) // 30 minutes
  });
  return token;
};

// Validate token function
const validateToken = (token) => {
  const tokenData = pobFormTokens.get(token);
  if (!tokenData) return null;
  
  // Check if expired
  if (Date.now() > tokenData.expiresAt) {
    pobFormTokens.delete(token);
    return null;
  }
  
  return tokenData.mrId;
};
// ============================================
// WEBHOOK MESSAGE HANDLER (Text & Interactive Responses)
// ============================================

async function handle(messages, value, req, res) {
  const from = messages.from;
  const body = messages.text?.body?.trim() || "";

  // Handle interactive button replies
  const interactiveReply = messages.interactive?.button_reply?.id ||
                          messages.interactive?.list_reply?.id || "";

  try {
    if (body === "#wazzuppobdemo") {
      console.log("🚀 Starting POB flow for:", from);
      await sendPobSignInFlow(from);
      return res.status(200).send("Sent POB sign-in flow");
    }

    // Handle button clicks from menu
    if (interactiveReply === "add_chemist") {
      console.log("👤 Add Chemist selected by:", from);

      // Get MR session
      const mrSession = Object.values(globalMrSignInStore).find(
        session => session.phoneNumber === from
      );

      if (!mrSession || !mrSession.mrId) {
        await sendWhatsAppMessage(from, "⚠️ Please sign in first by sending #wazzuppobdemo");
    if (hasSentFlowRecently(recipientPhoneNumber, 'SignIn')) {
    console.log("⏭️ Skipping - SignIn flow already sent recently");
    return;
  }      return res.status(200).send("No session");
      }

      await sendAddChemistFlow(from, mrSession.mrId);
      return res.status(200).send("Sent Add Chemist flow");
    }

    if (interactiveReply === "add_pob") {
      console.log("📝 Add POB selected by:", from);

      // Get MR ID from stored session
      const mrSession = Object.values(globalMrSignInStore).find(
        session => session.phoneNumber === from
      );

      if (!mrSession || !mrSession.mrId) {
        await sendWhatsAppMessage(from, "⚠️ Please sign in first by sending #wazzuppobdemo");
        return res.status(200).send("No MR session found");
      }

      await sendAddPobFormFlow(from, mrSession.mrId);
      return res.status(200).send("Sent Add POB form flow");
    }

    return res.status(200).send("Message handled");
  } catch (error) {
    console.error("💥 POB Demo Handler error:", error);
    await sendWhatsAppMessage(from, "❌ Sorry, something went wrong. Please try again.");
    return res.status(500).send("Internal error");
  }
}


// ============================================
// POB SIGN-IN FLOW HANDLER
// ============================================

const createPobSignIn = async (req, res) => {
  try {
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(
      req.body,
      PRIVATE_KEY
    );
    const { version, action, flow_token, data } = decryptedBody;

    console.log("📥 POB SignIn - Action:", action, "Flow Token:", flow_token);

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
    if (flow_token && flow_token.startsWith("SignInPOB") && action === "INIT") {
      console.log("🔄 POB SignIn INIT");
      const response = encryptResponse(
        { version, data: {} },
        aesKeyBuffer,
        initialVectorBuffer
      );
      return res.send(response);
    }

    // Process credentials
    if (flow_token && flow_token.startsWith("SignInPOB") && action === "data_exchange") {
      const { ID, PASSWORD } = data || {};

      // Extract phone from flow_token (e.g., "SignInPOB_919876543210" -> "919876543210")
      const phoneNumber = flow_token.split("_")[1];

      console.log("🔐 POB Login attempt for ID:", ID);
      console.log("📱 Phone number:", phoneNumber);

      if (!ID || !PASSWORD) {
        console.log("❌ Missing POB credentials");
        const response = encryptResponse(
          { version, screen: "ERROR_SCREEN", data: {} },
          aesKeyBuffer,
          initialVectorBuffer
        );
        return res.send(response);
      }

      try {
        console.log("🌐 Calling POB login API...");
        const apiRes = await axios.post(
          "https://respicare.digilateral.com/api/mr/MRLogin",
          { ID, PASSWORD }
        );

        console.log("✅ POB API Response:", apiRes.data);

        if (apiRes.data && apiRes.data.success) {
          const mrData = apiRes.data.data || apiRes.data;
          const mrId = mrData?.mrExist?._id;

	console.log("mongo id", mrId);
	console.log("full mr data", mrData);

          // Store session
          globalMrSignInStore[`POB_${ID}`] = {
            ...mrData,
            mrId: mrId,
            phoneNumber: phoneNumber,
            timestamp: Date.now()
          };

          // Send menu immediately with the phone number
         //console.log("📤 Sending menu to:", phoneNumber);
         //await sendMenuOptions(phoneNumber, mrId);

          const response = encryptResponse(
            {
              version,
              screen: "COMPLETE",
              data: {
                extension_message_response: {
                  params: {
                    flow_token: flow_token,
                    mr_id: mrId
                  }
                }
              }
            },
            aesKeyBuffer,
            initialVectorBuffer
          );
          return res.send(response);
        } else {
          console.log("❌ POB Login failed");
          const response = encryptResponse(
            { version, screen: "ERROR_SCREEN", data: {} },
            aesKeyBuffer,
            initialVectorBuffer
          );
          return res.send(response);
        }
      } catch (apiError) {
        console.error("❌ POB API Error:", apiError.response?.data || apiError.message);
        const response = encryptResponse(
          { version, screen: "ERROR_SCREEN", data: {} },
          aesKeyBuffer,
          initialVectorBuffer
        );
        return res.send(response);
      }
    }

    // Unknown action
    console.log("⚠️ Unknown POB action");
    const response = encryptResponse(
      { version, screen: "ERROR_SCREEN", data: {} },
      aesKeyBuffer,
      initialVectorBuffer
    );
    return res.send(response);

  } catch (err) {
    console.error("💥 POB Sign In error:", err);

    try {
      if (req.body && PRIVATE_KEY) {
        const { aesKeyBuffer, initialVectorBuffer } = decryptRequest(req.body, PRIVATE_KEY);
        const response = encryptResponse(
          { version: "3.0", screen: "ERROR_SCREEN", data: {} },
          aesKeyBuffer,
          initialVectorBuffer
        );
        return res.send(response);
      }
    } catch (innerErr) {
      console.error("💥 Failed to send error response:", innerErr);
    }

    return res.status(500).send("Failed");
  }
};


// ============================================
// HANDLE FLOW COMPLETION (nfm_reply)
// ============================================

const handlePobFlowCompletion = async (from, flowToken, responseData) => {
  console.log("🎉 POB Flow completed:", flowToken, "Data:", responseData);

  try {
    // After successful sign-in, send menu
    if (flowToken.startsWith("SignInPOB")) {
      console.log("📋 Sign-in completed, sending menu");

      // Extract phone from flow token
      const phoneNumber = flowToken.split("_")[1];

      // Find the MR session
      const mrSession = Object.values(globalMrSignInStore).find(
        session => session.phoneNumber === phoneNumber
      );

      if (mrSession && mrSession.mrId) {
        console.log("✅ Found MR session, mrId:", mrSession.mrId);
        await sendMenuOptions(from);
      } else {
        console.log("⚠️ No MR session found");
        await sendWhatsAppMessage(from, "Session expired. Please sign in again with #wazzuppobdemo");
      }
    }

    // After chemist added
    if (flowToken.startsWith("AddChemist")) {
      console.log("✅ Chemist added successfully");
      await sendWhatsAppMessage(from, "✅ Chemist added successfully! You can now add POB entries.");
      await sendMenuOptions(from);
    }

    // After POB form submitted
    if (flowToken.startsWith("AddPobForm")) {
      console.log("✅ POB form submitted successfully");
      await sendWhatsAppMessage(from, "✅ POB entry added successfully!");
      await sendMenuOptions(from);
    }

  } catch (error) {
    console.error("💥 Error in handlePobFlowCompletion:", error);
    await sendWhatsAppMessage(from, "❌ Something went wrong. Please try again.");
  }
};

// ============================================
// SEND POB SIGN-IN FLOW
// ============================================
const sendPobSignInFlow = async (recipientPhoneNumber) => {
   
     if (hasSentFlowRecently(recipientPhoneNumber, 'SignIn')) {
    console.log("⏭️ Skipping - SignIn flow already sent recently");
    return;
  }	
	
  const FLOW_ID = "2566553020391353";
  const flowToken = `SignInPOB_${recipientPhoneNumber}`;

  const messagePayload = {
    messaging_product: "whatsapp",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",
      body: {
        text: "Welcome to POB Management. Please sign in to continue.",
      },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: FLOW_ID,
          flow_cta: "Sign In",
          flow_token: flowToken,
          flow_action: "navigate",
        },
      },
    },
  };

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v22.0/${process.env.PHONE_ID}/messages`,
      messagePayload,
      {
        headers: {
          Authorization: `Bearer ${process.env.SYSTEMTOKEN}`,
          "Content-Type": "application/json",
        },
      }
    );

    console.log("✅ POB Sign-In Flow sent successfully");
     markFlowAsSent(recipientPhoneNumber, 'SignIn');
    return response.data;
  } catch (error) {
    console.error("❌ Failed to send POB SignIn Flow:", error.response?.data || error.message);
    throw error;
  }
};

// ============================================
// SEND MENU OPTIONS (After Sign-In)
// ============================================
async function sendMenuOptions(to) {
  const buttons = [
    { type: "reply", reply: { id: "add_chemist", title: "Add Chemist" } },
    { type: "reply", reply: { id: "add_pob", title: "Add POB" } },
    { type: "reply", reply: { id: "view_pob", title: "Submitted POB" } }
  ];

  const message = {
    messaging_product: "whatsapp",
    to,
    type: "interactive",
    interactive: {
      type: "button",
      body: { text: "What would you like to do?" },
      action: { buttons }
    }
  };

  try {
    await axios.post(
      `https://graph.facebook.com/v14.0/${process.env.PHONE_ID}/messages`,
      message,
      {
        headers: {
          Authorization: `Bearer ${process.env.SYSTEMTOKEN}`,
          "Content-Type": "application/json"
        }
      }
    );
    console.log("✅ Menu options sent");
  } catch (error) {
    console.error("❌ Failed to send menu:", error.response?.data || error.message);
  }
}

/////////////////Test ////////////////////////

async function sendPOBFormLink(to, mrId) {
  const message = {
    messaging_product: "whatsapp",
    to,
    type: "interactive",
    interactive: {
      type: "cta_url",
      body: {
        text: "Fill out the POB form by clicking the button below."
      },
      action: {
        name: "cta_url",
        parameters: {
          display_text: "Open POB Form",
          url: `https://febutazchampions.digilateral.com/pob-form.html?mrId=${mrId}`
        }
      }
    }
  };

  try {
    await axios.post(
      `https://graph.facebook.com/v14.0/${process.env.PHONE_ID}/messages`,
      message,
      {
        headers: {
          Authorization: `Bearer ${process.env.SYSTEMTOKEN}`,
          "Content-Type": "application/json"
        }
      }
    );
    console.log("✅ POB form link sent");
  } catch (error) {
    console.error("❌ Failed to send link:", error.response?.data || error.message);
  }
}

// ============================================
// ADD CHEMIST FLOW
// ============================================

const createAddChemist = async (req, res) => {
console.log("calling chemist!!!!");
  try {
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(
      req.body,
      PRIVATE_KEY
    );

    const { version, action, flow_token, data } = decryptedBody;

    console.log("📥 Received action:", action);
    console.log("📥 Flow token:", flow_token);
    console.log("📥 Data:", data);

    // Ping handler
    if (action === "ping") {
      const response = encryptResponse(
        { version, data: { status: "active" } },
        aesKeyBuffer,
        initialVectorBuffer
      );
      return res.send(response);
    }

    // INIT handler - 🔥 USE startsWith()
    if (flow_token && flow_token.startsWith("AddChemist") && action === "INIT") {
      const response = encryptResponse(
        { version, screen: "CHEMIST_FORM", data: {} },
        aesKeyBuffer,
        initialVectorBuffer
      );
      return res.send(response);
    }

    // Process chemist form submission - 🔥 USE startsWith()
    if (flow_token && flow_token.startsWith("AddChemist") && action === "data_exchange") {
      const {
        ChemistShopName,
        DrugLicenceNo,
        location,
        pincode,
        contactPerson,
        MobContactPerson,
        pobModestatus,
      } = data || {};

      console.log("📝 Chemist form data:", {
        ChemistShopName,
        DrugLicenceNo,
        location,
        pincode,
        contactPerson,
        MobContactPerson,
        pobModestatus,
      });

      // 🔥 Extract MR ID from flow_token
      const mrId = flow_token.split("_")[1]; // "AddChemist_90012607" -> "90012607"
      console.log("📋 Extracted MR ID:", mrId);

      if (!mrId) {
        console.log("❌ MR ID not found in flow_token");
        const response = encryptResponse(
          {
            version,
            screen: "ERROR_SCREEN",
            data: {},
          },
          aesKeyBuffer,
          initialVectorBuffer
        );
        return res.send(response);
      }

      // Call the API to create chemist form
      try {
        console.log("🌐 Calling create chemist API...");
        const apiRes = await axios.post(
          `https://respicare.digilateral.com/api/mr/createNewForm/${mrId}`,
          {
            ChemistShopName,
            DrugLicenceNo,
            location,
            pincode,
            contactPerson,
            MobContactPerson,
            pobModestatus,
          }
        );

        console.log("✅ API Response:", apiRes.data);

        if (apiRes.data && apiRes.data.success) {
          const response = encryptResponse(
            {
              version,
              screen: "SUCCESS_SCREEN",
              data: {
                extension_message_response: {
                  params: {
                    flow_token: flow_token,
                  },
                },
              },
            },
            aesKeyBuffer,
            initialVectorBuffer
          );
          return res.send(response);
        } else {
          console.log("❌ Failed - API returned success=false");
          const response = encryptResponse(
            {
              version,
              screen: "ERROR_SCREEN",
              data: {},
            },
            aesKeyBuffer,
            initialVectorBuffer
          );
          return res.send(response);
        }
      } catch (apiError) {
        console.error(
          "❌ API Error:",
          apiError.response?.data || apiError.message
        );
        const response = encryptResponse(
          {
            version,
            screen: "ERROR_SCREEN",
            data: {},
          },
          aesKeyBuffer,
          initialVectorBuffer
        );
        return res.send(response);
      }
    }

    // Unknown/unsupported action
    console.log("⚠️ Unknown action or flow_token");
    const response = encryptResponse(
      { version, screen: "ERROR_SCREEN", data: {} },
      aesKeyBuffer,
      initialVectorBuffer
    );
    return res.send(response);
  } catch (err) {
    console.error("💥 Add Chemist error:", err);

    try {
      if (req.body && PRIVATE_KEY) {
        const { aesKeyBuffer, initialVectorBuffer } = decryptRequest(
          req.body,
          PRIVATE_KEY
        );
        const response = encryptResponse(
          { version: "3.0", screen: "ERROR_SCREEN", data: {} },
          aesKeyBuffer,
          initialVectorBuffer
        );
        return res.send(response);
      }
    } catch (innerErr) {
      console.error("💥 Failed to send error response:", innerErr);
    }

    return res.status(500).send("Failed");
  }
};


const sendAddChemistFlow = async (recipientPhoneNumber, mrId) => {
  
    if (hasSentFlowRecently(recipientPhoneNumber, 'AddChemist')) {
    console.log("⏭️ Skipping - AddChemist flow already sent recently");
    return;
  }
  
  const FLOW_ID = "828563052908943"; // Replace with actual Flow ID
  const flowToken = `AddChemist_${mrId}`; // Include MR ID

  const messagePayload = {
    messaging_product: "whatsapp",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",
      body: {
        text: "Add a new chemist to your list.",
      },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: FLOW_ID,
          flow_cta: "Add Chemist",
          flow_token: flowToken,
          flow_action: "navigate",
        },
      },
    },
  };

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v22.0/${process.env.PHONE_ID}/messages`,
      messagePayload,
      {
        headers: {
          Authorization: `Bearer ${process.env.SYSTEMTOKEN}`,
          "Content-Type": "application/json",
        },
      }
    );

    console.log("✅ Add Chemist Flow sent successfully");
    markFlowAsSent(recipientPhoneNumber, 'AddChemist');
    return response.data;
  } catch (error) {
    console.error("❌ Failed to send Add Chemist Flow:", error.response?.data || error.message);
    throw error;
  }
};


// ============================================
// ADD POB FORM FLOW HANDLER
// ============================================

const createAddPobForm = async (req, res) => {
  try {
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(
      req.body,
      PRIVATE_KEY
    );
    const { version, action, flow_token, data } = decryptedBody;

    // ping: health check
    if (action === "ping") {
      const response = encryptResponse(
        { version, data: { status: "active" } },
        aesKeyBuffer,
        initialVectorBuffer
      );
      return res.send(response);
    }

    // INIT: Load brands only
    if (flow_token && flow_token.startsWith("AddPobForm") && action === "INIT") {
      try {
        const mrId = flow_token.split("_")[1];

        const brandResponse = await axios.get(
          `https://respicare.digilateral.com/api/mr/getAllBrandNames/${mrId}`
        );

        const brands = Array.isArray(brandResponse.data) ? brandResponse.data : [];
        const brand_options = brands
          .map(b => {
            const name = b?.BrandName ?? "";
            const id = String(name).trim();
            if (!id) return null;
            return { id, title: id };
          })
          .filter(Boolean);

        const payload = {
          version,
          screen: "POB_FORM",
          data: {
            show_chemist_dropdown: false,
            chemist_options: [],
            brand_options
          }
        };

        const response = encryptResponse(payload, aesKeyBuffer, initialVectorBuffer);
        return res.send(response);
      } catch (apiError) {
        const response = encryptResponse(
          { version, screen: "ERROR_SCREEN", data: {} },
          aesKeyBuffer,
          initialVectorBuffer
        );
        return res.send(response);
      }
    }

    // Handle data_exchange actions
    if (flow_token && flow_token.startsWith("AddPobForm") && action === "data_exchange") {
      const formData = data;
      const mrId = flow_token.split("_")[1];

      console.log("📥 Received data_exchange:", JSON.stringify(formData, null, 2));

      // Action 1: Load chemists based on date range (has fromDate/toDate, no submitAction)
      if (formData.fromDate && formData.toDate && !formData.submitAction) {
        console.log("📅 Loading chemists for date range:", formData.fromDate, "to", formData.toDate);

        try {
          const chemistResponse = await axios.get(
            `https://respicare.digilateral.com/api/mr/getChemistByDateRange/${mrId}`,
            {
              params: {
                fromDate: formData.fromDate,
                toDate: formData.toDate
              }
            }
          );

          const chemists = Array.isArray(chemistResponse.data) ? chemistResponse.data : [];
          console.log("✅ Loaded", chemists.length, "chemists");

          const chemist_options = chemists
            .map(c => {
              const name = c?.ChemistShopName ?? "";
              const loc = c?.Location ?? "";
              const id = String(name).trim();
              if (!id) return null;
              const title = loc ? `${id} - ${String(loc).trim()}` : id;
              return { id, title };
            })
            .filter(Boolean);

          // Get brands again
          const brandResponse = await axios.get(
            `https://respicare.digilateral.com/api/mr/getAllBrandNames/${mrId}`
          );

          const brands = Array.isArray(brandResponse.data) ? brandResponse.data : [];
          const brand_options = brands
            .map(b => {
              const name = b?.BrandName ?? "";
              const id = String(name).trim();
              if (!id) return null;
              return { id, title: id };
            })
            .filter(Boolean);

          const response = encryptResponse(
            {
              version,
              screen: "POB_FORM",
              data: {
                show_chemist_dropdown: true,
                chemist_options,
                brand_options
              }
            },
            aesKeyBuffer,
            initialVectorBuffer
          );
          return res.send(response);

        } catch (apiError) {
          console.error("❌ Error loading chemists:", apiError.response?.data || apiError.message);
          const response = encryptResponse(
            { version, screen: "ERROR_SCREEN", data: {} },
            aesKeyBuffer,
            initialVectorBuffer
          );
          return res.send(response);
        }
      }

      // Action 2: Submit POB form (has submitAction)
      if (formData.submitAction === "true") {
        console.log("📤 Submitting POB form for MR:", mrId);
        console.log("📝 Form data:", formData);

        try {
          // Handle invoice image from WhatsApp Flow
          let imageBuffer = null;
          let originalFileName = 'invoice.jpg';

          if (formData.invoiceImage && Array.isArray(formData.invoiceImage) && formData.invoiceImage.length > 0) {
            const imageData = formData.invoiceImage[0];
            console.log("📸 Downloading image from WhatsApp CDN:", imageData.cdn_url);

            try {
              const imageResponse = await axios.get(imageData.cdn_url, {
                responseType: 'arraybuffer',
                headers: {
                  'Authorization': `Bearer ${process.env.SYSTEMTOKEN}`
                }
              });

              imageBuffer = Buffer.from(imageResponse.data);
              originalFileName = imageData.file_name || 'invoice.jpg';
              console.log("✅ Image downloaded, size:", imageBuffer.length, "bytes");

            } catch (downloadError) {
              console.error("❌ Failed to download image:", downloadError.message);
              const response = encryptResponse(
                { version, screen: "ERROR_SCREEN", data: {} },
                aesKeyBuffer,
                initialVectorBuffer
              );
              return res.send(response);
            }
          }

          // Create FormData for API
          const FormData = require('form-data');
          const apiFormData = new FormData();

          apiFormData.append('chemistName', formData.chemistName || '');
          apiFormData.append('purchaseDate', formData.purchaseDate || '');
          apiFormData.append('pobModestatus', 'Submitted');

          if (imageBuffer) {
            apiFormData.append('invoiceImage', imageBuffer, {
              filename: originalFileName,
              contentType: 'image/jpeg'
            });
          }

          if (formData.brandName) {
            apiFormData.append('brandName', formData.brandName);
            apiFormData.append('rows[0].brandName', formData.brandName);
          }
          if (formData.quantity) {
            apiFormData.append('quantity', formData.quantity);
            apiFormData.append('rows[0].quantity', formData.quantity);
          }
          if (formData.totalPobValue) {
            apiFormData.append('totalPobValue', formData.totalPobValue);
            apiFormData.append('rows[0].totalPobValue', formData.totalPobValue);
          }

          console.log("🌐 Calling Respicare API...");

          const apiRes = await axios.post(
            `https://respicare.digilateral.com/api/mr/createNewPobForm/${mrId}`,
            apiFormData,
            {
              headers: {
                ...apiFormData.getHeaders()
              }
            }
          );

          console.log("✅ POB form submitted successfully:", apiRes.data);

          const response = encryptResponse(
            { version, screen: "SUCCESS_SCREEN", data: {} },
            aesKeyBuffer,
            initialVectorBuffer
          );
          return res.send(response);

        } catch (apiError) {
          console.error("❌ POB submission error:", apiError.response?.data || apiError.message);
          const response = encryptResponse(
            { version, screen: "ERROR_SCREEN", data: {} },
            aesKeyBuffer,
            initialVectorBuffer
          );
          return res.send(response);
        }
      }

      // Unknown data_exchange type
      console.log("⚠️ Unknown data_exchange type - formData:", formData);
      const response = encryptResponse(
        { version, screen: "ERROR_SCREEN", data: {} },
        aesKeyBuffer,
        initialVectorBuffer
      );
      return res.send(response);
    }

    // Unknown action
    console.log("⚠️ Unknown action:", action);
    const response = encryptResponse(
      { version, screen: "ERROR_SCREEN", data: {} },
      aesKeyBuffer,
      initialVectorBuffer
    );
    return res.send(response);
  } catch (err) {
    console.error("💥 createAddPobForm error:", err);
    return res.status(500).send("Failed");
  }
};


// ============================================
// SEND ADD POB FORM FLOW
// ============================================

const sendAddPobFormFlow = async (recipientPhoneNumber, mrId) => {
  console.log("Jaa raha hai");
  const FLOW_ID = "2276179229511321";
  const flowToken = `AddPobForm_${mrId}`;
  const messagePayload = {
    messaging_product: "whatsapp",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",
      body: { text: "Add a new POB entry. Fill in the purchase details below." },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: FLOW_ID,
          flow_cta: "Add POB Entry",
          flow_token: flowToken,
          flow_action: "data_exchange"  // ← Changed from "data_exchange"
        },
      },
    },
  };
  const response = await axios.post(
    `https://graph.facebook.com/v22.0/${process.env.PHONE_ID}/messages`,
    messagePayload,
    {
      headers: {
        Authorization: `Bearer ${process.env.SYSTEMTOKEN}`,
        "Content-Type": "application/json",
      },
    }
  );
  return response.data;
};

// ============================================
// SEND POB LIST
// ============================================

const createViewPobList = async (req, res) => {
  console.log("🔵 Getting POB lists!!!");

  try {
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(req.body, PRIVATE_KEY);
    const { version, action, flow_token } = decryptedBody;

    console.log("📋 Action:", action, "| Token:", flow_token);

    // Health check
    if (action === "ping") {
      const response = encryptResponse({ version, data: { status: "active" } }, aesKeyBuffer, initialVectorBuffer);
      return res.send(response);
    }

    // INIT: build list payload
    if (flow_token && flow_token.startsWith("ViewPobList_") && action === "INIT") {
      const mrId = flow_token.split("_")[1];
      console.log("🔑 MR ID:", mrId);

      try {
        // Make API call
        const apiUrl = `https://respicare.digilateral.com/api/mr/getSubmittedDataPobForm/${mrId}`;
        console.log("🌐 Calling API:", apiUrl);

        const pobResponse = await axios.get(apiUrl);

        console.log("✅ API Status:", pobResponse.status);
        console.log("📦 Raw API Response:", JSON.stringify(pobResponse.data, null, 2));

        // Extract data - handle different response structures
        let pobData = [];

        if (Array.isArray(pobResponse.data)) {
          pobData = pobResponse.data;
          console.log("✅ Data is array, length:", pobData.length);
        } else if (pobResponse.data?.data && Array.isArray(pobResponse.data.data)) {
          pobData = pobResponse.data.data;
          console.log("✅ Data in .data property, length:", pobData.length);
        } else if (pobResponse.data?.success && Array.isArray(pobResponse.data?.data)) {
          pobData = pobResponse.data.data;
          console.log("✅ Data in success response, length:", pobData.length);
        } else {
          console.log("⚠️ Unexpected response structure:", typeof pobResponse.data);
          console.log("⚠️ Response keys:", Object.keys(pobResponse.data || {}));
        }

        console.log("📊 Total POB entries found:", pobData.length);

        if (pobData.length > 0) {
          console.log("📄 First entry sample:", JSON.stringify(pobData[0], null, 2));
        }

        // Calculate total value
        const totalValueNum = pobData.reduce((sum, item) => {
          const val = parseFloat(item?.totalPobValue || 0);
          return sum + (isFinite(val) ? val : 0);
        }, 0);

        console.log("💰 Total value calculated:", totalValueNum);

        // Build entries text
        const displayEntries = pobData.slice(0, 10);
        const entriesText = displayEntries.map((item, idx) => {
          const chemist = String(item?.chemistName || "N/A").trim();
          const brand = String(item?.brandName || "N/A").trim();
          const qty = String(item?.quantity || "0").trim();
          const amountNum = parseFloat(item?.totalPobValue || 0);
          const amount = isFinite(amountNum) ? amountNum.toLocaleString("en-IN") : "0";
          const date = String(item?.purchaseDate || item?.DateOfCreation || "N/A").trim();

          return `${idx + 1}. ${chemist}\n   Brand: ${brand}\n   Qty: ${qty} | Amount: ₹${amount}\n   Date: ${date}`;
        }).join("\n\n");

        console.log("📝 Formatted entries text length:", entriesText.length);

        const responsePayload = {
          version,
          screen: "POB_LIST",
          data: {
            total_count: String(pobData.length),
            total_value: `₹${totalValueNum.toLocaleString("en-IN")}`,
            entries_text: entriesText || "No entries found"
          }
        };

        console.log("📤 Sending response payload:", JSON.stringify(responsePayload, null, 2));

        const response = encryptResponse(responsePayload, aesKeyBuffer, initialVectorBuffer);

        console.log("🔐 Encrypted response created:", {
          hasEncryptedKey: !!response?.encrypted_aes_key,
          flowDataLen: response?.encrypted_flow_data?.length || 0
        });

        return res.send(response);

      } catch (apiError) {
        console.error("❌ API Error:", apiError.message);
        console.error("❌ API Response:", apiError.response?.data);
        console.error("❌ API Status:", apiError.response?.status);

        const response = encryptResponse(
          {
            version,
            screen: "POB_LIST",
            data: {
              total_count: "0",
              total_value: "₹0",
              entries_text: "❌ Failed to load POB data. Please try again.\n\nError: " + (apiError.message || "Unknown error")
            }
          },
          aesKeyBuffer,
          initialVectorBuffer
        );
        return res.send(response);
      }
    }

    // Unknown action or token
    console.log("⚠️ Unknown action or token");
    const response = encryptResponse(
      {
        version,
        screen: "POB_LIST",
        data: {
          total_count: "0",
          total_value: "₹0",
          entries_text: "Invalid request"
        }
      },
      aesKeyBuffer,
      initialVectorBuffer
    );
    return res.send(response);

  } catch (err) {
    console.error("💥 createViewPobList error:", err);
    return res.status(500).send("Failed");
  }
};


// Send POB list flow

const sendViewPobListFlow = async (recipientPhoneNumber, mrId) => {
  const FLOW_ID = "2599475697114174"; // ensure correct id from Meta
  const flowToken = `ViewPobList_${mrId}`;

  const messagePayload = {
    messaging_product: "whatsapp",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",
      body: { text: "View your POB entries below." },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: FLOW_ID,
          flow_cta: "View POB List",
          flow_token: flowToken,
          flow_action: "data_exchange"
        }
      }
    }
  };

  const response = await axios.post(
    `https://graph.facebook.com/v22.0/${process.env.PHONE_ID}/messages`,
    messagePayload,
    { headers: { Authorization: `Bearer ${process.env.SYSTEMTOKEN}`, "Content-Type": "application/json" } }
  );
  return response.data;
};


// ============================================
// EXPORTS
// ============================================
module.exports = {
  handle,
  createPobSignIn,
  createAddPobForm,
  createAddChemist,
  handlePobFlowCompletion,
  sendPobSignInFlow,
  sendMenuOptions,
  sendAddChemistFlow,
  sendAddPobFormFlow,
  globalMrSignInStore,
  generateToken,
  validateToken,
  pobFormTokens,
  createViewPobList,
  sendViewPobListFlow,
  sendPOBFormLink
};
