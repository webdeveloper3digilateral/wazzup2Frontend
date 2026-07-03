const AdminModel = require("../Models/AdminModel");
const UserModel = require("../Models/UsersModel");
const Whatsapp = require("../Models/whatsappDataModel");
const TemplateModel = require("../Models/TemplateModel");
const FlowModel = require("../Models/FlowModel");
const ChatSession = require("../Models/ChatSesssion");
const QuestionModel = require("../Models/QuestionsModel");
const Session = require("../Models/QuestionSession");
const IcreateModel = require("../Models/IcreateImageModel");
const exec1 = require("util").promisify(require("child_process").exec);
const FlowSessionModel = require("../Models/FlowSessionModel");
const MrModel = require("../Models/MrModel");
const UserSessionModel = require("../Models/UserSessionModel.js");
const mongoose = require("mongoose");
const VideoAccess = require("../Models/VideoAccess.js");
const DoctorConsent = require("../Models/DoctorConsent.js");
const DiwaliGreeting = require("../Models/DiwaliGreeting.js");
const iCreateVideoLog = require("../Models/iCreateVideoLog.js");
const QRCode = require("qrcode");
const sharp = require("sharp");
const { getModels } = require("../config/multidb");
const socket = require("../WebSocket");
const fs = require("fs");
const path = require("path");
const FormData = require("form-data");
const { v4: uuidv4 } = require("uuid");
const { timeStamp } = require("console");
const manageScaling = require("../start");
const token = process.env.TOKEN;
const PRIVATE_KEY = process.env.PRIVATE_KEY;
const getPrivateKey = (mode) =>
  mode === "company"
    ? process.env.COMPANY_PRIVATE_KEY
    : process.env.PRIVATE_KEY;
const BASEURL = process.env.BASE_URL;
const mytoken = process.env.MYTOKEN;
const systemToken = process.env.SYSTEMTOKEN;
const WABA_ID = process.env.WABA_ID;
const PHONE_ID = process.env.PHONE_ID;
const API_KEY = process.env.API_KEY;
const XLSX = require("xlsx");
const axios = require("axios");
const xlsx = require("xlsx");
const CampaignModel = require("../Models/CampaignModel");
const ReplyModel = require("../Models/ReplyMessageModel");
const BlockModel = require("../Models/BlockNumModel");
const cron = require("node-cron").default;
const crypto = require("crypto");
const {
  getFlowState,
  updateFlowState,
  isActionAllowed,
  resetFlowState,
  initFlowState,
} = require("./flowStateManager");

const WazzupPobController = require("./WazzupPobController");

const iCreateVideo = require("./iCreateVideo");
const { cacheFetch, makeCacheKey, cache } = require("../Bucket/cache");
// const { GRAPH_API, DEMO_LINK_API } = require("../config/httpEndpoints");

//lesion
//const CONSENT_TEXT = "i consent to store my number";

const CONSENT_TEXT = "start lesiometer demo";
const normalizeText = (text = "") =>
  text.toLowerCase().replace(/\s+/g, " ").trim();
//lesion

const createAdmin = async (req, res) => {
  try {
    const { AdminId, AdminName, role, CompanyName, Password } = req.body;
    if (!AdminId || !AdminName || !role || !CompanyName) {
      return res.status(404).json({
        success: false,
        message: "Please fill all the details",
      });
    }
    const AdminExists = await AdminModel.findOne({ AdminName: AdminName });

    if (AdminExists) {
      return res.status(403).json({
        success: false,
        message: "Admin Already Registered",
      });
    }
    const AdminData = await AdminModel.create({
      AdminId,
      AdminName,
      role,
      CompanyName,
      Password,
    });
    await AdminData.save();
    return res.status(200).json({
      success: true,
      message: "Admin Created Success",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const adminLogin = async (req, res) => {
  try {
    const { AdminId, Password } = req.body;
    if (!AdminId || !Password) {
      return res.status(404).json({
        success: false,
        message: "Please Fill all the Data",
      });
    }
    const checkAdmin = await AdminModel.findOne({ AdminId: AdminId });
    if (checkAdmin && checkAdmin.Password === Password) {
      return res.status(200).json({
        success: true,
        message: "Login Success",
        data: {
          _id: checkAdmin._id, // ← Return ObjectId
          AdminId: checkAdmin.AdminId,
          AdminName: checkAdmin.AdminName,
          role: checkAdmin.role,
          CompanyName: checkAdmin.CompanyName,
        },
      });
    } else {
      return res.status(405).json({
        success: false,
        message: "Invalid Credentials",
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const getAllUserData = async (req, res) => {
  try {
    const adminId = req.params.adminId; // This is now ObjectId string
    const dbType = req.query.dbType === "company" ? "company" : "demo";

    // 🔥 Use _id instead of AdminId
    const AdminExists = await AdminModel.findById(adminId);
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    const { UserModel } = getModels(dbType);
    const allUsers = await UserModel.find({});

    return res.status(200).json({
      success: true,
      message: "Data Fetch Success",
      data: allUsers,
      dbType,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const GetAllUsersNo = async (req, res) => {
  try {
    const Id = req.params.adminId;
    const dbType = req.query.dbType;
    const {
      page = 1,
      limit = 20,
      search,
      lessThan24,
      repliedChats,
      tagsPresent,
      unread,
    } = req.query;

    const skip = (page - 1) * limit;
    const { Whatsapp, DoctorConsent, MrModel } = getModels(dbType);
    console.log({
  Whatsapp: !!Whatsapp,
  DoctorConsent: !!DoctorConsent,
  MrModel: !!MrModel,
});
    // 🔥 Use findById for ObjectId
    const AdminExists = await AdminModel.findById(Id);

    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

const excludedNumber = "919820770814";

const sevenDaysAgo = Math.floor((Date.now() - 24 * 60 * 60 * 1000) / 1000);

const query = {
  From: { $ne: excludedNumber },
};

// Apply GroupName filter only for demo DB
if (dbType === "demo") {
  query["GroupName.0"] = { $exists: true };
}

console.log(query);

if (search) {
  const searchRegex = new RegExp(search, "i");

      query.$or = [
        { profile: searchRegex },
        { From: searchRegex },
        { Name: searchRegex },
        { tags: { $elemMatch: { $regex: searchRegex } } },

        // Search message body
        { "Messages.body": searchRegex },
      ];
    }
    console.log("SEARCH QUERY:");
    console.log(JSON.stringify(query, null, 2));
    if (lessThan24 === "true") {
      const twentyFourHoursAgo = Math.floor(
        (Date.now() - 24 * 60 * 60 * 1000) / 1000,
      );

      query.lastTimeStamp = {
        $gte: twentyFourHoursAgo,
      };
    }

    if (repliedChats === "true") {
      query["Messages.userType"] = "User";
    }

    if (tagsPresent === "true") {
      query.tags = {
        $exists: true,
        $not: { $size: 0 },
      };
    }

    if (unread === "true") {
      query.adminReadLast = false;
    }
    console.log("Query:", query);

    const totalWhatsappDocs = await Whatsapp.countDocuments({});
    console.log("All Contacts:", totalWhatsappDocs);

    const filteredDocs = await Whatsapp.countDocuments(query);
    console.log("Filtered Contacts:", filteredDocs);
    console.log("Query:", JSON.stringify(query, null, 2));
console.log(
  "Matching docs:",
  await Whatsapp.countDocuments(query)
);
    const [data, total, unreadCount] = await Promise.all([
      Whatsapp.find(query)
        .select(
          "From _id profile lastTimeStamp adminReadLast msgCount tags Name GroupName CompanyName Designation",
        )
        .sort({ lastTimeStamp: -1 })
        .skip(skip)
        .limit(Number(limit))
        .lean(),

      Whatsapp.countDocuments(query),

      Whatsapp.countDocuments({
        adminReadLast: false,
        lastTimeStamp: { $gte: sevenDaysAgo },
      }),
    ]);
console.log(data.slice(0, 5));



const phoneNumbers = data.map(item => item.From);

// Doctors
const consentData = await DoctorConsent.find({
  phoneNumber: { $in: phoneNumbers }
})
.select("phoneNumber doctorName")
.lean();

// MRs
const mrData = await MrModel.find({
  PhoneNo: { $in: phoneNumbers }
})
.select("PhoneNo MrName")
.lean();

const doctorMap = {};
consentData.forEach(item => {
  doctorMap[item.phoneNumber] = item.doctorName;
});

const mrMap = {};
mrData.forEach(item => {
  mrMap[item.PhoneNo] = item.MrName;
});

data.forEach(item => {
  item.doctorName = doctorMap[item.From] || null;
  item.mrName = mrMap[item.From] || null;

  // Make companyName consistent for the frontend
  item.companyName = item.CompanyName || null;
  item.designation = item.Designation || null;
});
    return res.status(200).json({
      success: true,
      dbType,
      data,
      total,
      currentPage: Number(page),
      totalPages: Math.ceil(total / limit),
      message: "Numbers Fetch Success",
      unreadCount,
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
  const dbType = req.query.dbType;

  console.log("================================");
  console.log("DB TYPE:", dbType);

  const { Whatsapp } = getModels(dbType);

  console.log("Model DB:", Whatsapp.db.name);

  const count = await Whatsapp.countDocuments();
  console.log("Whatsapp Count:", count);
  console.log("================================");
};

const getEachUserMessages = async (req, res) => {
  try {
    const io = socket.getIo();

    const { adminId, msgId } = req.params;
    const { dbType = "demo" } = req.query;

    cache.delByPrefix(
      `GetAllUsersNo|adminId=${adminId}|dbType=${dbType}|`
    );

    const { Whatsapp, MrModel } = getModels(dbType);

    const AdminExists = await AdminModel.findById(adminId);
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    const sevenDaysAgo = Math.floor(
      (Date.now() - 7 * 24 * 60 * 60 * 1000) / 1000
    );

    // Update read state
    await Whatsapp.updateOne(
      { _id: msgId },
      {
        $set: {
          adminReadLast: true,
          msgCount: [],
        },
      }
    );

    // Fetch only last 7 days of messages
    const docs = await Whatsapp.aggregate([
      {
        $match: {
          _id: new mongoose.Types.ObjectId(msgId),
        },
      },
      {
        $project: {
          From: 1,
          To: 1,
          profile: 1,
          lastTimeStamp: 1,
          adminReadLast: 1,
          tags: 1,
          Name: 1,
          CompanyName: 1,
          Designation: 1,
          PersonalEmail: 1,
          CompanyEmail: 1,
          GroupName: 1,
          CampaignDetails: 1,

          Messages: {
            $filter: {
              input: "$Messages",
              as: "msg",
              cond: {
  $gte: [
    {
      $convert: {
        input: "$$msg.timestamp",
        to: "long",
        onError: 0,
        onNull: 0,
      },
    },
    sevenDaysAgo,
  ],
}
            },
          },
        },
      },
    ]);

    if (!docs.length) {
      return res.status(404).json({
        success: false,
        message: "Chat Not Found",
      });
    }

    const whatsappData = docs[0];

    // Build status map
    const statusMap = new Map();

    (whatsappData.CampaignDetails || []).forEach((campaign) => {
      if (campaign.statusId) {
        statusMap.set(campaign.statusId, campaign.status);
      }
    });

    whatsappData.Messages = (whatsappData.Messages || []).map((msg) => ({
      ...msg,
      status: statusMap.get(msg.statusId) ?? msg.status,
    }));

    // MR Details
    let mrDetails = null;

    if (whatsappData.From) {
      const cleanPhone = whatsappData.From.replace(/^91/, "");

      mrDetails =
        (await MrModel.findOne({
          PhoneNo: { $regex: cleanPhone + "$" },
        })) ||
        (await MrModel.findOne({
          PhoneNo: cleanPhone,
        })) ||
        (await MrModel.findOne({
          PhoneNo: "91" + cleanPhone,
        }));
    }

    const enrichedData = {
      ...whatsappData,
      MrId: mrDetails?.MrId || "",
      MrName: mrDetails?.MrName || "",
      HQ: mrDetails?.HQ || "",
      Region: mrDetails?.Region || "",
      CompanyName: mrDetails?.CompanyName || "",
      Designation: mrDetails?.Designation || "",
    };

    io.to(dbType).emit("UpdateRead", {
      dbType,
      message: enrichedData,
    });

    return res.status(200).json({
      success: true,
      message: "Fetch Success",
      data: enrichedData,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const ReplyToMessages = async (req, res) => {
  try {
    const io = socket.getIo();
    const adminId = req.params.adminId;
    const dbType = req.body.dbType || req.query.dbType;

    // 🔒 BLOCK ADMIN REPLIES IN COMPANY DB
    if (dbType === "company") {
      return res.status(403).json({
        success: false,
        message: "Reply disabled for company database (demo only)",
      });
    }

    const { Whatsapp } = getModels(dbType);

    // 🔥 Use findById
    const AdminExists = await AdminModel.findById(adminId);
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    // Send message to WhatsApp
    const response = await axios({
      url: `https://graph.facebook.com/v22.0/${PHONE_ID}/messages`,
      method: "post",
      headers: {
        Authorization: `Bearer ${systemToken}`,
        "Content-Type": "application/json",
      },
      data: JSON.stringify({
        messaging_product: "whatsapp",
        to: req.body.to,
        type: "text",
        text: {
          body: req.body.message,
        },
      }),
    });

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const whatsappMessageId = response?.data?.messages[0]?.id;

    const newMessage = {
      timestamp: timestamp,
      msgType: "text",
      body: req.body.message,
      id: whatsappMessageId,
      userType: "Admin",
      statusId: whatsappMessageId,
      status: "sent",
      messageCategory: null,
      conversationOrigin: null,
      isBillable: null,
      conversationId: null,
      pricingModel: null,
      isFreeMessage: null,
      messageCharge: 0,
      pricingUpdated: false,
    };

    let existingDoc = await Whatsapp.findOne({ From: req.body.to });

    if (existingDoc) {
      existingDoc.lastTimeStamp = timestamp;
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();

    console.log("========== SOCKET TEST ==========");
console.log("ReplyToMessages called");
console.log("dbType:", dbType);
console.log("Room exists:", io.sockets.adapter.rooms.get(dbType));

io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});

console.log("UpdateMsg emitted");

io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});

console.log("StatusChange emitted");
console.log("================================");
      // Prevent webhook from re-processing this outbound message
      try {
        if (typeof global !== "undefined" && whatsappMessageId) {
          if (!global.processedMessages) global.processedMessages = new Set();
          global.processedMessages.add(whatsappMessageId);
        }
      } catch (e) {
        console.warn("Failed to mark message as processed:", e.message);
      }
    } else {
      const data = await Whatsapp.create({
        From: req.body.to,
        To: PHONE_ID,
        Messages: [newMessage],
        lastTimeStamp: timestamp,
        msgCount: [newMessage],
      });
    io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});

io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
      // Prevent webhook from re-processing this outbound message
      try {
        if (typeof global !== "undefined" && whatsappMessageId) {
          if (!global.processedMessages) global.processedMessages = new Set();
          global.processedMessages.add(whatsappMessageId);
        }
      } catch (e) {
        console.warn("Failed to mark message as processed:", e.message);
      }
    }

    return res.status(200).json({
      success: true,
      message: "Message Sent Success",
      messageId: whatsappMessageId,
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

async function sendWhatsAppButtonsWithFooter(to, bodyText, buttons) {
  const response = await axios.post(
    `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
    {
      messaging_product: "whatsapp",
      to,
      type: "interactive",
      interactive: {
        type: "button",
        body: { text: bodyText },
        action: { buttons },
        footer: {
          text: "_Digital Solutions for Pharma Marketeers_",
        },
      },
    },
    {
      headers: { Authorization: `Bearer ${systemToken}` },
    },
  );
  return response?.data?.messages[0]?.id;
}

async function sendWhatsAppMessage(messages, value, text, creds = {}) {
  try {
    const { getModels } = require("../config/multidb");
    const isCompany = creds.mode === "company";
    const _phoneId = creds.PHONE_ID || process.env.PHONE_ID;
    const _token = creds.SYSTEMTOKEN || process.env.SYSTEMTOKEN;
    // 🔥 Use Whatsapp (alias) - now works with both demo and company
    const { Whatsapp } = getModels(isCompany ? "company" : "demo");

    const io = socket.getIo();
    console.log("messages object:", messages);
    console.log("messages.from:", messages?.from);
    console.log("SEND MESSAGE PARAMS");
    console.log("messages:", messages);
    console.log("value:", value);
    const payload = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: messages?.from,
      type: "text",
      text: {
        body: text,
      },
    };

    console.log("TO NUMBER:", messages?.from);
    console.log("PAYLOAD:", JSON.stringify(payload, null, 2));
    const response = await axios.post(
      `https://graph.facebook.com/v22.0/${_phoneId}/messages`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${_token}`,
          "Content-Type": "application/json",
        },
      },
    );
    console.log("VALUE OBJECT:");
    console.log(JSON.stringify(value, null, 2));

    console.log("CONTACTS:");
    console.log(value?.contacts);
    const profile = value?.contacts?.[0]?.profile?.name || "";
    const whatsappMessageId = response.data.messages[0].id;
    const timestamp = Math.floor(Date.now() / 1000).toString();

    console.log(`📤 Text message sent - ID: ${whatsappMessageId}`);

    const newMessage = {
      timestamp,
      msgType: "text",
      body: text,
      id: whatsappMessageId,
      userType: "Admin",
      statusId: whatsappMessageId,
      status: "sent",
      replyId: messages?.context?.id || "",
      messageCategory: null,
      conversationOrigin: null,
      isBillable: null,
      conversationId: null,
      pricingModel: null,
      isFreeMessage: null,
      messageCharge: 0,
      pricingUpdated: false,
    };

    let existingDoc = await Whatsapp.findOne({ From: messages?.from });

    if (existingDoc) {
      existingDoc.lastTimeStamp = timestamp;
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
   const emitDb = isCompany ? "company" : "demo";

io.to(emitDb).emit("UpdateMsg", {
    dbType: emitDb,
    data,
});

io.to(emitDb).emit("StatusChange", {
    dbType: emitDb,
    data,
});
    } else {
      const data = await Whatsapp.create({
        profile: profile,
        From: messages?.from,
        lastTimeStamp: timestamp,
        To: value?.metadata?.display_phone_number || "",
        Messages: [newMessage],
        msgCount: [newMessage],
      });
    const emitDb = isCompany ? "company" : "demo";

io.to(emitDb).emit("UpdateMsg", {
    dbType: emitDb,
    data,
});

io.to(emitDb).emit("StatusChange", {
    dbType: emitDb,
    data,
});
    }

    return response.data;
  } catch (error) {
    console.error(
      "Error sending message:",
      error.response?.data || error.message,
    );
    throw error;
  }
  console.log("SEND MESSAGE PARAMS");
  console.log("messages:", messages);
  console.log("value:", value);
}

async function sendQuestion(user, index, messages, statuses,dbType = "demo") {
  const io = socket.getIo();
  const question = await QuestionModel.findOne().skip(index).limit(1);
  if (!question) {
    return sendWhatsAppText(user, "No more questions.", messages, statuses);
  }

  if (question.Type === "Button") {
    const buttons = question.Options.map((opt) => ({
      type: "reply",
      reply: { id: opt.answer, title: opt.answer },
    }));
    const statusId = await sendWhatsAppButtons(
      user,
      `${question.QuestionName}   ⏱️${question.Timer}s   ${question.Score} Points`,
      buttons,
      messages,
      statuses,
    );
    //---------------Save Admin Response start -------------------
    console.log("Statuses_id", statuses?.id);
    let existingDoc = await Whatsapp.findOne({ From: user });
    const timestamp = messages?.timestamp;
    const userType = "Admin";

    let body = "*Interactive Button*"; // default

    const newMessage = {
      timestamp: timestamp,
      body,
      id: messages.id,
      statusId: statusId || "",
      userType,
      interactiveMsg: {
        type: "button",
        body: {
          text: `${question.QuestionName}   ⏱️${question.Timer}s   ${question.Score} Points`,
        },
        action: { buttons },
      },
    };
    if (existingDoc) {
      existingDoc.lastTimeStamp = timestamp;
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
    io.to(dbType).emit("UpdateMsg", {
      dbType,
      data,
  });
  io.to(dbType).emit("StatusChange", {
      dbType,
      data,
  });
    }
    //---------------Save Admin Response End -------------------
  } else if (question.Type === "List") {
    const rows = question.Options.map((opt) => ({
      id: opt.answer,
      title: opt.answer,
      description: "",
    }));
    const statusId = await sendWhatsAppList(
      user,
      `${question.QuestionName}   ⏱️${question.Timer}s  ${question.Score} Points`,
      rows,
      messages,
      statuses,
    );
    //---------------Save Admin Response start -------------------
    let existingDoc = await Whatsapp.findOne({ From: user });
    const timestamp = messages?.timestamp;
    const userType = "Admin";

    let body = "*Interactive List*"; // default

    const newMessage = {
      timestamp: timestamp,
      body,
      msgType: "interactive",
      id: messages.id,

      statusId: statusId || "",
      userType,
      interactiveMsg: {
        type: "list",
        body: {
          text: `${question.QuestionName}   ⏱️${question.Timer}s  ${question.Score} Points`,
        },
        action: {
          button: "Select",
          sections: [
            {
              title: "Options",
              rows,
            },
          ],
        },
      },
    };
    if (existingDoc) {
      existingDoc.lastTimeStamp = timestamp;
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
   io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    }
    //---------------Save Admin Response End -------------------
  } else if (question.Type === "Subjective") {
    // Normal text — user replies in a separate message
    const statusId = await sendWhatsAppText(
      user,
      `${question.QuestionName}   ⏱️${question.Timer}s ${question.Score} Points\n\nPlease type your answer below:`,
      messages,
      statuses,
    );
    //---------------Save Admin Response start -------------------
    let existingDoc = await Whatsapp.findOne({ From: user });
    const timestamp = messages?.timestamp;
    const userType = "Admin";

    const newMessage = {
      timestamp: timestamp,
      body: `${question.QuestionName}   ⏱️${question.Timer}s ${question.Score} Points\n\nPlease type your answer below:`,
      id: messages.id,
      statusId: statusId || "",
      userType,
    };
    if (existingDoc) {
      existingDoc.lastTimeStamp = timestamp;
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
      io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    }
    //---------------Save Admin Response End -------------------
  } else {
    const statusId = await sendWhatsAppText(
      user,
      `${question.QuestionName}   ⏱️${question.Timer}s`,
      messages,
      statuses,
      messages,
      statuses,
    );
    //---------------Save Admin Response start -------------------
    let existingDoc = await Whatsapp.findOne({ From: user });
    const timestamp = messages?.timestamp;
    const userType = "Admin";

    const newMessage = {
      timestamp: timestamp,
      body: `${question.QuestionName}   ⏱️${question.Timer}s ${question.Score} Points\n\nPlease type your answer below:`,
      id: messages.id,
      statusId: statusId || "",
      userType,
    };
    if (existingDoc) {
      existingDoc.lastTimeStamp = timestamp;
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
     io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    }
    //---------------Save Admin Response End -------------------
  }
}

// Buttons
async function sendWhatsAppButtons(
  to,
  bodyText,
  buttons,
  messages,
  statuses,
  creds = {},
) {
  console.log("BUTTON BODY:", bodyText);
  console.log("BUTTONS:", JSON.stringify(buttons, null, 2));
  let cleanPhone = messages?.from?.replace(/[^\d]/g, "");
  const { getModels } = require("../config/multidb");
  const isCompany = creds.mode === "company";
  const PHONE_ID = creds.PHONE_ID || process.env.PHONE_ID;
  const SYSTEMTOKEN = creds.SYSTEMTOKEN || process.env.SYSTEMTOKEN;
  // 🔥 Use Whatsapp (alias)
  const { Whatsapp } = getModels(isCompany ? "company" : "demo");
const io = socket.getIo(); 
  if (!cleanPhone.startsWith("91")) {
    cleanPhone = "91" + cleanPhone;
  }

  const response = await axios.post(
    `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
    {
      messaging_product: "whatsapp",
      to,
      type: "interactive",
      interactive: {
        type: "button",
        body: { text: bodyText },
        action: { buttons },
      },
    },
    {
      headers: { Authorization: `Bearer ${SYSTEMTOKEN}` },
    },
  );

  const whatsappMessageId = response.data.messages[0].id;
  console.log(`📤 Button message sent - ID: ${whatsappMessageId}`);

  const timestamp = Math.floor(Date.now() / 1000).toString();

  const newMessage = {
    timestamp,
    body: bodyText,
    msgType: "interactive",
    id: whatsappMessageId,
    userType: "Admin",
    statusId: whatsappMessageId,
    status: "sent",
    messageCharge: 0,
    pricingUpdated: false,
    interactiveMsg: {
      type: "button",
      body: {
        text: bodyText,
      },
      buttons: buttons.map((btn) => ({
        id: btn.reply.id,
        title: btn.reply.title,
      })),
    },
  };

  console.log("📝 Saving message to DB:", newMessage);

  await Whatsapp.findOneAndUpdate(
    { From: cleanPhone },
    {
      $push: { Messages: newMessage, msgCount: newMessage },
      $set: { lastTimeStamp: timestamp },
    },
    { upsert: true, new: true },
  );
const updatedDoc = await Whatsapp.findOneAndUpdate(
    { From: cleanPhone },
    {
        $push: { Messages: newMessage, msgCount: newMessage },
        $set: { lastTimeStamp: timestamp },
    },
    { upsert: true, new: true },
);
const emitDb = isCompany ? "company" : "demo";
io.to(emitDb).emit("UpdateMsg", {
    dbType: emitDb,
    data: updatedDoc,
});
io.to(emitDb).emit("StatusChange", {
    dbType: emitDb,
    data: updatedDoc,
});
  return response?.data?.messages[0]?.id;
}

async function sendWhatsAppFlow(to, flowId, flowToken, bodyText, creds = {}) {
  const { getModels } = require("../config/multidb");
  const isCompany = creds.mode === "company";
  const _phoneId = creds.PHONE_ID || process.env.PHONE_ID;
  const _token = creds.SYSTEMTOKEN || process.env.SYSTEMTOKEN;
  const { Whatsapp } = getModels(isCompany ? "company" : "demo");

  const payload = {
    messaging_product: "whatsapp",
    to,
    type: "interactive",
    interactive: {
      type: "flow",
      body: {
        text: bodyText || "Please fill the form.",
      },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: flowId,
          flow_cta: "Open Form",
          flow_token: flowToken,
          flow_action: "navigate",
        },
      },
    },
  };

  const response = await axios.post(
    `https://graph.facebook.com/v22.0/${_phoneId}/messages`,
    payload,
    {
      headers: {
        Authorization: `Bearer ${_token}`,
        "Content-Type": "application/json",
      },
    }
  );

  const whatsappMessageId = response.data.messages[0].id;
  const timestamp = Math.floor(Date.now() / 1000).toString();

  const newMessage = {
    timestamp,
    body: "*Interactive Flow*",
    msgType: "interactive",
    id: whatsappMessageId,
    userType: "Admin",
    statusId: whatsappMessageId,
    status: "sent",
    messageCharge: 0,
    pricingUpdated: false,
    interactiveMsg: {
      type: "flow",
      body: {
        text: bodyText || "Please fill the form.",
      },
      buttons: [{ text: "Open Form" }],
    },
  };

  let existingDoc = await Whatsapp.findOne({ From: to });
  if (existingDoc) {
    existingDoc.lastTimeStamp = timestamp;
    existingDoc.Messages.push(newMessage);
    existingDoc.msgCount.push(newMessage);
    const data = await existingDoc.save();
    const emitDb = isCompany ? "company" : "demo";
    const io = socket.getIo();
    io.to(emitDb).emit("UpdateMsg", { dbType: emitDb, data });
    io.to(emitDb).emit("StatusChange", { dbType: emitDb, data });
  } else {
    const data = await Whatsapp.create({
      From: to,
      lastTimeStamp: timestamp,
      Messages: [newMessage],
      msgCount: [newMessage],
    });
    const emitDb = isCompany ? "company" : "demo";
    const io = socket.getIo();
    io.to(emitDb).emit("UpdateMsg", { dbType: emitDb, data });
    io.to(emitDb).emit("StatusChange", { dbType: emitDb, data });
  }

  return whatsappMessageId;
}









// List
async function sendWhatsAppList(to, bodyText, sections, messages, statuses, creds = {}) {
  
  const { getModels } = require("../config/multidb");
  const isCompany = creds.mode === "company";
  const _phoneId = creds.PHONE_ID || process.env.PHONE_ID;
  const _token = creds.SYSTEMTOKEN || process.env.SYSTEMTOKEN;
  
  const { Whatsapp } = getModels(isCompany ? "company" : "demo");

  let cleanPhone = messages?.from?.replace(/[^\d]/g, "");
  if (!cleanPhone.startsWith("91")) {
    cleanPhone = "91" + cleanPhone;
  }

  const response = await axios.post(
    `https://graph.facebook.com/v23.0/${_phoneId}/messages`,
    {
      messaging_product: "whatsapp",
      to,
      type: "interactive",
      interactive: {
        type: "list",
        body: { text: bodyText },
        action: {
          button: "Select",
          sections: sections,
        },
      },
    },
    {
      headers: { Authorization: `Bearer ${_token}` },
    },
  );

  const whatsappMessageId = response.data.messages[0].id;
  console.log(`📤 List message sent - ID: ${whatsappMessageId}`);

  const timestamp = Math.floor(Date.now() / 1000).toString();

  const newMessage = {
    timestamp,
    body: bodyText,
    msgType: "interactive",
    id: whatsappMessageId,
    userType: "Admin",
    statusId: whatsappMessageId,
    status: "sent",
    messageCharge: 0,
    pricingUpdated: false,
    interactiveMsg: {
      type: "list",
      body: {
        text: bodyText,
      },
      sections: sections.map(section => ({
        title: section.title,
        rows: section.rows.map(row => ({
          id: row.id,
          title: row.title,
        })),
      })),
    },
  };

  const updatedDoc = await Whatsapp.findOneAndUpdate(
    { From: cleanPhone },
    {
      $push: { Messages: newMessage, msgCount: newMessage },
      $set: { lastTimeStamp: timestamp },
    },
    { upsert: true, new: true },
  );

  const emitDb = isCompany ? "company" : "demo";
  const io = socket.getIo();
  io.to(emitDb).emit("UpdateMsg", {
    dbType: emitDb,
    data: updatedDoc,
  });
  io.to(emitDb).emit("StatusChange", {
    dbType: emitDb,
    data: updatedDoc,
  });

  return response?.data?.messages[0]?.id;
}
async function sendWhatsAppText(to, text, messages, statuses) {
  let cleanPhone = messages?.from?.replace(/[^\d]/g, "");
  const io = socket.getIo();
  if (!cleanPhone.startsWith("91")) {
    cleanPhone = "91" + cleanPhone;
  }

  const response = await axios.post(
    `https://graph.facebook.com/v22.0/${PHONE_ID}/messages`,
    {
      messaging_product: "whatsapp",
      to,
      text: { body: text },
    },
    {
      headers: { Authorization: `Bearer ${systemToken}` },
    },
  );

  const whatsappMessageId = response.data.messages[0].id;
  console.log(`📤 Flow message sent - ID: ${whatsappMessageId}`);
  const newMessage = {
    timestamp: Math.floor(Date.now() / 1000).toString(),
    body: `Whatsapp Test`,
    id: whatsappMessageId,
    userType: "Admin",
    statusId: whatsappMessageId,
    status: "sent",
    messageCategory: null,
    conversationOrigin: null,
    isBillable: null,
    conversationId: null,
    pricingModel: null,
    isFreeMessage: null,
    messageCharge: 0,
    pricingUpdated: false,
  };
  await Whatsapp.findOneAndUpdate(
    { From: cleanPhone },
    {
      $push: { Messages: newMessage, msgCount: newMessage },
      $set: { lastTimeStamp: newMessage.timestamp },
    },
    { upsert: true, new: true },
  );
const updatedDoc = await Whatsapp.findOneAndUpdate(
    { From: cleanPhone },
    {
        $push: { Messages: newMessage, msgCount: newMessage },
        $set: { lastTimeStamp: newMessage.timestamp },
    },
    { upsert: true, new: true },
);
const emitDb = "demo";
io.to(emitDb).emit("UpdateMsg", {
    dbType: emitDb,
    data: updatedDoc,
});
io.to(emitDb).emit("StatusChange", {
    dbType: emitDb,
    data: updatedDoc,
});
  return response?.data?.messages[0]?.id;
}

async function main(Score, Type, RefAns, UserAns) {
  try {
    const prompt = `
You are a strict quiz grader. Evaluate the user's answer against the reference answer and assign a score (${Score}–4) based on these rules:

For LIST-BASED questions:
- 4 pts: Exactly 2 correct items from the reference list.  
- 3 pts: 1 fully correct + 1 partially correct (e.g., "stomach pain" instead of "abdominal pain").  
- 2 pts: Only 1 correct item.  
- 1 pt: Related but incorrect (e.g., "headache").  
- 0 pts: Completely wrong/irrelevant.  

For MECHANISM-BASED questions:  
- 4 pts: Complete, exact mechanism.  
- 3 pts: Minor omission (e.g., missing "glucose-dependent").  
- 2 pts: Partial correctness (e.g., only mentions insulin, not glucagon).  
- 1 pt: Vague but related (e.g., "lowers blood sugar").  
- 0 pts: Incorrect/irrelevant.  

Output: ONLY the number (0–4). No explanations.

---
Question Type: ${Type}
Reference Answer: ${RefAns}
User's Answer: ${UserAns}
Score:
    `;

    const requestBody = {
      contents: [
        {
          parts: [{ text: prompt }],
        },
      ],
    };

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${API_KEY}`,
      requestBody,
      { headers: { "Content-Type": "application/json" } },
    );

    // Extract score from the response text
    const generatedText =
      response.data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    const score = parseInt(generatedText, 10);

    if (isNaN(score)) {
      throw new Error(`Invalid score returned: ${generatedText}`);
    }

    return score;
  } catch (error) {
    console.error("Error:", error.message);
    console.error("Response Data:", error.response?.data || error);
    return 0; // default to 0 points on error
  }
}

async function finalizeQuestionnaire(session, messages, statuses,dbType = "demo") {
  let totalScore = 0;
  const breakdown = [];
  const io = socket.getIo();

  // ✅ 1. Handle answered questions
  for (const ans of session.answers || []) {
    const question = await QuestionModel.findById(ans.questionId);
    if (!question) continue;

    let points = 0;

    if (question.Type === "Subjective") {
      points = await main(
        question.Score,
        question.QuestionType,
        question.RefrenceAnswer,
        ans.answer,
      );
    } else {
      const correctOption = question.Options.find(
        (opt) => opt.isCorrect === true,
      );
      if (correctOption && ans.answer === correctOption.answer) {
        points = question.Score || 1;
      }
    }

    totalScore += points;

    // Extract "1." etc from QuestionName
    const match = question.QuestionName?.match(/^(\d+)\./);
    const questionNumber = match ? match[1] : "";

    breakdown.push({
      questionId: question._id,
      questionNumber,
      questionText: question.QuestionName,
      userAnswer: ans.answer,
      pointsAwarded: points,
      maxPoints: question.Score || 1,
      status: "answered",
    });
  }

  // ✅ 2. Handle expired questions (only IDs, no answers)
  for (const qid of session.expiredQuestions || []) {
    const questionId = qid.$oid || qid; // handle raw ObjectId vs {$oid:""}
    const question = await QuestionModel.findById(questionId);
    if (!question) continue;

    const match = question.QuestionName?.match(/^(\d+)\./);
    const questionNumber = match ? match[1] : "";

    breakdown.push({
      questionId: question._id,
      questionNumber,
      questionText: question.QuestionName,
      userAnswer: null, // no answer
      pointsAwarded: 0, // expired = 0 points
      maxPoints: question.Score || 1,
      status: "expired",
    });
  }

  // ✅ Save to DB
  session.finalScore = totalScore;
  session.breakdown = breakdown;
  await session.save();

  // ✅ Sort breakdown by question number
  breakdown.sort((a, b) => Number(a.questionNumber) - Number(b.questionNumber));

  // ✅ User lookup
  const user = await Whatsapp.findOne({
    From: String(session.phoneNumber).startsWith("91")
      ? session.phoneNumber
      : `91${session.phoneNumber}`,
  });

  const name = user?.profile || "User";

  // ✅ WhatsApp message
  let message = `Hi ${name}, here is your quiz result:\n\n`;
  for (const b of breakdown) {
    message += `${b.questionNumber || "Q"}: ${b.pointsAwarded}/${b.maxPoints}`;
    if (b.status === "expired") message += " (Times Up)";
    message += "\n";
  }
  message += `\nTotal Score: ${totalScore}`;
  message += `\n\n*Get Your WhatsApp Chatbot @ ₹ 6666*`;
  // await sendWhatsAppText(session.phoneNumber, `${message}`);

  const statusId = await sendWhatsAppButtons(
    session.phoneNumber,
    `${message}`,
    [
      {
        type: "reply",
        reply: {
          id: "discuss_chatbot", // unique identifier
          title: "Let's Discuss", // button text (max 20 chars)
        },
      },
    ],
    messages,
    statuses,
  );
  //---------------Save Admin Response start -------------------
  let existingDoc = await Whatsapp.findOne({ From: session.phoneNumber });
  const timestamp = messages?.timestamp;
  const userType = "Admin";

  let body = "*Interactive Button*"; // default

  const newMessage = {
    timestamp: timestamp,
    body,
    id: messages.id,
    msgType: "interactive",
    statusId: statusId || "",
    userType,
    interactiveMsg: {
      type: "button",
      body: {
        text: message,
      },
      action: {
        buttons: [
          {
            type: "reply",
            reply: {
              id: "discuss_chatbot", // unique identifier
              title: "Let's Discuss", // button text (max 20 chars)
            },
          },
        ],
      },
    },
  };
  if (existingDoc) {
    existingDoc.lastTimeStamp = timestamp;
    existingDoc.Messages.push(newMessage);
    existingDoc.msgCount.push(newMessage);
    const data = await existingDoc.save();
    // Need to get dbType from somewhere - could be passed as parameter or determined
const dbType = req?.query?.dbType || "demo";
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
  }
  //---------------Save Admin Response End -------------------
}

async function startQuestionTimer(
  sessionId,
  questionIndex,
  from,
  messages,
  statuses,
) {
  const io = socket.getIo();
  const question = await QuestionModel.findOne().skip(questionIndex).limit(1);
  if (!question?.Timer) return;

  const totalQuestions = await QuestionModel.countDocuments();

  setTimeout(async () => {
    // Atomic check to prevent double send
    const updatedSession = await Session.findOneAndUpdate(
      {
        _id: sessionId,
        currentQuestionIndex: questionIndex,
        "answers.questionId": { $ne: question._id },
        expiredQuestions: { $ne: question._id },
      },
      {
        $push: { expiredQuestions: question._id },
      },
      { new: true },
    );

    if (!updatedSession) return; // Already answered or expired

    const statusId = await sendWhatsAppText(
      from,
      "⏳ Time's UP. The response will not be considered.",
      messages,
      statuses,
    );
    //---------------Save Admin Response start -------------------
    let existingDoc = await Whatsapp.findOne({ From: from });
    const timestamp = messages?.timestamp;
    const userType = "Admin";

    const newMessage = {
      timestamp: timestamp,
      msgType: "interactive",
      body: "⏳ Time's UP. The response will not be considered.",
      id: messages.id,
      statusId: statusId || "",
      userType,
    };
    if (existingDoc) {
      existingDoc.lastTimeStamp = timestamp;
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
    const dbType = "demo"; // or pass as parameter
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    }
    //---------------Save Admin Response End -------------------

    setTimeout(async () => {
      if (updatedSession.currentQuestionIndex < totalQuestions - 1) {
        updatedSession.currentQuestionIndex += 1;
        await updatedSession.save();

        await sendQuestion(
          from,
          updatedSession.currentQuestionIndex,
          messages,
          statuses,
        );
        startQuestionTimer(
          sessionId,
          updatedSession.currentQuestionIndex,
          from,
          messages,
          statuses,
        );
      } else {
        updatedSession.isComplete = true;
        await updatedSession.save();
        const statusId = await sendWhatsAppText(
          from,
          "Quiz Completed. Thank you",
          messages,
          statuses,
        );
        //---------------Save Admin Response start -------------------
        let existingDoc = await Whatsapp.findOne({ From: from });
        const timestamp = messages?.timestamp;
        const userType = "Admin";

        const newMessage = {
          timestamp: timestamp,
          body: "Quiz Completed. Thank you",
          msgType: "interactive",
          id: messages.id,
          statusId: statusId || "",
          userType,
        };
        if (existingDoc) {
          existingDoc.lastTimeStamp = timestamp;
          existingDoc.Messages.push(newMessage);
          existingDoc.msgCount.push(newMessage);
          const data = await existingDoc.save();
          io.emit("UpdateMsg", data);
          io.emit("StatusChange", data);
        }
        //---------------Save Admin Response End -------------------

        finalizeQuestionnaire(updatedSession, messages, statuses);
      }
    }, 2000);
  }, question.Timer * 1000);
}

const sendMotherDayFlow = async (recipientPhoneNumber, profileName) => {
  const FLOW_ID = "24203354889260857"; // Get this from Flow Manager

  // Generate a unique flow token for tracking
  const flowToken = "Gaurav";

  const messagePayload = {
    messaging_product: "whatsapp",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",
      header: {
        type: "text",
        text: `Hey, ${profileName}`,
      },
      body: {
        text: "Mother's deserve the world—thanks for taking a moment to show your love by creating personalised video!  \ndigiLATERAL",
      },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: FLOW_ID,
          flow_cta: "Fill Form Now",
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
      },
    );

    //console.log("Flow sent successfully:", response.data);
    return response.data;
  } catch (error) {
    console.error("Error sending flow:", error.response?.data || error.message);
    throw error;
  }
};

//iCreateImage Flow
const sendiCreateImageFlow = async (
  recipientPhoneNumber,
  profileName,
  messages,
) => {
  const io = socket.getIo();
  const FLOW_ID = "702938626125985"; // Replace with actual Flow ID
  const flowToken = "iCreateImage";

  const messagePayload = {
    messaging_product: "whatsapp",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",
      header: {
        type: "text",
        text: `Hey, ${profileName}`,
      },
      body: {
        text: "Forget weblink & mobile apps.\nFirst time ever, create personalised cards on WhatsApp Chatbot.",
      },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: FLOW_ID,
          flow_cta: "Enter Details",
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
      },
    );

    const profile = profileName;
    const timestamp = messages?.timestamp;
    const statusId = response?.data?.messages[0]?.id;
    const body = "*Interactive Flow*";
    const userType = "Admin";
    const replyId = messages?.context?.id || "";
    const status = "";
    const id = messages?.id;
    let existingDoc = await Whatsapp.findOne({ From: messages?.from });

    const newMessage = {
      timestamp,
      body,
      status,
      id,
      userType,
      statusId,
      replyId,
      interactiveMsg: {
        type: "flow",
        body: {
          text: `Hey, ${profileName}\nForget weblink & mobile apps.\nFirst time ever, create personalised cards on WhatsApp Chatbot.`,
        },
        buttons: [
          {
            text: "Fill Form Now",
          },
        ],
      },
    };

    if (existingDoc) {
      // Push new message to existing doc
      existingDoc.lastTimeStamp = timestamp;
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
      //  io.emit("UpdateMsg", data);
      const dbType = "demo"; // or determine from context
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    } else {
      // Create new doc
      const data = await Whatsapp.create({
        profile: profile,
        From: messages?.from,
        lastTimeStamp: timestamp,
        To: value?.metadata?.display_phone_number || "",
        Messages: [newMessage],
        msgCount: [newMessage],
      });
      const dbType = "demo"; // or determine from context
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});

      console.log("✅ Flow sent successfully:", response.data);
      return response.data;
    }
  } catch (error) {
    console.error(
      "❌ Error sending flow:",
      error.response?.data || error.message,
    );
  }
};

async function startFlowTimer(from, messages) {
  const io = socket.getIo();
  const FLOW_TIMEOUT = 900000; // 10 seconds

  // Always fetch user-specific session
  const session = await IcreateModel.findOne({
    phoneNumber: from.replace(/^91/, ""),
    isComplete: false,
    errorIndex: { $ne: 0 },
  });
  console.log("Session", session);
  if (!session) return;

  setTimeout(async () => {
    // Re-check after timeout if still incomplete
    const flowSession = await IcreateModel.findOne({
      phoneNumber: from.replace(/^91/, ""),
      isComplete: false,
      errorIndex: { $ne: 0 },
    });
    if (!flowSession) return; // user already replied or session closed

    const statusId = await sendWhatsAppButtons(
      from,
      `⏳ Sorry! No input received. Please restart`,
      [
        {
          type: "reply",
          reply: {
            id: "restart_iCreate", // unique identifier
            title: "Restart",
          },
        },
        {
          type: "reply",
          reply: {
            id: "lets_discuss", // unique identifier
            title: "Let's Discuss", // button text (max 20 chars)
          },
        },
      ],
    );
    //---------------Save Admin Response start -------------------
    const existingDoc = await Whatsapp.findOne({
      From: `91${flowSession.phoneNumber}`,
    });
    const timestamp = messages?.timestamp;
    const userType = "Admin";

    let body = "*Interactive Button*"; // default

    const newMessage = {
      timestamp: timestamp,
      body,
      id: messages?.id,
      statusId: statusId || "",
      userType,
      interactiveMsg: {
        type: "button",
        body: {
          text: `Sorry! No input received. Please restart`,
        },
        action: {
          button: [
            {
              type: "reply",
              reply: {
                id: "restart_iCreate", // unique identifier
                title: "Restart", // button text (max 20 chars)
              },
            },
            {
              type: "reply",
              reply: {
                id: "lets_discuss", // unique identifier
                title: "Let's Discuss", // button text (max 20 chars)
              },
            },
          ],
        },
      },
    };
    if (existingDoc) {
      existingDoc.lastTimeStamp = timestamp;
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
      const dbType = "demo";
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    }
    // startFlowTimer(messageData.from, messageData);
    //---------------Save Admin Response End -------------------
  }, FLOW_TIMEOUT);
}

const sendTemplateMessageText = async (to, tempName, langCode, messages) => {
  try {
    const io = socket.getIo();
    const payload = {
      name: `utility_image_${Date.now()}`, // Unique name
      category: "UTILITY",
      language: langCode,
      type: "template",
      messaging_product: "whatsapp",
      to: to,
      template: {
        name: tempName,
        language: {
          code: langCode,
        },
      },
    };

    // 3. Send message
    const response = await axios.post(
      `https://graph.facebook.com/v22.0/${PHONE_ID}/messages`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
      },
    );
    const existingDoc = await Whatsapp.findOne({ From: to });
    const timestamp = messages?.timestamp;
    const userType = "Admin";
    const newMessage = {
      msgType: "template",
      timestamp: timestamp,
      body: "personalizedchatbotwhatsappv2_temp",
      id: messages.id,
      statusId: response?.data?.messages[0]?.id || "",
      userType,
    };
    if (existingDoc) {
      existingDoc.lastTimeStamp = timestamp;
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
     const dbType = "demo"; // or determine from context
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    }
    return true;
  } catch (error) {
    console.error(
      "Error sending template message:",
      error.response?.data || error.message,
    );
    // throw error;
  }
};

// Add this import at the top of your file

// Add this at the top of your file (after imports)
if (!global.flowResendCooldown) {
  global.flowResendCooldown = new Map();
}

// Replace your sendInvalidActionMessage function with this updated version:
const sendInvalidActionMessage = async (
  from,
  expectedAction,
  messages,
  value,
  creds = {},
) => {
  const { mode, PHONE_ID, SYSTEMTOKEN } = creds; // ✅ Extract from creds
  const state = getFlowState(from);

  let message = `⚠️ *Invalid Input*`;
  const { getModels } = require("../config/multidb");
  const { MrModel, DoctorConsent } = getModels(
    creds.mode === "company" ? "company" : "demo",
  );
  // Helper function to check cooldown
  const canResendFlow = (phoneNumber, flowType) => {
    const cooldownKey = `${phoneNumber}_${flowType}`;
    const lastSent = global.flowResendCooldown.get(cooldownKey);
    const COOLDOWN_MS = 30000; // 30 seconds

    if (lastSent && Date.now() - lastSent < COOLDOWN_MS) {
      console.log(`⏳ Flow ${flowType} on cooldown for ${phoneNumber}`);
      return false;
    }

    global.flowResendCooldown.set(cooldownKey, Date.now());

    // Clean up old entries (keep only last 20)
    if (global.flowResendCooldown.size > 20) {
      const entries = Array.from(global.flowResendCooldown.entries());
      entries
        .slice(0, entries.length - 20)
        .forEach(([key]) => global.flowResendCooldown.delete(key));
    }

    return true;
  };

  switch (state.currentState) {
    case "INITIAL":
      await sendWhatsAppMessage(messages, value, message, creds);
      break;

    case "SIGN_IN":
      await sendWhatsAppMessage(messages, value, message, creds);

      // ✅ Check cooldown before resending
      if (!canResendFlow(from, "SIGN_IN")) {
        console.log(
          `⚠️ SignIn flow already sent recently to ${from} - skipping resend`,
        );
        break;
      }

      // 🔥 Resend sign-in flow after 2 seconds
      setTimeout(async () => {
        try {
          const mrUser = await MrModel.findOne({ PhoneNo: from });
          if (mrUser) {
            await sendSignInFlow(from, mrUser?.MrName || "User", creds);
            console.log(`✅ Resent SignIn flow to ${from}`);
          } else {
            console.log(`⚠️ MR user not found for ${from}`);
          }
        } catch (error) {
          console.error(`❌ Error resending SignIn flow:`, error);
        }
      }, 2000);
      break;

    case "DOCTOR_DETAILS":
      await sendWhatsAppMessage(messages, value, message, creds);

      // ✅ Check cooldown before resending
      if (!canResendFlow(from, "DOCTOR_DETAILS")) {
        console.log(
          `⚠️ DoctorDetails flow already sent recently to ${from} - skipping resend`,
        );
        break;
      }

      setTimeout(async () => {
        try {
          const mrUser = await MrModel.findOne({ PhoneNo: from });
          if (mrUser) {
            await sendDoctorDetailsFlow(from, mrUser?.MrName || "User", creds);
            console.log(`✅ Resent DoctorDetails flow to ${from}`);
          } else {
            console.log(`⚠️ MR user not found for ${from}`);
          }
        } catch (error) {
          console.error(`❌ Error resending DoctorDetails flow:`, error);
        }
      }, 2000);
      break;

    case "ASSESSMENT_MENU":
      await sendWhatsAppMessage(messages, value, message, creds);

      // ✅ Check cooldown before resending
      if (!canResendFlow(from, "ASSESSMENT_MENU")) {
        console.log(
          `⚠️ Assessment Menu already sent recently to ${from} - skipping resend`,
        );
        break;
      }

      setTimeout(async () => {
        try {
          const mrUser = await MrModel.findOne({ PhoneNo: from });
          if (mrUser) {
            await sendAssessmentMenuList(
              from,
              mrUser?.MrName || "User",
              messages,
            );
            console.log(`✅ Resent Assessment Menu to ${from}`);
          } else {
            console.log(`⚠️ MR user not found for ${from}`);
          }
        } catch (error) {
          console.error(`❌ Error resending Assessment Menu:`, error);
        }
      }, 2000);
      break;

    case "ASSESSMENT_IN_PROGRESS":
      await sendWhatsAppMessage(messages, value, message, creds);

      // ✅ Check cooldown before resending
      const assessmentType = state.assessmentType || "ASCVD";
      if (!canResendFlow(from, `ASSESSMENT_${assessmentType}`)) {
        console.log(
          `⚠️ ${assessmentType} flow already sent recently to ${from} - skipping resend`,
        );
        break;
      }

      setTimeout(async () => {
        try {
          const mrUser = await MrModel.findOne({ PhoneNo: from });
          if (mrUser) {
            switch (assessmentType.toUpperCase()) {
              case "ASCVD":
                await sendAscvdFlow(from, mrUser?.MrName || "User");
                console.log(`✅ Resent ASCVD flow to ${from}`);
                break;
              case "COPD_ASSESSMENT":
              case "COPD":
                await sendCopdFlow(
                  from,
                  mrUser?.MrName || "User",
                  messages,
                  null,
                );
                console.log(`✅ Resent COPD flow to ${from}`);
                break;
              case "GERD":
                await sendGerdFlow(from, mrUser?.MrName || "User");
                console.log(`✅ Resent GERD flow to ${from}`);
                break;
              case "GERD-FSSG":
              case "FSSG":
                await sendGerdFssgFlow(from, mrUser?.MrName || "User", creds);
                console.log(`✅ Resent FSSG flow to ${from}`);
                break;
              case "OSDI":
                await sendOsdiFlow(from, mrUser?.MrName || "User");
                console.log(`✅ Resent OSDI flow to ${from}`);
                break;
              case "BFI":
                await sendBfiFlow(from, mrUser?.MrName || "User");
                console.log(`✅ Resent BFI flow to ${from}`);
                break;
              case "IRON":
                await sendIronDefFlow(from, mrUser?.MrName || "User");
                console.log(`✅ Resent IRON flow to ${from}`);
                break;
              default:
                await sendAssessmentMenuList(
                  from,
                  mrUser?.MrName || "User",
                  messages,
                );
                console.log(`⚠️ Unknown assessment type, sent menu to ${from}`);
            }
          } else {
            console.log(`⚠️ MR user not found for ${from}`);
          }
        } catch (error) {
          console.error(`❌ Error resending assessment flow:`, error);
        }
      }, 2000);
      break;

    case "ASSESSMENT_COMPLETE":
      await sendWhatsAppMessage(messages, value, message, creds);

      // ✅ Check cooldown before resending
      if (!canResendFlow(from, "COMPLETION_BUTTONS")) {
        console.log(
          `⚠️ Completion buttons already sent recently to ${from} - skipping resend`,
        );
        break;
      }

      setTimeout(async () => {
        try {
          const assessmentType = state.assessmentType || "ASCVD";
          await sendAssessmentCompletionButtons(
            from,
            assessmentType,
            messages,
            null,
            "#001",
            creds,
          );
          console.log(`✅ Resent Assessment Completion Buttons to ${from}`);
        } catch (error) {
          console.error(`❌ Error resending completion buttons:`, error);
        }
      }, 2000);
      break;

    case "CAMP_STOPPED":
      await sendWhatsAppMessage(messages, value, message, creds);

      // ✅ Check cooldown before resending
      if (!canResendFlow(from, "STOP_CAMP")) {
        console.log(
          `⚠️ Stop camp buttons already sent recently to ${from} - skipping resend`,
        );
        break;
      }

      setTimeout(async () => {
        try {
          await sendStopCampConfirmationButtons(from, messages, null, creds);
          console.log(`✅ Resent Stop Camp Confirmation to ${from}`);
        } catch (error) {
          console.error(`❌ Error resending stop camp buttons:`, error);
        }
      }, 2000);
      break;

    default:
      await sendWhatsAppMessage(messages, value, message, creds);
  }
};

setInterval(
  () => {
    const expiryTime = 10 * 60 * 1000; // 10 minutes
    const now = Date.now();

    // Clean ALL temp stores
    const storesToClean = [
      "tempSignInStore",
      "tempDoctorStore",
      "tempAscvdStore",
      "tempCopdStore",
      "tempGerdStore",
      "tempOsdiStore",
      "tempBfiStore",
      "tempIronDefStore",
      "tempLesioStore",
    ];

    storesToClean.forEach((storeName) => {
      if (global[storeName]) {
        global[storeName] = global[storeName].filter(
          (item) => now - new Date(item.timestamp).getTime() < expiryTime,
        );
      }
    });
  },
  60 * 60 * 1000,
);

// Add these indexes to improve query performance
/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

const updateMessagePricing = async (status, WhatsappForMode, dbType = "demo") => {
  try {
    const messageId = status.id;
    const recipientId = status.recipient_id;
    const messageStatus = status.status;

    // Extract pricing info
    const pricingInfo = {
      messageCategory: status.pricing?.category || null,
      isBillable: status.pricing?.billable || false,
      pricingModel: status.pricing?.pricing_model || null,
      conversationOrigin: status.conversation?.origin?.type || null,
      conversationId: status.conversation?.id || null,
      status: messageStatus,
      pricingUpdated: true,
    };

    // Determine if free
    if (
      pricingInfo.messageCategory === "service" ||
      pricingInfo.conversationOrigin === "user_initiated" ||
      !pricingInfo.isBillable
    ) {
      pricingInfo.isFreeMessage = true;
      pricingInfo.messageCharge = 0;
    } else {
      pricingInfo.isFreeMessage = false;
      switch (pricingInfo.messageCategory) {
        case "marketing":
          pricingInfo.messageCharge = 0.85;
          break;
        case "utility":
          pricingInfo.messageCharge = 0.25;
          break;
        case "authentication":
          pricingInfo.messageCharge = 0.35;
          break;
        default:
          pricingInfo.messageCharge = 0;
      }
    }

    // ✅ UPDATE MESSAGE IN DATABASE
    let updateResult = await WhatsappForMode.findOneAndUpdate(
      {
        "Messages.id": messageId,
      },
      {
        $set: {
          "Messages.$[msg].status": pricingInfo.status,
          "Messages.$[msg].messageCategory": pricingInfo.messageCategory,
          "Messages.$[msg].isBillable": pricingInfo.isBillable,
          "Messages.$[msg].conversationOrigin": pricingInfo.conversationOrigin,
          "Messages.$[msg].conversationId": pricingInfo.conversationId,
          "Messages.$[msg].pricingModel": pricingInfo.pricingModel,
          "Messages.$[msg].isFreeMessage": pricingInfo.isFreeMessage,
          "Messages.$[msg].messageCharge": pricingInfo.messageCharge,
          "Messages.$[msg].pricingUpdated": pricingInfo.pricingUpdated,
        },
      },
      {
        arrayFilters: [{ "msg.id": messageId }],
        new: true,
      },
    );

    // ✅ IF NOT FOUND IN MESSAGES, TRY TO UPDATE CAMPAIGN DETAILS
    if (!updateResult) {
      // Check if this is a campaign message
      const campaignUpdate = await WhatsappForMode.findOneAndUpdate(
        { "CampaignDetails.statusId": messageId },
        {
          $set: {
            "CampaignDetails.$.status": pricingInfo.status,
          },
        },
        { new: true },
      );

      if (campaignUpdate) {
        updateResult = campaignUpdate;
      }
    }

    if (updateResult) {
      const io = socket.getIo();
      io.to(dbType).emit("MessagePricingUpdated", {
        dbType,
        messageId: messageId,
        recipientId: recipientId,
        pricing: pricingInfo,
      });
      io.to(dbType).emit("UpdateMsg", {
        dbType,
        data: updateResult,
      });
    } else {
      console.log(`⚠️ Message ${messageId} not found in database`);
    }
  } catch (error) {
    console.error(`❌ Error updating message pricing for ${status?.id}:`, error);
  }
};

if (!global.processedMessages) {
  global.processedMessages = new Set();
}

// Add this helper function to clean old message IDs
const cleanProcessedMessages = () => {
  if (global.processedMessages.size > 100) {
    const entries = Array.from(global.processedMessages);
    entries
      .slice(0, entries.length - 50)
      .forEach((entry) => global.processedMessages.delete(entry));
  }
};
function evaluateCondition(node, session) {
  const varName = (node.data.variable || "").trim();
  const operator = node.data.operator || "==";
  const compareValue = node.data.value || "";
  const varValue = session.variables ? session.variables[varName] : undefined;

  // If variable doesn't exist, condition is false
  if (varValue === undefined || varValue === null) return false;

  // Handle numeric vs string comparison
  const numVar = Number(varValue);
  const numCompare = Number(compareValue);
  const isNumeric = !isNaN(numVar) && !isNaN(numCompare) && compareValue !== "";

  if (isNumeric) {
    switch (operator) {
      case "==": return numVar === numCompare;
      case "!=": return numVar !== numCompare;
      case ">":  return numVar > numCompare;
      case "<":  return numVar < numCompare;
      case ">=": return numVar >= numCompare;
      case "<=": return numVar <= numCompare;
      default:   return false;
    }
  } else {
    const strVar = String(varValue).trim();
    const strCompare = String(compareValue).trim();
    switch (operator) {
      case "==": return strVar === strCompare;
      case "!=": return strVar !== strCompare;
      default:   return false;
    }
  }
}
async function handleApiNode(node, session, messages, value, creds) {
  const url = node.data.url || "";
  const method = node.data.method || "GET";
  const headers = node.data.headers || {};
  const bodyTemplate = node.data.bodyTemplate || "";
  const responseVariable = node.data.responseVariable || "api_response";
  const variables = session.variables || {};

  // Replace variables in URL, headers, body
  const processedUrl = replaceVariables(url, variables);
  const processedHeaders = {};
  for (const [k, v] of Object.entries(headers)) {
    processedHeaders[k] = replaceVariables(v, variables);
  }

  let processedBody = null;
  if (bodyTemplate && method !== "GET") {
    const replaced = replaceVariables(bodyTemplate, variables);
    try {
      processedBody = JSON.parse(replaced);
    } catch {
      processedBody = replaced;
    }
  }

  try {
    const response = await axios({
      url: processedUrl,
      method,
      headers: processedHeaders,
      data: processedBody,
      timeout: 30000,
    });

    // Store response in session variables
    if (!session.variables) session.variables = {};
    session.variables[responseVariable] = response.data;
    await session.save();
  } catch (error) {
    console.error("API Node Error:", error.message);
    // Store error in session variables
    if (!session.variables) session.variables = {};
    session.variables[`${responseVariable}_error`] = error.message;
    await session.save();
  }
}

// Add this function to handle form field responses
const handleFormFieldResponse = async (session, flow, messages, value, creds) => {
  const formFields = session.formFields || [];
  const currentIndex = session.formIndex || 0;
  const collectedData = session.collectedData || {};
  
  if (currentIndex >= formFields.length) {
    // All fields collected, proceed to next node
    const edge = flow.edges.find(e => e.source === session.currentNodeId);
    if (edge) {
      const nextNode = flow.nodes.find(n => n.id === edge.target);
      if (nextNode) {
        // Store collected data in session variables
        if (!session.variables) session.variables = {};
        Object.assign(session.variables, collectedData);
        await session.save();
        await executeNode(session, flow, nextNode, messages, value);
      }
    }
    return;
  }
  
  const currentField = formFields[currentIndex];
  
  // Send prompt for the current field
  const prompt = `Please enter ${currentField.label}:`;
  await sendWhatsAppMessage(messages, value, prompt, creds);
  
  // Wait for user's text response
  session.currentNodeId = session.currentNodeId;
  session.expectingField = currentField.variable || currentField.label;
  session.formIndex = currentIndex;
  session.collectedData = collectedData;
  await session.save();
};


async function executeNode(session, flow, node, messages, value) {
  console.log(`🔄 Executing node: ${node.id} (${node.type})`);

  // ✅ Compute credentials ONCE at the top
  const mode = session.mode || "demo";
  const creds = {
    mode,
    PHONE_ID: mode === "company" ? process.env.COMPANY_PHONE_ID : process.env.PHONE_ID,
    SYSTEMTOKEN: mode === "company" ? process.env.COMPANY_SYSTEMTOKEN : process.env.SYSTEMTOKEN,
  };

  // ========== HANDLE INTERACTIVE NODES (STOP AFTER SENDING) ==========
  
  // ✅ FIX: Handle waButtonsNode and wa_buttons
  if (node.type === "waButtonsNode" || node.type === "wa_buttons") {
    let buttons = [];
    
    // Format 1: options array with { id, title }
    if (node.data.options && node.data.options.length > 0) {
      buttons = node.data.options.map(btn => ({
        type: "reply",
        reply: { id: btn.id, title: btn.title }
      }));
    } 
    // Format 2: buttons array with strings (your flow uses this)
    else if (node.data.buttons && node.data.buttons.length > 0) {
      buttons = node.data.buttons.map((btn, index) => ({
        type: "reply",
        reply: { 
          id: `button-${index}`, 
          title: btn 
        }
      }));
    }

    if (buttons.length === 0) {
      console.log("❌ No buttons defined in wa_buttons node");
      await sendWhatsAppMessage(messages, value, "No options available.");
      return;
    }

    await sendWhatsAppButtons(
      messages.from,
      node.data.prompt || "Choose an option:",
      buttons,
      messages,
      null,
      creds
    );
console.log("Saving button node:", node.id);
    session.currentNodeId = node.id;
    await session.save();

console.log(
  "Saved session:",
  (await FlowSessionModel.findById(session._id)).currentNodeId
);
    console.log(`⏸ Waiting for button response on node ${node.id}`);
    return;
  }

  // ✅ FIX: Handle waListNode and wa_list
  if (node.type === "waListNode" || node.type === "wa_list") {
    const sections = (node.data.sections || []).map((section, sectionIndex) => ({
  title: section.title,
  rows: (section.rows || []).map((row, rowIndex) => ({
    id:
      typeof row === "object" && row.id
        ? row.id
        : `list-${sectionIndex}-${rowIndex}`,
    title:
      typeof row === "object"
        ? row.title
        : row,
  })),
}));

    await sendWhatsAppList(
      messages.from,
      node.data.body || "Please select:",
      sections,
      messages,
      null,
      creds
    );

    session.currentNodeId = node.id;
    await session.save();
    console.log(`⏸ Waiting for list response on node ${node.id}`);
    return;
  }

  // ✅ FIX: Handle waTemplateNode
  if (node.type === "waTemplateNode") {
    const templateName = node.data.name;
    const language = node.data.language || "en_US";
    const components = [];

    // Header
    if (node.data.headerType && node.data.headerType !== "none") {
      const headerComp = { type: "header", format: node.data.headerType.toUpperCase() };
      if (node.data.headerValue) {
        // For media headers, you need a media ID or link
        // For simplicity, we assume headerValue is a media ID or URL
      }
      components.push(headerComp);
    }

    // Body parameters
    if (node.data.bodyVariables && node.data.bodyVariables.length) {
      const bodyParam = {
        type: "body",
        parameters: node.data.bodyVariables.map(v => ({ type: "text", text: v }))
      };
      components.push(bodyParam);
    }

    // Buttons
    if (node.data.templateButtons && node.data.templateButtons.length) {
      const buttonComp = { type: "button", sub_type: "quick_reply", index: 0 };
      components.push(buttonComp);
    }

    await sendFullTemplate(
      messages.from,
      templateName,
      language,
      components,
      creds
    );

    session.currentNodeId = node.id;
    await session.save();
    return;
  }

  // ✅ FIX: Handle waMediaNode
  if (node.type === "waMediaNode") {
    const mediaType = node.data.mediaType || "image";
    const mediaUrl = node.data.mediaUrl || node.data.uploadedPreviewUrl;
    const caption = node.data.caption || "";
    const filename = node.data.filename || "file";
    await sendMediaMessage(messages.from, mediaType, mediaUrl, caption, filename, creds);
    session.currentNodeId = node.id;
    await session.save();
    return;
  }

  // ✅ FIX: Handle inputNode
  if (node.type === "inputNode") {
    const prompt = node.data.prompt || node.data.message || "Please enter:";
    await sendWhatsAppMessage(messages, value, prompt, creds);
    session.currentNodeId = node.id;
    await session.save();
    console.log(`⏸ Waiting for text input on node ${node.id}`);
    return;
  }

  // ✅ FIX: Handle formNode AND form
 // ✅ FIX: Handle formNode AND form - Complete Form Experience
if (node.type === "formNode" || node.type === "form") {
  const formTitle = node.data.formTitle || "Form";
  const formFields = node.data.formFields || [];
  const flowId = node.data.flowId;
  
  // If flowId exists, use Meta Flow
  if (flowId) {
    const flowToken = `Form_${node.id}`;
    await sendWhatsAppFlow(
      messages.from,
      flowId,
      flowToken,
      node.data.formTitle || "Please complete the form",
      creds
    );
  } 
  // 🔥 NEW: Send interactive form without Meta
  else if (formFields.length > 0) {
    // Send the form as a series of messages with buttons
    // First, send the form header
    let formHeader = `📋 *${formTitle}*\n\n`;
    formFields.forEach((field, index) => {
      const required = field.required ? ' *' : '';
      formHeader += `${index + 1}. ${field.label}${required}\n`;
    });
    formHeader += `\nSelect a field to fill or submit:`;
    
    // Create buttons for each field + Submit button
    const buttons = formFields.map((field, index) => ({
      type: "reply",
      reply: {
        id: `field_${index}_${field.variable || 'field'}`,
        title: field.label.substring(0, 20) // Max 20 chars
      }
    }));
    
    // Add Submit button (max 3 buttons total)
    if (buttons.length < 3) {
      buttons.push({
        type: "reply",
        reply: {
          id: "submit_form",
          title: "✅ Submit"
        }
      });
    }
    
    // Send the form with buttons
    await sendWhatsAppButtons(
      messages.from,
      formHeader,
      buttons,
      messages,
      null,
      creds
    );
    
    // Store form data in session
    session.formFields = formFields;
    session.formIndex = 0;
    session.collectedData = {};
    session.currentNodeId = node.id;
    session.expectingField = null;
    await session.save();
    console.log(`⏸ Waiting for form input on node ${node.id}`);
  } 
  // Fallback: Send as text
  else {
    let formText = `📋 *${formTitle}*\n\n`;
    if (formFields.length > 0) {
      formFields.forEach(field => {
        const required = field.required ? ' (Required)' : ' (Optional)';
        formText += `• ${field.label}: ${field.type}${required}\n`;
      });
      formText += `\nPlease respond with your answers.`;
    }
    await sendWhatsAppMessage(messages, value, formText, creds);
    session.currentNodeId = node.id;
    await session.save();
  }
  return;
}

  // ========== HANDLE NON-INTERACTIVE NODES (PROCEED IMMEDIATELY) ==========
  
  // ✅ FIX: Handle message
  if (node.type === "message") {
    await sendWhatsAppMessage(messages, value, node.data.message || node.data.text);
    // Proceed to next node after this switch
  } 
  
  // ✅ FIX: Handle conditionNode
  else if (node.type === "conditionNode") {
    const result = evaluateCondition(node, session);
    const targetHandle = result ? "true" : "false";
    const edge = flow.edges.find(e => e.source === node.id && e.sourceHandle === targetHandle);
    if (!edge) {
      console.log("❌ No matching condition edge");
      return;
    }
    const nextNode = flow.nodes.find(n => n.id === edge.target);
    if (nextNode) {
      await executeNode(session, flow, nextNode, messages, value);
    }
    return;
  } 
  
  // ✅ FIX: Handle apiNode AND api
  else if (node.type === "apiNode" || node.type === "api") {
    await handleApiNode(node, session, messages, value, creds);
    // after API, continue
  } 
  
  // ✅ FIX: Handle delayNode
  else if (node.type === "delayNode") {
    const delayMs = (node.data.delayValue || 1) * 1000; // default 1s
    await new Promise(resolve => setTimeout(resolve, delayMs));
    // proceed after delay
  } 
  
  // ✅ FIX: Handle endSessionNode and endFlowNode
  else if (node.type === "endSessionNode" || node.type === "endFlowNode") {
    await sendWhatsAppMessage(
      messages,
      value,
      node.data.message || "Thank you! Session ended."
    );
    session.status = "completed";
    await session.save();
    return;
  } 
  
  // ✅ FIX: Handle flowTransferNode
  else if (node.type === "flowTransferNode") {
    const targetFlowId = node.data.targetFlowId;
    if (!targetFlowId) {
      console.log("❌ No target flow ID");
      return;
    }
    const targetFlow = await FlowModel.findById(targetFlowId);
    if (!targetFlow) {
      console.log("❌ Target flow not found");
      return;
    }
    // Find start node of target flow
    const startNode = targetFlow.nodes.find(n => n.type === "start");
    if (!startNode) {
      console.log("❌ Start node not found in target flow");
      return;
    }
    const firstEdge = targetFlow.edges.find(e => e.source === startNode.id);
    if (!firstEdge) {
      console.log("❌ No edge from start node");
      return;
    }
    const firstNode = targetFlow.nodes.find(n => n.id === firstEdge.target);
    if (!firstNode) {
      console.log("❌ First node not found");
      return;
    }

    // Update session with new flow
    session.flowId = targetFlow._id;
    session.currentNodeId = firstNode.id;
    await session.save();

    // Execute the first node
    await executeNode(session, targetFlow, firstNode, messages, value);
    return;
  } 
  
  // ✅ FIX: Unknown node type - try to handle gracefully
  else {
    console.log(`⚠️ Unknown node type: ${node.type}, skipping.`);
    // If it's a form node that wasn't caught (shouldn't happen but just in case)
    if (node.type === "form") {
      // Try to handle as form
      const formTitle = node.data.formTitle || "Form";
      const formFields = node.data.formFields || [];
      let formText = `📋 *${formTitle}*\n\n`;
      if (formFields.length > 0) {
        formFields.forEach(field => {
          const required = field.required ? ' (Required)' : ' (Optional)';
          formText += `• ${field.label}: ${field.type}${required}\n`;
        });
        formText += `\nPlease respond with your answers.`;
      }
      await sendWhatsAppMessage(messages, value, formText, creds);
      session.currentNodeId = node.id;
      await session.save();
      return;
    }
    await sendWhatsAppMessage(messages, value, "Processing...");
  }

  // ========== PROCEED TO THE NEXT NODE (for non-interactive nodes) ==========
  const edge = flow.edges.find(e => e.source === node.id);
  if (!edge) {
    console.log("🏁 Flow finished (no outgoing edge).");
    session.status = "completed";
    await session.save();
    return;
  }
  const nextNode = flow.nodes.find(n => n.id === edge.target);
  if (!nextNode) {
    console.log("❌ Next node not found.");
    return;
  }
  console.log(`➡️ Moving to next node: ${nextNode.id}`);
  await executeNode(session, flow, nextNode, messages, value);
}

const webHooksToSendMessages = async (req, res) => {
  try {
    console.log(
      "WEBHOOK STATUS:",
      JSON.stringify(req.body, null, 2),
    );
    const io = socket.getIo();
    const { entry } = req.body;

    if (!entry || entry.length === 0) {
      return res.status(400).send("Invalid Request");
    }

    const changes = entry[0].changes;

    if (!changes || changes.length === 0) {
      return res.status(400).send("Invalid Request");
    }

    const value = changes[0].value;

    // ─── for aristo ──────────────────────────────────────
    const { getModels } = require("../config/multidb");
    const incomingPhoneId = value?.metadata?.phone_number_id;
    const isCompany = incomingPhoneId === process.env.COMPANY_PHONE_ID;
    const mode = isCompany ? "company" : "demo";
    const ACTIVE_PHONE_ID = isCompany
      ? process.env.COMPANY_PHONE_ID
      : process.env.PHONE_ID;
    const ACTIVE_TOKEN = isCompany
      ? process.env.COMPANY_TOKEN
      : process.env.TOKEN;
    const ACTIVE_SYSTEMTOKEN = isCompany
      ? process.env.COMPANY_SYSTEMTOKEN
      : process.env.SYSTEMTOKEN;
    const { MrModel, WhatsappModel, DoctorConsent } = getModels(mode);
    // ─────────────────────────────────────────────────────────

    const statuses = value.statuses ? value.statuses[0] : null;

    // 🔥 ALSO PROCESS PRICING FROM ALL STATUSES
    if (value.statuses && Array.isArray(value.statuses)) {
      console.log(`📊 Received ${value.statuses.length} status update(s)`);

      for (const status of value.statuses) {
        await updateMessagePricing(status, WhatsappModel);
      }
    }

    const messages = value.messages ? value.messages[0] : null;
    const incomingText = messages?.text?.body?.trim().toLowerCase();

    console.log("Incoming:", incomingText);

    // ─────────────────────────────────────────────────────────────
    // 1️⃣ HANDLE FLOW BUILDER BUTTON REPLIES (PRIORITY)
    // ─────────────────────────────────────────────────────────────
    if (
  messages?.type === "interactive" &&
  messages?.interactive?.type === "button_reply"
) {
  console.log("================================");
  console.log("FLOW BUILDER BUTTON WEBHOOK");
  console.log(JSON.stringify(messages, null, 2));

  const buttonId = messages.interactive.button_reply.id;
  const buttonTitle = messages.interactive.button_reply.title;

  console.log(`🔘 Flow Button: ${buttonId} (${buttonTitle})`);

  // 1️⃣ FIRST: Check for active flow session
  const flowSession = await FlowSessionModel.findOne({
    phoneNumber: messages.from,
    status: "active",
  });

  console.log("FLOW SESSION:", flowSession);

  if (!flowSession) {
    console.log("❌ NO ACTIVE FLOW SESSION");
    // Fall through to assessment logic below
  } else {
    console.log("✅ ACTIVE FLOW SESSION FOUND");
    console.log("Current Node:", flowSession.currentNodeId);

    const flow = await FlowModel.findById(flowSession.flowId);
    if (!flow) {
      console.log("❌ Flow not found");
      return res.status(200).send("Flow not found");
    }

    const currentNode = flow.nodes.find(
      (n) => n.id === flowSession.currentNodeId,
    );

    if (!currentNode) {
      console.log("❌ Current node not found");
      return res.status(200).send("Node not found");
    }

    // ========== 🔥 NEW: HANDLE FORM BUTTON REPLIES ==========
    // Check if we're in a form node
    if (currentNode.type === "form" || currentNode.type === "formNode") {
      const formFields = flowSession.formFields || [];
      const collectedData = flowSession.collectedData || {};

      // ====== HANDLE SUBMIT ======
      if (buttonId === "submit_form") {
        console.log(`📤 Form submitted for ${messages.from}`);
        
        // Check if all required fields are filled
        const missingFields = formFields
          .filter(field => field.required && !collectedData[field.variable])
          .map(field => field.label);
        
        if (missingFields.length > 0) {
          // Send error message with missing fields
          const creds = {
            mode: flowSession.mode || "demo",
            PHONE_ID: flowSession.mode === "company" ? process.env.COMPANY_PHONE_ID : process.env.PHONE_ID,
            SYSTEMTOKEN: flowSession.mode === "company" ? process.env.COMPANY_SYSTEMTOKEN : process.env.SYSTEMTOKEN,
          };
          
          // Build updated form with error
          let formDisplay = `⚠️ *Missing Required Fields*\n\n`;
          formDisplay += `Please fill: ${missingFields.join(', ')}\n\n`;
          formDisplay += `📋 *${currentNode.data.formTitle || 'Form'}*\n\n`;
          formFields.forEach((field, index) => {
            const filled = collectedData[field.variable] ? '✅ ' : '⬜ ';
            const required = field.required ? ' *' : '';
            formDisplay += `${filled}${index + 1}. ${field.label}${required}\n`;
          });
          formDisplay += `\nSelect a field to fill or click Submit again.`;
          
          // Create buttons for remaining unfilled fields + Submit
          const buttons = [];
          const unfilledFields = formFields.filter(field => !collectedData[field.variable]);
          
          unfilledFields.forEach((field, index) => {
            if (buttons.length < 2) {
              buttons.push({
                type: "reply",
                reply: {
                  id: `field_${formFields.indexOf(field)}_${field.variable}`,
                  title: `Fill ${field.label.substring(0, 15)}`
                }
              });
            }
          });
          
          // Always add Submit button
          buttons.push({
            type: "reply",
            reply: {
              id: "submit_form",
              title: "✅ Submit"
            }
          });
          
          await sendWhatsAppButtons(
            messages.from,
            formDisplay,
            buttons,
            messages,
            null,
            creds
          );
          
          return res.status(200).send("Missing fields");
        }
        
        // ✅ All fields filled - Process the form
        console.log(`✅ Form completed:`, collectedData);
        
        // Store in session variables
        if (!flowSession.variables) flowSession.variables = {};
        Object.assign(flowSession.variables, collectedData);
        await flowSession.save();
        
        // Proceed to next node
        const edge = flow.edges.find(e => e.source === currentNode.id);
        if (edge) {
          const nextNode = flow.nodes.find(n => n.id === edge.target);
          if (nextNode) {
            await executeNode(flowSession, flow, nextNode, messages, value);
            return res.status(200).send("Form processed");
          }
        }
        return res.status(200).send("Form submitted");
      }
      
      // ====== HANDLE FIELD SELECTION ======
      if (buttonId.startsWith('field_')) {
        const parts = buttonId.split('_');
        const fieldIndex = parseInt(parts[1]);
        
        if (fieldIndex < formFields.length) {
          const field = formFields[fieldIndex];
          
          // Set current field
          flowSession.formIndex = fieldIndex;
          flowSession.expectingField = field.variable || field.label;
          await flowSession.save();
          
          const creds = {
            mode: flowSession.mode || "demo",
            PHONE_ID: flowSession.mode === "company" ? process.env.COMPANY_PHONE_ID : process.env.PHONE_ID,
            SYSTEMTOKEN: flowSession.mode === "company" ? process.env.COMPANY_SYSTEMTOKEN : process.env.SYSTEMTOKEN,
          };
          
          // Prompt user for the field value
          const prompt = `✏️ *Enter ${field.label}*\n\n${field.required ? 'Required' : 'Optional'} field.\nType your answer below:`;
          await sendWhatsAppMessage(messages, value, prompt, creds);
          
          return res.status(200).send("Field prompt sent");
        }
      }
      
      // If we reach here, it's a form button but not recognized
      console.log("⚠️ Unrecognized form button:", buttonId);
      return res.status(200).send("Form button handled");
    }

    // ========== REGULAR FLOW BUTTON HANDLING ==========
    const edge = flow.edges.find(
      (e) => e.source === currentNode.id && e.sourceHandle === buttonId,
    );

    console.log("MATCHED EDGE:", edge);

    if (!edge) {
      await sendWhatsAppMessage(messages, value, "Invalid option selected.");
      return res.status(200).send("Invalid");
    }

    const nextNode = flow.nodes.find((n) => n.id === edge.target);

    if (!nextNode) {
      console.log("❌ Next node not found");
      return res.status(200).send("Next node not found");
    }

    // Execute the next node
    await executeNode(flowSession, flow, nextNode, messages, value);

    return res.status(200).send("Flow button processed");
  }
}

    // ─────────────────────────────────────────────────────────────
    // 2️⃣ HANDLE FLOW BUILDER LIST REPLIES (PRIORITY)
    // ─────────────────────────────────────────────────────────────
    if (
      messages?.type === "interactive" &&
      messages?.interactive?.type === "list_reply"
    ) {
      console.log("================================");
      console.log("FLOW BUILDER LIST WEBHOOK");
      console.log(JSON.stringify(messages, null, 2));

      const selectedId = messages.interactive.list_reply.id;
      const selectedTitle = messages.interactive.list_reply.title;

      console.log(`📋 Flow List Selection: ${selectedId} (${selectedTitle})`);

      // 1️⃣ FIRST: Check for active flow session
      const flowSession = await FlowSessionModel.findOne({
        phoneNumber: messages.from,
        status: "active",
      });

      if (!flowSession) {
        console.log("❌ NO ACTIVE FLOW SESSION");
        // Fall through to assessment/list logic below
      } else {
        console.log("✅ ACTIVE FLOW SESSION FOUND");
        console.log("Current Node:", flowSession.currentNodeId);

        const flow = await FlowModel.findById(flowSession.flowId);
        if (!flow) {
          console.log("❌ Flow not found");
          return res.status(200).send("Flow not found");
        }

        const currentNode = flow.nodes.find(
          (n) => n.id === flowSession.currentNodeId,
        );

        if (!currentNode) {
          console.log("❌ Current node not found");
          return res.status(200).send("Node not found");
        }
console.log(
  "Available edges:",
  flow.edges
    .filter(e => e.source === flowSession.currentNodeId)
    .map(e => ({
      sourceHandle: e.sourceHandle,
      target: e.target,
    }))
);
        const edge = flow.edges.find(
          (e) => e.source === currentNode.id && e.sourceHandle === selectedId,
        );

        console.log("MATCHED EDGE:", edge);

        if (!edge) {
          await sendWhatsAppMessage(messages, value, "Invalid selection.");
          return res.status(200).send("Invalid");
        }

        const nextNode = flow.nodes.find((n) => n.id === edge.target);

        if (!nextNode) {
          console.log("❌ Next node not found");
          return res.status(200).send("Next node not found");
        }

        // Execute the next node
        await executeNode(flowSession, flow, nextNode, messages, value);

        return res.status(200).send("Flow list processed");
      }
    }

    // ─────────────────────────────────────────────────────────────
    // 3️⃣ HANDLE INPUT NODE TEXT REPLIES
    // ─────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────
// 3️⃣ HANDLE INPUT NODE TEXT REPLIES
// ─────────────────────────────────────────────────────────────
if (messages?.type === "text") {
  const from = messages.from;
  const text = messages.text.body.trim();

  // Check for active flow session
  const flowSession = await FlowSessionModel.findOne({
    phoneNumber: from,
    status: "active",
  });

  if (flowSession) {
    const flow = await FlowModel.findById(flowSession.flowId);
    if (flow) {
      const currentNode = flow.nodes.find(
        (n) => n.id === flowSession.currentNodeId,
      );

      // 🔥 Check if we're expecting a form field response
      if (flowSession.expectingField) {
        console.log(`📝 Form field response for: ${flowSession.expectingField}`);
        
        // Store the response
        if (!flowSession.collectedData) flowSession.collectedData = {};
        flowSession.collectedData[flowSession.expectingField] = text;
        
        // Clear expecting field
        flowSession.expectingField = null;
        await flowSession.save();

        // Save user message to conversation
        let existingDoc = await WhatsappModel.findOne({ From: from });
        if (existingDoc) {
          const newMessage = {
            timestamp: messages.timestamp,
            body: text,
            id: messages.id,
            userType: "User",
            statusId: statuses?.id || "",
          };
          existingDoc.Messages.push(newMessage);
          existingDoc.msgCount.push(newMessage);
          await existingDoc.save();
        }

        // 🔥 Get form fields from session
        const formFields = flowSession.formFields || [];
        const collectedData = flowSession.collectedData || {};
        const formTitle = currentNode?.data?.formTitle || "Form";
        
        // Build updated form display
        let formDisplay = `📋 *${formTitle}*\n\n`;
        
        // Show each field with status
        formFields.forEach((field, index) => {
          const filled = collectedData[field.variable] ? '✅' : '⬜';
          const required = field.required ? ' *' : '';
          const value = collectedData[field.variable] ? ` (${collectedData[field.variable]})` : '';
          formDisplay += `${filled} ${index + 1}. ${field.label}${required}${value}\n`;
        });
        
        // Check which fields are missing
        const missingRequired = formFields
          .filter(field => field.required && !collectedData[field.variable])
          .map(field => field.label);
        
        // Get unfilled fields
        const unfilledFields = formFields.filter(field => !collectedData[field.variable]);
        
        if (missingRequired.length === 0 && unfilledFields.length === 0) {
          formDisplay += `\n✅ *All fields completed!*\nClick "Submit" to continue.`;
        } else if (missingRequired.length > 0) {
          formDisplay += `\n⚠️ *Missing ${missingRequired.length} required field(s)*\n`;
          formDisplay += `Required: ${missingRequired.join(', ')}`;
        } else {
          formDisplay += `\n📝 *${unfilledFields.length} field(s) remaining*`;
        }
        
        // Create buttons for remaining unfilled fields + Submit
        const buttons = [];
        
        // Add unfilled fields (max 2 to leave space for Submit)
        unfilledFields.forEach((field) => {
          if (buttons.length < 2) {
            const fieldIndex = formFields.indexOf(field);
            buttons.push({
              type: "reply",
              reply: {
                id: `field_${fieldIndex}_${field.variable}`,
                title: `Fill ${field.label.substring(0, 15)}`
              }
            });
          }
        });
        
        // Always add Submit button
        buttons.push({
          type: "reply",
          reply: {
            id: "submit_form",
            title: "✅ Submit"
          }
        });
        
        const creds = {
          mode: flowSession.mode || "demo",
          PHONE_ID: flowSession.mode === "company" ? process.env.COMPANY_PHONE_ID : process.env.PHONE_ID,
          SYSTEMTOKEN: flowSession.mode === "company" ? process.env.COMPANY_SYSTEMTOKEN : process.env.SYSTEMTOKEN,
        };
        
        // Send updated form
        await sendWhatsAppButtons(
          from,
          formDisplay,
          buttons,
          messages,
          null,
          creds
        );
        
        // Check if all fields are collected AND no required fields missing
        if (missingRequired.length === 0) {
          const allFilled = formFields.every(field => collectedData[field.variable]);
          
          if (allFilled) {
            console.log(`✅ All form fields collected, proceeding...`);
            
            if (!flowSession.variables) flowSession.variables = {};
            Object.assign(flowSession.variables, flowSession.collectedData);
            await flowSession.save();
            
            const edge = flow.edges.find(e => e.source === currentNode.id);
            if (edge) {
              const nextNode = flow.nodes.find(n => n.id === edge.target);
              if (nextNode) {
                await executeNode(flowSession, flow, nextNode, messages, value);
                return res.status(200).send("Form completed");
              }
            }
          }
        }
        
        return res.status(200).send("Field updated");
      }

      // If current node is an input node, handle the text
      if (currentNode && currentNode.type === "inputNode") {
        console.log(`📝 Input node detected: ${currentNode.id}`);
        
        const varName = currentNode.data.variableName || "user_input";
        if (!flowSession.variables) flowSession.variables = {};
        flowSession.variables[varName] = text;
        await flowSession.save();

        // Save user message to conversation
        let existingDoc = await WhatsappModel.findOne({ From: from });
        if (existingDoc) {
          const newMessage = {
            timestamp: messages.timestamp,
            body: text,
            id: messages.id,
            userType: "User",
            statusId: statuses?.id || "",
          };
          existingDoc.Messages.push(newMessage);
          existingDoc.msgCount.push(newMessage);
          await existingDoc.save();
        }

        // Find outgoing edge and proceed
        const edge = flow.edges.find(e => e.source === currentNode.id);
        if (edge) {
          const nextNode = flow.nodes.find(n => n.id === edge.target);
          if (nextNode) {
            await executeNode(flowSession, flow, nextNode, messages, value);
            return res.status(200).send("Input processed");
          }
        }
      }
    }
  }

  // ─────────────────────────────────────────────────────────────
  // 4️⃣ DUPLICATE MESSAGE CHECK
  // ─────────────────────────────────────────────────────────────
  if (messages && messages.id) {
    if (global.processedMessages.has(messages.id)) {
      console.log(`⚠️ Duplicate message detected: ${messages.id} - Ignoring`);
      return res.status(200).send("OK");
    }
    global.processedMessages.add(messages.id);
    cleanProcessedMessages();
    console.log(`✅ Processing new message: ${messages.id}`);
  }

  // ─────────────────────────────────────────────────────────────
  // 5️⃣ HANDLE TEMPLATE BUTTON PAYLOADS (WHATSAPP TEMPLATES)
  // ─────────────────────────────────────────────────────────────
  if (messages) {
    let userInput = null;
    const from = messages.from;

    console.log("Messages_Flow", messages);

    if (messages?.button?.payload) {
      const payload = messages.button.payload;
      const buttonText = messages.button.text;
      const timestamp = messages.timestamp;
      const userType = messages.from === "919820770814" ? "Admin" : "User";

      console.log(
        `🔘 Template button clicked - Payload: ${payload}, Text: ${buttonText}`,
      );

      // Save button click
      let buttonDoc = await WhatsappModel.findOne({ From: from });
      const buttonMessage = {
        timestamp,
        body: `Button: ${buttonText}`,
        id: messages.id,
        statusId: (statuses && statuses?.id) || "",
        userType,
        type: "button",
        button: messages.button,
        ...(messages?.context && {
          interactiveMsg: { id: messages?.context?.id, payload: payload },
        }),
      };

      if (buttonDoc) {
        if (buttonDoc.Messages.some((m) => m.id === messages.id)) {
          console.log("⚠️ Button message already saved, skipping:", messages.id);
          return res.status(200).send("Already processed");
        }
        buttonDoc.lastTimeStamp = Number(timestamp);
        if (userType === "User") buttonDoc.adminReadLast = false;
        buttonDoc.Messages.push(buttonMessage);
        buttonDoc.msgCount.push(buttonMessage);
        const data = await buttonDoc.save();
        const dbType = req.query.dbType || req.body?.dbType || "demo";
        console.log("SOCKET PAYLOAD", {
  from: data.From,
  adminReadLast: data.adminReadLast,
  msgCount: data.msgCount?.length,
  lastUserType: data.Messages.at(-1)?.userType,
});
        io.to(dbType).emit("UpdateMsg", { dbType, data });
        console.log("✅ Button reply UpdateMsg emitted:", from);
      }

      // iCreateVideo buttons
      if (payload === "Create Now" || buttonText === "Create Now") {
        console.log("🎬 Create Now clicked by:", from);
        const iCreateVideo = require("./iCreateVideo");
        await iCreateVideo.sendVideoTypeSelection(
          from,
          value.contacts[0]?.profile?.name || "there",
        );
        return res.status(200).send("Sent doctor video flow");
      }

      if (payload === "Check Pricing" || buttonText === "Check Pricing") {
        console.log("💰 Check Pricing clicked by:", from);
        const iCreateVideo = require("./iCreateVideo");
        await iCreateVideo.sendPricingMessage(from);
        return res.status(200).send("Sent pricing message");
      }

      if (payload === "Try Again") {
        console.log("🔄 Try Again clicked by:", from);
        const iCreateVideo = require("./iCreateVideo");
        await iCreateVideo.sendVideoTypeSelection(
          from,
          value.contacts[0]?.profile?.name || "there",
        );
        return res.status(200).send("Sent video type selection");
      }

      // Handle consent approval/decline
      if (payload.startsWith("consent_approve_")) {
        const consentId = payload.replace("consent_approve_", "");
        console.log(`✅ Processing consent approval: ${consentId}`);
        await handleDoctorConsentApproval(consentId, from, messages, value, {
          mode,
          PHONE_ID: ACTIVE_PHONE_ID,
          SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
        });
        return res.status(200).send("Consent approved");
      }

      if (payload.startsWith("consent_decline_")) {
        const consentId = payload.replace("consent_decline_", "");
        console.log(`❌ Processing consent decline: ${consentId}`);
        await handleDoctorConsentDecline(consentId, from, messages, value, {
          mode,
          PHONE_ID: ACTIVE_PHONE_ID,
          SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
        });
        return res.status(200).send("Consent declined");
      }

      return res.status(200).send("Template button processed");
    }
  }

  // ─────────────────────────────────────────────────────────────
  // 6️⃣ HANDLE TEXT MESSAGES (FLOW TRIGGERS, CONSENT, ETC.)
  // ─────────────────────────────────────────────────────────────
  if (messages?.type === "text") {
    const profile = value.contacts?.[0]?.profile?.name || "User";
    const from = messages.from;
    const timestamp = messages.timestamp;
    const body = messages?.text?.body || "";
    const id = messages.id;
    const statusId = (statuses && statuses?.id) || "";
    const userType = messages.from === "919820770814" ? "Admin" : "User";
    const replyId = messages?.context?.id || "";
    const messageBody = messages.text?.body ? messages.text.body.trim() : "";

    // ── FLOW BUILDER TEXT TRIGGER ──
    const triggerText = messages.text.body.trim().toLowerCase();
    console.log("FLOW MODEL DB:", FlowModel.db.name);
    console.log("SEARCHING FOR:", triggerText);

    const flow = await FlowModel.findOne({ trigger: triggerText });
    console.log("FOUND FLOW:", flow);
    console.log("TRIGGER TEXT:", triggerText);
    console.log("FLOW FOUND:", flow?._id);

    if (flow) {
      console.log(`🚀 FLOW TRIGGERED: ${flow.name}`);

      // Delete any existing active sessions for this user
      await FlowSessionModel.deleteMany({
        phoneNumber: from,
        status: "active",
      });

      const startNode = flow.nodes.find((n) => n.type === "start");
      if (!startNode) {
        console.log("❌ No start node found in flow");
        return res.status(200).send("No start node");
      }

      const firstEdge = flow.edges.find((e) => e.source === startNode.id);
      if (!firstEdge) {
        console.log("❌ No edge from start node");
        return res.status(200).send("No edge from start");
      }

      const firstNode = flow.nodes.find((n) => n.id === firstEdge.target);
      if (!firstNode) {
        console.log("❌ First node not found");
        return res.status(200).send("First node not found");
      }

      const session = await FlowSessionModel.create({
        phoneNumber: from,
        flowId: flow._id,
        currentNodeId: firstNode.id,
        status: "active",
        mode: mode,
        variables: {},
      });

      await executeNode(session, flow, firstNode, messages, value);
      return res.status(200).send("Flow Started");
    }

    // ── DOCTOR CONSENT MESSAGE ──
    if (messages.text?.body) {
      const isConsentProcessed = await processDoctorConsent(
        messages,
        from,
        messageBody,
        {
          mode,
          PHONE_ID: ACTIVE_PHONE_ID,
          SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
        },
      );
      if (isConsentProcessed) {
        return res.status(200).send("OK");
      }
    }

    // ── LESION FLOW ──
    const normalizedText = normalizeText(messageBody);
    console.log("texttttttttt", normalizedText);
    if (normalizedText === CONSENT_TEXT) {
      console.log("Consent text received. Starting Lesion Flow");
      const patientName = value.contacts?.[0]?.profile?.name || "Patient";
      await sendLanguageSelectionList(from, patientName, messages);
      return res.status(200).send("Language selection sent");
    }

    // ── OTHER TRIGGERS ──
    if (body === "#wazzuppobdemo") {
      return await WazzupPobController.handle(messages, value, req, res);
    }

    if (body === "#demoicimage") {
      console.log("🎨 Image creation trigger received from:", from);
      const iCreateImage = require("./iCreateImage");
      await iCreateImage.sendImageCreationFlow(from);
      return res.status(200).send("Sent image creation flow");
    }

    if (body === "#demoicvideo") {
      console.log("🎬 Video creation trigger from:", from);
      const iCreateVideo = require("./iCreateVideo");
      await iCreateVideo.sendVideoTypeSelection(
        from,
        value.contacts[0]?.profile?.name || "there",
      );
      return res.status(200).send("Sent video type selection");
    }

    // ── DEMO TRIGGER ──
    if (body === "#wazzuppapdemo" || body === "#wazzuppaparisto") {
      resetFlowState(from);
      initFlowState(from, "INITIAL");

      const existingUser = await Whatsapp.findOne({ From: from });

      if (existingUser) {
        updateFlowState(from, "SIGN_IN");
        await sendSignInFlow(
          existingUser.From,
          profile,
          {
            mode,
            PHONE_ID: ACTIVE_PHONE_ID,
            SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
          },
          "Welcome to digiLATERAL's Risk Assessments Test.\nSign-in with your User ID & Password to proceed.",
        );
      } else {
        await sendWhatsAppMessage(
          messages,
          value,
          "Number not registered in our system.",
          {
            mode,
            PHONE_ID: ACTIVE_PHONE_ID,
            SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
          },
        );
      }
      return res.status(200).send("Processed #ASCVD");
    }

    // ── COMPANY TRIGGER ──
    if (body === "wazzupgerd") {
      resetFlowState(from);
      initFlowState(from, "INITIAL");
      const existingUser = await MrModel.findOne({ PhoneNo: from });
      if (existingUser) {
        updateFlowState(from, "SIGNIN");
        await sendSignInFlow(
          from,
          existingUser.MrName || profile,
          {
            mode,
            PHONE_ID: ACTIVE_PHONE_ID,
            SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
          },
          "Welcome to ASCVD 10 year risk calculator.\n Sign in to proceed!",
        );
      } else {
        await sendWhatsAppMessage(
          messages,
          value,
          "Number not registered in our system.",
          {
            mode,
            PHONE_ID: ACTIVE_PHONE_ID,
            SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
          },
        );
      }
      return res.status(200).send("Processed");
    }

    // ── SAVE TEXT MESSAGE ──
    let existingDoc = await WhatsappModel.findOne({ From: from });

    const newMessage = {
      timestamp,
      body,
      status: statuses?.status || "",
      id,
      userType,
      statusId: statusId,
      replyId: replyId,
    };

    if (existingDoc) {
      existingDoc.lastTimeStamp = timestamp;
      if (userType === "User") existingDoc.adminReadLast = false;
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      existingDoc.profile = profile;
      const data = await existingDoc.save();
      const mode = isCompany ? "company" : "demo";
      io.to(mode).emit("UpdateMsg", { dbType: mode, data });
      io.to(mode).emit("StatusChange", { dbType: mode, data });
      io.to(mode).emit("CampaignUpdated", { dbType: mode, data });
    } else {
      const data = await WhatsappModel.create({
        profile: profile,
        From: from,
        lastTimeStamp: timestamp,
        adminReadLast: userType === "User" ? false : "",
        To: value?.metadata?.display_phone_number || "",
        Messages: [newMessage],
        msgCount: [newMessage],
      });
      io.to(mode).emit("UpdateMsg", { dbType: mode, data });
      io.to(mode).emit("StatusChange", { dbType: mode, data });
    }

    return res.status(200).send("Text message processed");
  }
} // End of if (messages?.type === "text")

      
    // ─────────────────────────────────────────────────────────────
    // 4️⃣ DUPLICATE MESSAGE CHECK
    // ─────────────────────────────────────────────────────────────
    if (messages && messages.id) {
      if (global.processedMessages.has(messages.id)) {
        console.log(`⚠️ Duplicate message detected: ${messages.id} - Ignoring`);
        return res.status(200).send("OK");
      }
      global.processedMessages.add(messages.id);
      cleanProcessedMessages();
      console.log(`✅ Processing new message: ${messages.id}`);
    }

    // ─────────────────────────────────────────────────────────────
    // 5️⃣ HANDLE TEMPLATE BUTTON PAYLOADS (WHATSAPP TEMPLATES)
    // ─────────────────────────────────────────────────────────────
    if (messages) {
      let userInput = null;
      const from = messages.from;

      console.log("Messages_Flow", messages);

      if (messages?.button?.payload) {
        const payload = messages.button.payload;
        const buttonText = messages.button.text;
        const timestamp = messages.timestamp;
        const userType = messages.from === "919820770814" ? "Admin" : "User";

        console.log(
          `🔘 Template button clicked - Payload: ${payload}, Text: ${buttonText}`,
        );

        // Save button click
        let buttonDoc = await WhatsappModel.findOne({ From: from });
        const buttonMessage = {
          timestamp,
          body: `Button: ${buttonText}`,
          id: messages.id,
          statusId: (statuses && statuses?.id) || "",
          userType,
          type: "button",
          button: messages.button,
          ...(messages?.context && {
            interactiveMsg: { id: messages?.context?.id, payload: payload },
          }),
        };

        if (buttonDoc) {
          if (buttonDoc.Messages.some((m) => m.id === messages.id)) {
            console.log("⚠️ Button message already saved, skipping:", messages.id);
            return res.status(200).send("Already processed");
          }
          buttonDoc.lastTimeStamp = Number(timestamp);
          if (userType === "User") buttonDoc.adminReadLast = false;
          buttonDoc.Messages.push(buttonMessage);
          buttonDoc.msgCount.push(buttonMessage);
          const data = await buttonDoc.save();
          const dbType = req.query.dbType || req.body?.dbType || "demo";
          io.to(dbType).emit("UpdateMsg", { dbType, data });
          console.log("✅ Button reply UpdateMsg emitted:", from);
        }

        // iCreateVideo buttons
        if (payload === "Create Now" || buttonText === "Create Now") {
          console.log("🎬 Create Now clicked by:", from);
          const iCreateVideo = require("./iCreateVideo");
          await iCreateVideo.sendVideoTypeSelection(
            from,
            value.contacts[0]?.profile?.name || "there",
          );
          return res.status(200).send("Sent doctor video flow");
        }

        if (payload === "Check Pricing" || buttonText === "Check Pricing") {
          console.log("💰 Check Pricing clicked by:", from);
          const iCreateVideo = require("./iCreateVideo");
          await iCreateVideo.sendPricingMessage(from);
          return res.status(200).send("Sent pricing message");
        }

        if (payload === "Try Again") {
          console.log("🔄 Try Again clicked by:", from);
          const iCreateVideo = require("./iCreateVideo");
          await iCreateVideo.sendVideoTypeSelection(
            from,
            value.contacts[0]?.profile?.name || "there",
          );
          return res.status(200).send("Sent video type selection");
        }

        // Handle consent approval/decline
        if (payload.startsWith("consent_approve_")) {
          const consentId = payload.replace("consent_approve_", "");
          console.log(`✅ Processing consent approval: ${consentId}`);
          await handleDoctorConsentApproval(consentId, from, messages, value, {
            mode,
            PHONE_ID: ACTIVE_PHONE_ID,
            SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
          });
          return res.status(200).send("Consent approved");
        }

        if (payload.startsWith("consent_decline_")) {
          const consentId = payload.replace("consent_decline_", "");
          console.log(`❌ Processing consent decline: ${consentId}`);
          await handleDoctorConsentDecline(consentId, from, messages, value, {
            mode,
            PHONE_ID: ACTIVE_PHONE_ID,
            SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
          });
          return res.status(200).send("Consent declined");
        }

        return res.status(200).send("Template button processed");
      }
    }

    // ─────────────────────────────────────────────────────────────
    // 6️⃣ HANDLE TEXT MESSAGES (FLOW TRIGGERS, CONSENT, ETC.)
    // ─────────────────────────────────────────────────────────────
    if (messages?.type === "text") {
      const profile = value.contacts?.[0]?.profile?.name || "User";
      const from = messages.from;
      const timestamp = messages.timestamp;
      const body = messages?.text?.body || "";
      const id = messages.id;
      const statusId = (statuses && statuses?.id) || "";
      const userType = messages.from === "919820770814" ? "Admin" : "User";
      const replyId = messages?.context?.id || "";
      const messageBody = messages.text?.body ? messages.text.body.trim() : "";

      // ── FLOW BUILDER TEXT TRIGGER ──
      const triggerText = messages.text.body.trim().toLowerCase();
      console.log("FLOW MODEL DB:", FlowModel.db.name);
      console.log("SEARCHING FOR:", triggerText);

      const flow = await FlowModel.findOne({ trigger: triggerText });
      console.log("FOUND FLOW:", flow);
      console.log("TRIGGER TEXT:", triggerText);
      console.log("FLOW FOUND:", flow?._id);

      if (flow) {
        console.log(`🚀 FLOW TRIGGERED: ${flow.name}`);

        // Delete any existing active sessions for this user
        await FlowSessionModel.deleteMany({
          phoneNumber: from,
          status: "active",
        });

        const startNode = flow.nodes.find((n) => n.type === "start");
        if (!startNode) {
          console.log("❌ No start node found in flow");
          return res.status(200).send("No start node");
        }

        const firstEdge = flow.edges.find((e) => e.source === startNode.id);
        if (!firstEdge) {
          console.log("❌ No edge from start node");
          return res.status(200).send("No edge from start");
        }

        const firstNode = flow.nodes.find((n) => n.id === firstEdge.target);
        if (!firstNode) {
          console.log("❌ First node not found");
          return res.status(200).send("First node not found");
        }

        const session = await FlowSessionModel.create({
          phoneNumber: from,
          flowId: flow._id,
          currentNodeId: firstNode.id,
          status: "active",
          mode: mode,
          variables: {},
        });

        await executeNode(session, flow, firstNode, messages, value);
        return res.status(200).send("Flow Started");
      }

      // ── DOCTOR CONSENT MESSAGE ──
      if (messages.text?.body) {
        const isConsentProcessed = await processDoctorConsent(
          messages,
          from,
          messageBody,
          {
            mode,
            PHONE_ID: ACTIVE_PHONE_ID,
            SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
          },
        );
        if (isConsentProcessed) {
          return res.status(200).send("OK");
        }
      }

      // ── LESION FLOW ──
      const normalizedText = normalizeText(messageBody);
      console.log("texttttttttt", normalizedText);
      if (normalizedText === CONSENT_TEXT) {
        console.log("Consent text received. Starting Lesion Flow");
        const patientName = value.contacts?.[0]?.profile?.name || "Patient";
        await sendLanguageSelectionList(from, patientName, messages);
        return res.status(200).send("Language selection sent");
      }

      // ── OTHER TRIGGERS ──
      if (body === "#wazzuppobdemo") {
        return await WazzupPobController.handle(messages, value, req, res);
      }

      if (body === "#demoicimage") {
        console.log("🎨 Image creation trigger received from:", from);
        const iCreateImage = require("./iCreateImage");
        await iCreateImage.sendImageCreationFlow(from);
        return res.status(200).send("Sent image creation flow");
      }

      if (body === "#demoicvideo") {
        console.log("🎬 Video creation trigger from:", from);
        const iCreateVideo = require("./iCreateVideo");
        await iCreateVideo.sendVideoTypeSelection(
          from,
          value.contacts[0]?.profile?.name || "there",
        );
        return res.status(200).send("Sent video type selection");
      }

      // ── DEMO TRIGGER ──
      if (body === "#wazzuppapdemo" || body === "#wazzuppaparisto") {
        resetFlowState(from);
        initFlowState(from, "INITIAL");

        const existingUser = await Whatsapp.findOne({ From: from });

        if (existingUser) {
          updateFlowState(from, "SIGN_IN");
          await sendSignInFlow(
            existingUser.From,
            profile,
            {
              mode,
              PHONE_ID: ACTIVE_PHONE_ID,
              SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
            },
            "Welcome to digiLATERAL's Risk Assessments Test.\nSign-in with your User ID & Password to proceed.",
          );
        } else {
          await sendWhatsAppMessage(
            messages,
            value,
            "Number not registered in our system.",
            {
              mode,
              PHONE_ID: ACTIVE_PHONE_ID,
              SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
            },
          );
        }
        return res.status(200).send("Processed #ASCVD");
      }

      // ── COMPANY TRIGGER ──
      if (body === "wazzupgerd") {
        resetFlowState(from);
        initFlowState(from, "INITIAL");
        const existingUser = await MrModel.findOne({ PhoneNo: from });
        if (existingUser) {
          updateFlowState(from, "SIGNIN");
          await sendSignInFlow(
            from,
            existingUser.MrName || profile,
            {
              mode,
              PHONE_ID: ACTIVE_PHONE_ID,
              SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
            },
            "Welcome to ASCVD 10 year risk calculator.\n Sign in to proceed!",
          );
        } else {
          await sendWhatsAppMessage(
            messages,
            value,
            "Number not registered in our system.",
            {
              mode,
              PHONE_ID: ACTIVE_PHONE_ID,
              SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
            },
          );
        }
        return res.status(200).send("Processed");
      }

      // ── SAVE TEXT MESSAGE ──
      let existingDoc = await WhatsappModel.findOne({ From: from });

      const newMessage = {
        timestamp,
        body,
        status: statuses?.status || "",
        id,
        userType,
        statusId: statusId,
        replyId: replyId,
      };

      if (existingDoc) {
        existingDoc.lastTimeStamp = timestamp;
        if (userType === "User") existingDoc.adminReadLast = false;
        existingDoc.Messages.push(newMessage);
        existingDoc.msgCount.push(newMessage);
        existingDoc.profile = profile;
        const data = await existingDoc.save();
        const mode = isCompany ? "company" : "demo";
        io.to(mode).emit("UpdateMsg", { dbType: mode, data });
        io.to(mode).emit("StatusChange", { dbType: mode, data });
        io.to(mode).emit("CampaignUpdated", { dbType: mode, data });
      } else {
        const data = await WhatsappModel.create({
          profile: profile,
          From: from,
          lastTimeStamp: timestamp,
          adminReadLast: userType === "User" ? false : "",
          To: value?.metadata?.display_phone_number || "",
          Messages: [newMessage],
          msgCount: [newMessage],
        });
        const dbType = req.query.dbType || req.body?.dbType || "demo";
        io.to(dbType).emit("UpdateMsg", { dbType, data });
        io.to(dbType).emit("StatusChange", { dbType, data });
      }
    }

    // ─────────────────────────────────────────────────────────────
    // 7️⃣ HANDLE INTERACTIVE REPLIES (LIST, BUTTON, NFM)
    // ─────────────────────────────────────────────────────────────
    if (
      messages?.interactive?.type === "list_reply" ||
      messages?.interactive?.type === "button_reply" ||
      messages?.interactive?.type === "nfm_reply"
    ) {
      // Skip template buttons (already handled above)
      if (messages.type === "button" && messages?.button?.payload) {
        console.log("⏭ Skipping generic interactive handler for template button:", messages.id);
        return res.status(200).send("OK");
      }

      // ── LESIO LANGUAGE SELECTION ──
      if (
        messages?.interactive?.type === "list_reply" &&
        messages.interactive.list_reply?.id?.startsWith("lang_")
      ) {
        const selectedId = messages.interactive.list_reply.id;
        const patientName = value.contacts?.[0]?.profile?.name || "Patient";
        console.log(`🦷 LESIO Language selected: ${selectedId}`);

        global.lesioLangStore ??= {};
        global.lesioLangStore[from] = selectedId === "lang_hi" ? "hi" : "en";

        if (selectedId === "lang_en") {
          setTimeout(async () => {
            await sendLesioEngFlow(from, patientName, messages, value);
          }, 500);
        }

        if (selectedId === "lang_hi") {
          setTimeout(async () => {
            await sendLesioHindFlow(from, patientName, messages, value);
          }, 500);
        }

        return res.status(200).send("LESIO language handled");
      }

      // ── SAVE INTERACTIVE REPLY ──
      let existingDoc = await Whatsapp.findOne({ From: messages.from });
      const timestamp = messages?.timestamp;
      const userType = messages?.from === "919820770814" ? "Admin" : "User";
      let body = "*Interactive Message Reply*";

      if (messages?.interactive?.type === "button_reply") {
        body = "*Interactive Button Reply*";
      } else if (messages?.interactive?.type === "nfm_reply") {
        body = "*Interactive Flow Reply*";
      }

      const newMessage = {
        timestamp: timestamp,
        body,
        id: messages.id,
        statusId: (statuses && statuses?.id) || "",
        userType,
        ...(messages?.context && {
          interactiveMsg: {
            id: messages.context.id,
            reply: messages.interactive,
          },
        }),
      };

      if (existingDoc) {
        existingDoc.lastTimeStamp = timestamp;
        existingDoc.Messages.push(newMessage);
        existingDoc.msgCount.push(newMessage);
        const data = await existingDoc.save();
        const dbType = req.query.dbType || req.body?.dbType || "demo";
        io.to(dbType).emit("UpdateMsg", { dbType, data });
        io.to(dbType).emit("StatusChange", { dbType, data });
      }

      // ── NFM REPLY HANDLING ──
      const flowName = messages?.interactive?.nfm_reply?.name;
      console.log("FLowName", flowName);
      const response = messages?.interactive?.nfm_reply?.response_json;
      let flowToken;

      if (response) {
        try {
          const parsed = JSON?.parse(response);
          flowToken = parsed?.flow_token;

          // ── LESIO FLOW HANDLER ──
          if (flowToken === "LESIO" && flowName === "flow") {
            try {
              console.log("🦷 LESIO Flow Response Received");

              let actualFormData = null;

              if (global.tempLesioStore) {
                const availableData = global.tempLesioStore.filter(
                  (item) =>
                    item.status === "data_submitted" &&
                    Date.now() - new Date(item.timestamp).getTime() < 10 * 60 * 1000,
                );

                if (availableData.length > 0) {
                  const latestData = availableData[availableData.length - 1];
                  actualFormData = latestData.formData;
                  global.tempLesioStore = global.tempLesioStore.filter(
                    (item) => item.sessionKey !== latestData.sessionKey,
                  );
                  console.log("📦 LESIO actual form data:", actualFormData);
                }
              }

              if (!actualFormData) {
                console.error("❌ LESIO form data missing");
                return res.status(200).send("LESIO data missing");
              }

              const lang = actualFormData.report_lang || global.lesioLangStore?.[from] || "en";
              actualFormData = { ...actualFormData, report_lang: lang };

              const result = await calculateAndSendLesioPdf(actualFormData, messages, from);

              if (result?.success) {
                console.log("✅ LESIO calculation + PDF sent");
              } else {
                console.error("❌ LESIO calculation failed", result);
              }

              return res.status(200).send("LESIO processed");
            } catch (err) {
              console.error("❌ LESIO error:", err);
              return res.status(200).send("LESIO error handled");
            }
          }

          // ── POB FLOWS ──
          if (
            flowToken &&
            (flowToken.startsWith("SignInPOB") ||
              flowToken.startsWith("AddChemist") ||
              flowToken.startsWith("AddPobForm") ||
              flowToken.startsWith("ViewPobList") ||
              flowToken.startsWith("CreateImage") ||
              flowToken.startsWith("KidneyVideo") ||
              flowToken.startsWith("DoctorVideo"))
          ) {
            console.log("🔄 POB flow - skipping session validation");
            await WazzupPobController.handlePobFlowCompletion(from, flowToken, parsed);
            return res.status(200).send("POB flow completed");
          }

          // ── SIGNIN FLOW ──
          if (flowToken === "SignIn" && flowName === "flow") {
            console.log("SignIn Flow Response Received:", parsed);

            let hasInvalidCredentials = false;
            if (global.tempSignInStore && global.tempSignInStore.length > 0) {
              const invalidAttempts = global.tempSignInStore.filter(
                (item) =>
                  item.status === "invalid_credentials" &&
                  Date.now() - new Date(item.timestamp).getTime() < 2 * 60 * 1000,
              );

              if (invalidAttempts.length > 0) {
                hasInvalidCredentials = true;
                const recentInvalid = invalidAttempts[invalidAttempts.length - 1];
                console.log("❌ Invalid credentials detected:", recentInvalid.reason);

                invalidAttempts.forEach((attempt) => {
                  attempt.status = "processed_invalid";
                });

                setTimeout(async () => {
                  await sendSignInFlow(from, "User");
                }, 2000);

                return res.status(200).send("Invalid credentials");
              }
            }

            let signInData = null;
            let mrUser = null;

            if (global.tempSignInStore && global.tempSignInStore.length > 0) {
              const availableData = global.tempSignInStore.filter(
                (item) =>
                  item.status === "data_submitted" &&
                  Date.now() - new Date(item.timestamp).getTime() < 10 * 60 * 1000,
              );

              if (availableData.length > 0) {
                const latestData = availableData[availableData.length - 1];
                signInData = latestData.formData;
                mrUser = latestData.mrData;
                latestData.status = "processed";
                console.log("✅ Retrieved SignIn data from global storage");
              }
            }

            if (!signInData || !mrUser) {
              console.error("❌ No valid SignIn session data found");
              if (hasInvalidCredentials) {
                console.log("⏭️ Skipping flow send - already handled invalid credentials");
                return res.status(200).send("Invalid credentials handled");
              }
              return res.status(200).send("No data found");
            }

            await createSession(from, mode);
            console.log("✅ SignIn successful for MR:", mrUser.MrName);
            updateFlowState(from, "DOCTOR_DETAILS");
            await MrModel.findByIdAndUpdate(mrUser._id, { PhoneNo: from });

            const activeDoctorInMr = mrUser?.DoctorDetails?.find(
              (doctor) => doctor.active === true,
            );

            let hasValidDoctorWithConsent = false;
            let activeDoctor = null;

            if (activeDoctorInMr) {
              const doctorConsent = await DoctorConsent.findOne({
                phoneNumber: activeDoctorInMr.doctorPhoneNo,
                mrPhoneNumber: from,
                consentStatus: "approved",
                isActive: true,
              });

              if (doctorConsent) {
                hasValidDoctorWithConsent = true;
                activeDoctor = activeDoctorInMr;
                console.log(`✅ Active doctor ${activeDoctorInMr.doctorName} has valid consent`);
              } else {
                console.log(`⚠️ Doctor ${activeDoctorInMr.doctorName} has active=true but no valid consent. Fixing...`);
                activeDoctorInMr.active = false;
                await mrUser.save();
              }
            }

            if (!hasValidDoctorWithConsent) {
              console.log("❌ No active doctor with valid consent found, sending doctor details flow");
              updateFlowState(from, "DOCTOR_DETAILS");

              setTimeout(async () => {
                await sendDoctorDetailsFlow(from, mrUser.MrName, {
                  mode,
                  PHONE_ID: ACTIVE_PHONE_ID,
                  SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
                });
              }, 2000);
            } else {
              console.log("✅ Active doctor with valid consent found, proceeding to assessment menu");
              updateFlowState(from, "ASSESSMENT_MENU");

              setTimeout(async () => {
                if (mode === "company") {
                  updateFlowState(from, "ASSESSMENT_IN_PROGRESS", "FSSG");
                  await sendGerdFssgFlow(from, mrUser.MrName, {
                    mode,
                    PHONE_ID: ACTIVE_PHONE_ID,
                    SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
                  });
                } else {
                  await sendAssessmentMenuList(from, mrUser.MrName, messages, {
                    mode,
                    PHONE_ID: ACTIVE_PHONE_ID,
                    SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
                  });
                }
              }, 3000);
            }

            return res.status(200).send("SignIn processed");
          }

          // ── DOCTOR DETAILS FLOW ──
          if (flowToken === "DoctorDetails" && flowName === "flow") {
            console.log("DoctorDetails Flow Response Received:", parsed);

            let doctorData = null;

            if (global.tempDoctorStore && global.tempDoctorStore.length > 0) {
              const availableData = global.tempDoctorStore.filter(
                (item) =>
                  item.status === "data_submitted" &&
                  Date.now() - new Date(item.timestamp).getTime() < 10 * 60 * 1000,
              );

              if (availableData.length > 0) {
                const latestData = availableData[availableData.length - 1];
                doctorData = latestData.formData;
                global.tempDoctorStore = global.tempDoctorStore.filter(
                  (item) => item.sessionKey !== latestData.sessionKey,
                );
                console.log("📋 Retrieved Doctor details from global storage");
              }
            }

            if (!doctorData) {
              console.error("❌ No DoctorDetails session data found");
              return res.status(200).send("No doctor data");
            }

            const mrUser = await MrModel.findOne({ PhoneNo: from });

            if (!mrUser) {
              await sendWhatsAppMessage(
                messages,
                value,
                `❌ User session expired. Please send #ASCVD to start again.`,
              );
              return res.status(200).send("User not found");
            }

            const sessionValid = await isSessionValid(from, mode);
            if (!sessionValid) {
              await createSession(from, mode);
            }

            const newDoctorDetails = {
              doctorName: doctorData.docName,
              doctorCode: doctorData.docCode,
              doctorPhoneNo: doctorData.docPhone,
              doctorSpeciality: doctorData.docSpec,
              doctorCity: doctorData.docCity,
              active: true,
              addedAt: new Date(),
              sessionStartTime: new Date(),
              data: [],
            };

            if (!mrUser.DoctorDetails) {
              mrUser.DoctorDetails = [newDoctorDetails];
            } else if (Array.isArray(mrUser.DoctorDetails)) {
              mrUser.DoctorDetails.push(newDoctorDetails);
            } else {
              const existingDoctor = { ...mrUser.DoctorDetails, active: false };
              mrUser.DoctorDetails = [existingDoctor, newDoctorDetails];
            }

            await mrUser.save();
            console.log("✅ New doctor details saved for MR:", mrUser.MrName);

            const activeDoctor = getActiveDoctor(mrUser);

            if (activeDoctor) {
              const doctorPhoneNo = activeDoctor.doctorPhoneNo;
              const doctorName = activeDoctor.doctorName;
              const companyName = mrUser?.CompanyName || "Healthcare Provider";

              await sendDoctorConsentRequest(
                doctorPhoneNo,
                doctorName,
                companyName,
                from,
                {
                  mode,
                  PHONE_ID: ACTIVE_PHONE_ID,
                  SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
                },
              );

              await sendWhatsAppMessage(
                messages,
                value,
                `📋 *Doctor Details Submitted*\n\n⏳ Doctor Consent Awaited.\nPlease wait for doctors consent to proceed with assessments.`,
                {
                  mode,
                  PHONE_ID: ACTIVE_PHONE_ID,
                  SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
                },
              );

              updateFlowState(from, "WAITING_DOCTOR_CONSENT");
              console.log(`✅ Doctor consent request sent to ${doctorPhoneNo} for MR ${from}`);
            }

            return res.status(200).send("DoctorDetails processed");
          }

          // ── ASCVD FLOW ──
          if (flowToken === "ASCVD" && flowName === "flow") {
            console.log("ASCVD Flow Response Received:", parsed);

            let actualFormData = null;

            try {
              const tempSession = await FlowSessionModel.findOne({
                flowToken: "ASCVD",
                isActive: true,
                "sessionData.status": "data_submitted",
              }).sort({ createdAt: -1 });

              if (tempSession && tempSession.sessionData?.get("actualFormData")) {
                actualFormData = tempSession.sessionData.get("actualFormData");
                tempSession.sessionData.set("status", "processed");
                tempSession.sessionData.set("phoneNumber", from);
                tempSession.isActive = false;
                await tempSession.save();
                console.log("📋 Retrieved form data from FlowSessionModel");
              }
            } catch (dbError) {
              console.error("Database retrieval error:", dbError);
            }

            if (!actualFormData && global.tempAscvdStore) {
              const availableData = global.tempAscvdStore.filter(
                (item) =>
                  item.status === "data_submitted" &&
                  Date.now() - new Date(item.timestamp).getTime() < 10 * 60 * 1000,
              );

              if (availableData.length > 0) {
                const latestData = availableData[availableData.length - 1];
                actualFormData = latestData.formData;
                global.tempAscvdStore = global.tempAscvdStore.filter(
                  (item) => item.sessionKey !== latestData.sessionKey,
                );
                console.log("📦 Retrieved form data from global storage");
              }
            }

            if (!actualFormData) {
              console.error("❌ No temporary session data found for ASCVD flow");
              return res.status(200).send("No data");
            }

            const mrUser = await MrModel.findOne({ PhoneNo: from });

            if (mrUser) {
              const patientPhoneNo = actualFormData.patientPhoneNo || actualFormData.PhoneNo || null;

              const calculationResult = await calculateAndSendAscvdPdf(
                actualFormData,
                mrUser,
                messages,
                from,
                patientPhoneNo,
              );

              const patientId = calculationResult.patientId || "#001";

              if (calculationResult.success) {
                storeAssessmentContext(from, "ASCVD");
                console.log("🎉 ASCVD calculation and PDF sent successfully");

                const activeDoctor = getActiveDoctor(mrUser);
                if (activeDoctor) {
                  const doctorIndex = mrUser.DoctorDetails.findIndex(
                    (doctor) => doctor.active === true,
                  );

                  if (doctorIndex !== -1) {
                    if (!mrUser.DoctorDetails[doctorIndex].data) {
                      mrUser.DoctorDetails[doctorIndex].data = [];
                    }

                    mrUser.DoctorDetails[doctorIndex].data.push({
                      type: "ascvd",
                      submittedAt: new Date(),
                      timestamp: messages.timestamp,
                      patientPhoneNo: patientPhoneNo,
                      patientId: calculationResult.patientId,
                      formData: actualFormData,
                      riskScore: calculationResult.riskScore,
                      riskCategory: calculationResult.riskCategory,
                      calculationId: calculationResult.calculationId,
                      pdfFileName: calculationResult.pdfFileName,
                      pdfUrl: calculationResult.pdfUrl,
                      patientNotified: calculationResult.patientNotified,
                      doctorNotified: calculationResult.doctorNotified,
                      status: "completed",
                    });

                    await mrUser.save();
                    updateFlowState(from, "ASSESSMENT_COMPLETE");
                    storeAssessmentContext(from, "ASCVD");
                    console.log("✅ Assessment data saved to active doctor's record");
                  }
                }

                setTimeout(async () => {
                  await sendAssessmentCompletionButtons(
                    from,
                    "ASCVD",
                    messages,
                    statuses,
                    patientId,
                  );
                }, 3000);
              } else {
                console.log("⚠️ ASCVD calculation failed, but data saved for manual processing");
                setTimeout(async () => {
                  await sendAssessmentCompletionButtons(
                    from,
                    "ASCVD",
                    messages,
                    statuses,
                    patientId,
                  );
                }, 2000);
              }
            } else {
              console.error("❌ MR user not found with phone number:", from);
              await sendWhatsAppMessage(
                messages,
                value,
                `❌ Error: Phone number ${from} is not registered in our system.\n\nPlease contact support for assistance.`,
              );
            }

            return res.status(200).send("ASCVD processed");
          }

          // ── COPD FLOW ──
          if (flowToken === "COPD" && flowName === "flow") {
            try {
              console.log("COPD Flow Response Received");

              let actualFormData = null;

              if (global.tempCopdStore) {
                const availableData = global.tempCopdStore.filter(
                  (item) =>
                    item.status === "data_submitted" &&
                    Date.now() - new Date(item.timestamp).getTime() < 10 * 60 * 1000,
                );

                if (availableData.length > 0) {
                  const latestData = availableData[availableData.length - 1];
                  actualFormData = latestData.formData;
                  global.tempCopdStore = global.tempCopdStore.filter(
                    (item) => item.sessionKey !== latestData.sessionKey,
                  );
                  console.log("📦 Retrieved COPD form data:", actualFormData);
                }
              }

              if (!actualFormData) {
                console.error("❌ No COPD session data found");
                return res.status(200).send("No data");
              }

              const mrUser = await MrModel.findOne({ PhoneNo: from });

              if (mrUser) {
                const patientPhoneNo = actualFormData.phone_number;

                const calculationResult = await calculateAndSendCopdPdf(
                  actualFormData,
                  mrUser,
                  messages,
                  from,
                  patientPhoneNo,
                );

                if (calculationResult.success) {
                  storeAssessmentContext(from, "COPD");
                  console.log("🎉 COPD calculation and PDF sent successfully");

                  const activeDoctor = getActiveDoctor(mrUser);
                  if (activeDoctor) {
                    const doctorIndex = mrUser.DoctorDetails.findIndex(
                      (doctor) => doctor.active === true,
                    );

                    if (doctorIndex !== -1) {
                      if (!mrUser.DoctorDetails[doctorIndex].data) {
                        mrUser.DoctorDetails[doctorIndex].data = [];
                      }

                      mrUser.DoctorDetails[doctorIndex].data.push({
                        type: "copd",
                        submittedAt: new Date(),
                        timestamp: messages.timestamp,
                        patientPhoneNo: patientPhoneNo,
                        patientId: calculationResult.patientId,
                        formData: actualFormData,
                        riskScore: calculationResult.riskScore,
                        riskCategory: calculationResult.riskCategory,
                        calculationId: calculationResult.calculationId,
                        pdfFileName: calculationResult.pdfFileName,
                        pdfUrl: calculationResult.pdfUrl,
                        patientNotified: calculationResult.patientNotified,
                        doctorNotified: calculationResult.doctorNotified,
                        status: "completed",
                      });

                      await mrUser.save();
                      updateFlowState(from, "ASSESSMENT_COMPLETE");
                      storeAssessmentContext(from, "COPD");
                      console.log("✅ COPD assessment saved to active doctor's record");
                    }
                  }

                  setTimeout(async () => {
                    await sendAssessmentCompletionButtons(
                      from,
                      "COPD",
                      messages,
                      statuses,
                      calculationResult.patientId,
                    );
                  }, 3000);
                } else {
                  console.log("  COPD calculation failed");
                  setTimeout(async () => {
                    await sendAssessmentCompletionButtons(
                      from,
                      "COPD",
                      messages,
                      statuses,
                      calculationResult.patientId,
                    );
                  }, 2000);
                }
              } else {
                console.error("❌ MR user not found:", from);
              }

              return res.status(200).send("COPD processed");
            } catch (error) {
              console.error("❌ Error processing COPD data:", error);
              return res.status(200).send("COPD error");
            }
          }

          // ── GERD FLOW ──
          if (flowToken === "GERD" && flowName === "flow") {
            try {
              console.log("GERD Flow Response Received:", parsed);

              let actualFormData = null;

              try {
                const tempSession = await FlowSessionModel.findOne({
                  flowToken: "GERD",
                  isActive: true,
                  "sessionData.status": "data_submitted",
                }).sort({ createdAt: -1 });

                if (tempSession && tempSession.sessionData?.get("actualFormData")) {
                  actualFormData = tempSession.sessionData.get("actualFormData");
                  tempSession.sessionData.set("status", "processed");
                  tempSession.sessionData.set("phoneNumber", from);
                  tempSession.isActive = false;
                  await tempSession.save();
                  console.log("📋 Retrieved GERD form data from FlowSessionModel");
                }
              } catch (dbError) {
                console.error("Database retrieval error:", dbError);
              }

              if (!actualFormData && global.tempGerdStore) {
                const availableData = global.tempGerdStore.filter(
                  (item) =>
                    item.status === "data_submitted" &&
                    Date.now() - new Date(item.timestamp).getTime() < 10 * 60 * 1000,
                );

                if (availableData.length > 0) {
                  const latestData = availableData[availableData.length - 1];
                  actualFormData = latestData.formData;
                  global.tempGerdStore = global.tempGerdStore.filter(
                    (item) => item.sessionKey !== latestData.sessionKey,
                  );
                  console.log("📦 Retrieved GERD form data from global storage");
                }
              }

              if (!actualFormData) {
                console.error("❌ No temporary session data found for GERD flow");
                return res.status(200).send("No data");
              }

              const mrUser = await MrModel.findOne({ PhoneNo: from });

              if (mrUser) {
                const patientPhoneNo = actualFormData.patientPhoneNo || actualFormData.PhoneNo || null;

                const calculationResult = await calculateAndSendGerdPdf(
                  actualFormData,
                  mrUser,
                  messages,
                  from,
                  patientPhoneNo,
                );

                const patientId = calculationResult.patientId || "#001";

                if (calculationResult.success) {
                  storeAssessmentContext(from, "GERD");
                  console.log("🎉 GERD calculation and PDF sent successfully");

                  const activeDoctor = getActiveDoctor(mrUser);
                  if (activeDoctor) {
                    const doctorIndex = mrUser.DoctorDetails.findIndex(
                      (doctor) => doctor.active === true,
                    );

                    if (doctorIndex !== -1) {
                      if (!mrUser.DoctorDetails[doctorIndex].data) {
                        mrUser.DoctorDetails[doctorIndex].data = [];
                      }

                      mrUser.DoctorDetails[doctorIndex].data.push({
                        type: "gerd",
                        submittedAt: new Date(),
                        timestamp: messages.timestamp,
                        patientPhoneNo: patientPhoneNo,
                        patientId: calculationResult.patientId,
                        formData: actualFormData,
                        riskScore: calculationResult.riskScore,
                        riskCategory: calculationResult.riskCategory,
                        calculationId: calculationResult.calculationId,
                        pdfFileName: calculationResult.pdfFileName,
                        pdfUrl: calculationResult.pdfUrl,
                        patientNotified: calculationResult.patientNotified,
                        doctorNotified: calculationResult.doctorNotified,
                        status: "completed",
                      });

                      await mrUser.save();
                      console.log("✅ GERD assessment saved to active doctor's record");
                    }
                  }

                  setTimeout(async () => {
                    await sendAssessmentCompletionButtons(
                      from,
                      "GERD",
                      messages,
                      statuses,
                      patientId,
                    );
                  }, 3000);
                } else {
                  console.log("⚠️ GERD calculation failed, but saving data for manual review");
                  setTimeout(async () => {
                    await sendAssessmentCompletionButtons(
                      from,
                      "GERD",
                      messages,
                      statuses,
                      patientId,
                    );
                  }, 2000);
                }
              } else {
                console.error("❌ MR user not found with phone number:", from);
                await sendWhatsAppMessage(
                  messages,
                  null,
                  `❌ Error: Phone number ${from} is not registered in our system.\n\nPlease contact support for assistance.`,
                );
              }

              return res.status(200).send("GERD processed");
            } catch (error) {
              console.error("❌ Error processing GERD data:", error);
              return res.status(200).send("GERD error");
            }
          }

          // ── FSSG FLOW ──
          if (flowToken === "FSSG" && flowName === "flow") {
            try {
              console.log("FSSG Flow Response Received:", parsed);

              let actualFormData = null;

              try {
                const tempSession = await FlowSessionModel.findOne({
                  flowToken: "FSSG",
                  isActive: true,
                  "sessionData.status": "data_submitted",
                }).sort({ createdAt: -1 });

                if (tempSession && tempSession.sessionData?.get("actualFormData")) {
                  actualFormData = tempSession.sessionData.get("actualFormData");
                  tempSession.sessionData.set("status", "processed");
                  tempSession.sessionData.set("phoneNumber", from);
                  tempSession.isActive = false;
                  await tempSession.save();
                  console.log("📋 Retrieved FSSG form data from FlowSessionModel");
                }
              } catch (dbError) {
                console.error("Database retrieval error:", dbError);
              }

              if (!actualFormData && global.tempGerdStore) {
                const availableData = global.tempGerdStore.filter(
                  (item) =>
                    item.status === "data_submitted" &&
                    Date.now() - new Date(item.timestamp).getTime() < 10 * 60 * 1000,
                );

                if (availableData.length > 0) {
                  const latestData = availableData[availableData.length - 1];
                  actualFormData = latestData.formData;
                  global.tempGerdStore = global.tempGerdStore.filter(
                    (item) => item.sessionKey !== latestData.sessionKey,
                  );
                  console.log("📦 Retrieved FSSG form data from global storage");
                }
              }

              if (!actualFormData) {
                console.error("❌ No temporary session data found for FSSG flow");
                return res.status(200).send("No data");
              }

              const mrUser = await MrModel.findOne({ PhoneNo: from });

              if (mrUser) {
                const activeCreds = {
                  mode,
                  PHONE_ID: ACTIVE_PHONE_ID,
                  SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
                };

                const patientPhoneNo = actualFormData.phone_number || actualFormData.PhoneNo || null;

                const calculationResult = await calculateAndSendGerdFssgPdf(
                  actualFormData,
                  mrUser,
                  messages,
                  from,
                  patientPhoneNo,
                  activeCreds,
                );

                const patientId = calculationResult.patientId || "#001";

                if (calculationResult.success) {
                  console.log("🎉 FSSG calculation and PDF sent successfully");

                  const activeDoctor = getActiveDoctor(mrUser);
                  if (activeDoctor) {
                    const doctorIndex = mrUser.DoctorDetails.findIndex(
                      (doctor) => doctor.active === true,
                    );

                    if (doctorIndex !== -1) {
                      if (!mrUser.DoctorDetails[doctorIndex].data) {
                        mrUser.DoctorDetails[doctorIndex].data = [];
                      }

                      mrUser.DoctorDetails[doctorIndex].data.push({
                        type: "gerd",
                        submittedAt: new Date(),
                        timestamp: messages.timestamp,
                        patientPhoneNo: patientPhoneNo,
                        patientId: calculationResult.patientId,
                        formData: actualFormData,
                        riskScore: calculationResult.total_score,
                        riskCategory: calculationResult.risk_status,
                        calculationId: calculationResult.calculationId,
                        pdfFileName: calculationResult.pdfFileName,
                        pdfUrl: calculationResult.pdfUrl,
                        patientNotified: calculationResult.patientNotified,
                        doctorNotified: calculationResult.doctorNotified,
                        status: "completed",
                      });

                      await mrUser.save();
                      updateFlowState(from, "ASSESSMENT_COMPLETE");
                      storeAssessmentContext(from, "FSSG");
                      console.log("✅ FSSG assessment saved to active doctor's record");
                    }
                  }

                  setTimeout(async () => {
                    await sendAssessmentCompletionButtons(
                      from,
                      "FSSG",
                      messages,
                      statuses,
                      patientId,
                      activeCreds,
                    );
                  }, 3000);
                } else {
                  console.log("⚠️ FSSG calculation failed");
                  setTimeout(async () => {
                    await sendAssessmentCompletionButtons(
                      from,
                      "FSSG",
                      messages,
                      statuses,
                      patientId,
                      activeCreds,
                    );
                  }, 2000);
                }
              } else {
                console.error("❌ MR user not found with phone number:", from);
                await sendWhatsAppMessage(
                  messages,
                  null,
                  `❌ Error: Phone number ${from} is not registered in our system.\n\nPlease contact support for assistance.`,
                );
              }

              return res.status(200).send("FSSG processed");
            } catch (error) {
              console.error("❌ Error processing FSSG data:", error);
              return res.status(200).send("FSSG error");
            }
          }

          // ── OSDI FLOW ──
          if (flowToken === "OSDI" && flowName === "flow") {
            try {
              console.log("OSDI Flow Response Received:", parsed);

              let actualFormData = null;

              if (global.tempOsdiStore) {
                const availableData = global.tempOsdiStore.filter(
                  (item) =>
                    item.status === "data_submitted" &&
                    Date.now() - new Date(item.timestamp).getTime() < 10 * 60 * 1000,
                );

                if (availableData.length > 0) {
                  const latestData = availableData[availableData.length - 1];
                  actualFormData = latestData.formData;
                  global.tempOsdiStore = global.tempOsdiStore.filter(
                    (item) => item.sessionKey !== latestData.sessionKey,
                  );
                  console.log("📦 Retrieved Osdi form data:", actualFormData);
                }
              }

              if (!actualFormData) {
                console.error("❌ No Osdi session data found");
                return res.status(200).send("No data");
              }

              const mrUser = await MrModel.findOne({ PhoneNo: from });

              if (mrUser) {
                const patientPhoneNo = actualFormData.phone_number;

                const calculationResult = await calculateAndSendOsdiPdf(
                  actualFormData,
                  mrUser,
                  messages,
                  from,
                  patientPhoneNo,
                );

                if (calculationResult.success) {
                  storeAssessmentContext(from, "OSDI");
                  console.log("🎉 OSDI calculation and PDF sent successfully");

                  const activeDoctor = getActiveDoctor(mrUser);
                  if (activeDoctor) {
                    const doctorIndex = mrUser.DoctorDetails.findIndex(
                      (doctor) => doctor.active === true,
                    );

                    if (doctorIndex !== -1) {
                      if (!mrUser.DoctorDetails[doctorIndex].data) {
                        mrUser.DoctorDetails[doctorIndex].data = [];
                      }

                      mrUser.DoctorDetails[doctorIndex].data.push({
                        type: "osdi",
                        submittedAt: new Date(),
                        timestamp: messages.timestamp,
                        patientPhoneNo: patientPhoneNo,
                        patientId: calculationResult.patientId,
                        formData: actualFormData,
                        riskScore: calculationResult.osdiScore,
                        riskCategory: calculationResult.osdiCategory,
                        calculationId: calculationResult.calculationId,
                        pdfFileName: calculationResult.pdfFileName,
                        pdfUrl: calculationResult.pdfUrl,
                        patientNotified: calculationResult.patientNotified,
                        doctorNotified: calculationResult.doctorNotified,
                        status: "completed",
                      });

                      await mrUser.save();
                      updateFlowState(from, "ASSESSMENT_COMPLETE");
                      storeAssessmentContext(from, "OSDI");
                      console.log("✅ OSDI assessment saved to active doctor's record");
                    }
                  }

                  setTimeout(async () => {
                    await sendAssessmentCompletionButtons(
                      from,
                      "OSDI",
                      messages,
                      statuses,
                      calculationResult.patientId,
                    );
                  }, 3000);
                } else {
                  console.log("  OSDI calculation failed");
                  setTimeout(async () => {
                    await sendAssessmentCompletionButtons(
                      from,
                      "OSDI",
                      messages,
                      statuses,
                      calculationResult.patientId,
                    );
                  }, 2000);
                }
              } else {
                console.error("❌ MR user not found:", from);
              }

              return res.status(200).send("OSDI processed");
            } catch (error) {
              console.error("❌ Error processing OSDI data:", error);
              return res.status(200).send("OSDI error");
            }
          }

          // ── BFI FLOW ──
          if (flowToken === "BFI" && flowName === "flow") {
            try {
              console.log("BFI Flow Response Received:", parsed);

              let actualFormData = null;

              if (global.tempBfiStore) {
                const availableData = global.tempBfiStore.filter(
                  (item) =>
                    item.status === "data_submitted" &&
                    Date.now() - new Date(item.timestamp).getTime() < 10 * 60 * 1000,
                );

                if (availableData.length > 0) {
                  const latestData = availableData[availableData.length - 1];
                  actualFormData = latestData.formData;
                  global.tempBfiStore = global.tempBfiStore.filter(
                    (item) => item.sessionKey !== latestData.sessionKey,
                  );
                  console.log("📦 Retrieved Bfi form data:", actualFormData);
                }
              }

              if (!actualFormData) {
                console.error("❌ No Bfi session data found");
                return res.status(200).send("No data");
              }

              const mrUser = await MrModel.findOne({ PhoneNo: from });

              if (mrUser) {
                const patientPhoneNo = actualFormData.phone_number;

                const calculationResult = await calculateAndSendBfiPdf(
                  actualFormData,
                  mrUser,
                  messages,
                  from,
                  patientPhoneNo,
                );

                if (calculationResult.success) {
                  storeAssessmentContext(from, "BFI");
                  console.log("🎉 BFI calculation and PDF sent successfully");

                  const activeDoctor = getActiveDoctor(mrUser);
                  if (activeDoctor) {
                    const doctorIndex = mrUser.DoctorDetails.findIndex(
                      (doctor) => doctor.active === true,
                    );

                    if (doctorIndex !== -1) {
                      if (!mrUser.DoctorDetails[doctorIndex].data) {
                        mrUser.DoctorDetails[doctorIndex].data = [];
                      }

                      mrUser.DoctorDetails[doctorIndex].data.push({
                        type: "bfi",
                        submittedAt: new Date(),
                        timestamp: messages.timestamp,
                        patientPhoneNo: patientPhoneNo,
                        patientId: calculationResult.patientId,
                        formData: actualFormData,
                        riskScore: calculationResult.bfiScore,
                        riskCategory: calculationResult.bfiRiskMessage,
                        calculationId: calculationResult.calculationId,
                        pdfFileName: calculationResult.pdfFileName,
                        pdfUrl: calculationResult.pdfUrl,
                        patientNotified: calculationResult.patientNotified,
                        doctorNotified: calculationResult.doctorNotified,
                        status: "completed",
                      });

                      await mrUser.save();
                      updateFlowState(from, "ASSESSMENT_COMPLETE");
                      storeAssessmentContext(from, "BFI");
                      console.log("✅ BFI assessment saved to active doctor's record");
                    }
                  }

                  setTimeout(async () => {
                    await sendAssessmentCompletionButtons(
                      from,
                      "BFI",
                      messages,
                      statuses,
                      calculationResult.patientId,
                    );
                  }, 3000);
                } else {
                  console.log("  BFI calculation failed");
                  setTimeout(async () => {
                    await sendAssessmentCompletionButtons(
                      from,
                      "BFI",
                      messages,
                      statuses,
                      calculationResult.patientId,
                    );
                  }, 2000);
                }
              } else {
                console.error("❌ MR user not found:", from);
              }

              return res.status(200).send("BFI processed");
            } catch (error) {
              console.error("❌ Error processing BFI data:", error);
              return res.status(200).send("BFI error");
            }
          }

          // ── IRON FLOW ──
          if (flowToken === "IRON" && flowName === "flow") {
            try {
              console.log("IRON def Flow Response Received");

              let actualFormData = null;

              if (global.tempIronDefStore) {
                const availableData = global.tempIronDefStore.filter(
                  (item) =>
                    item.status === "data_submitted" &&
                    Date.now() - new Date(item.timestamp).getTime() < 10 * 60 * 1000,
                );

                if (availableData.length > 0) {
                  const latestData = availableData[availableData.length - 1];
                  actualFormData = latestData.formData;
                  global.tempIronDefStore = global.tempIronDefStore.filter(
                    (item) => item.sessionKey !== latestData.sessionKey,
                  );
                  console.log("📦 Retrieved IronDef form data:", actualFormData);
                }
              }

              if (!actualFormData) {
                console.error("❌ No IronDef session data found");
                return res.status(200).send("No data");
              }

              const mrUser = await MrModel.findOne({ PhoneNo: from });

              if (mrUser) {
                const patientPhoneNo = actualFormData.phone_number;

                const calculationResult = await calculateAndSendIronPdf(
                  actualFormData,
                  mrUser,
                  messages,
                  from,
                  patientPhoneNo,
                );

                if (calculationResult.success) {
                  storeAssessmentContext(from, "IRON");
                  console.log("🎉 IRON calculation and PDF sent successfully");

                  const activeDoctor = getActiveDoctor(mrUser);
                  if (activeDoctor) {
                    const doctorIndex = mrUser.DoctorDetails.findIndex(
                      (doctor) => doctor.active === true,
                    );

                    if (doctorIndex !== -1) {
                      if (!mrUser.DoctorDetails[doctorIndex].data) {
                        mrUser.DoctorDetails[doctorIndex].data = [];
                      }

                      mrUser.DoctorDetails[doctorIndex].data.push({
                        type: "iron",
                        submittedAt: new Date(),
                        timestamp: messages.timestamp,
                        patientPhoneNo: patientPhoneNo,
                        patientId: calculationResult.patientId,
                        formData: actualFormData,
                        riskCategory: calculationResult.severity,
                        calculationId: calculationResult.calculationId,
                        pdfFileName: calculationResult.pdfFileName,
                        pdfUrl: calculationResult.pdfUrl,
                        patientNotified: calculationResult.patientNotified,
                        doctorNotified: calculationResult.doctorNotified,
                        status: "completed",
                      });

                      await mrUser.save();
                      updateFlowState(from, "ASSESSMENT_COMPLETE");
                      storeAssessmentContext(from, "IRON");
                      console.log("✅ IRON assessment saved to active doctor's record");
                    }
                  }

                  setTimeout(async () => {
                    await sendAssessmentCompletionButtons(
                      from,
                      "IRON",
                      messages,
                      statuses,
                      calculationResult.patientId,
                    );
                  }, 3000);
                } else {
                  console.log("  IRON calculation failed");
                  setTimeout(async () => {
                    await sendAssessmentCompletionButtons(
                      from,
                      "IRON",
                      messages,
                      statuses,
                      calculationResult.patientId,
                    );
                  }, 2000);
                }
              } else {
                console.error("❌ MR user not found:", from);
              }

              return res.status(200).send("IRON processed");
            } catch (error) {
              console.error("❌ Error processing IRON data:", error);
              return res.status(200).send("IRON error");
            }
          }

          // ── ICREATEIMAGE FLOW ──
          if (flowToken === "iCreateImage") {
            await sendWhatsAppMessage(
              messages,
              value,
              `*Please upload photo.*\n_Note: Our system detects face and crops it automatically to fit the place holder_`,
            );
            return res.status(200).send("iCreateImage processed");
          }
        } catch (parseError) {
          console.error("Error parsing nfm_reply response_json:", parseError);
        }
      }
    }

    // ─────────────────────────────────────────────────────────────
    // 8️⃣ HANDLE IMAGE CREATION ERROR MESSAGES
    // ─────────────────────────────────────────────────────────────
    if (
      messages?.text?.body === "Error: Either multiple or no human face detected. Please upload again. Attempt 2/3" ||
      messages?.text?.body === "Error: Either multiple or no human face detected. Attempt 3/3"
    ) {
      await sendWhatsAppMessage(messages, value, messages?.text?.body);
      return res.status(200).send("Error message handled");
    }

    // ─────────────────────────────────────────────────────────────
    // 9️⃣ HANDLE TEMPLATE BUTTON PAYLOADS (continued)
    // ─────────────────────────────────────────────────────────────
    if (messages?.button?.payload) {
      let existingDoc = await Whatsapp.findOne({ From: messages.from });
      const timestamp = messages?.timestamp;
      const userType = messages?.from === "919820770814" ? "Admin" : "User";
      const newMessage = {
        timestamp: timestamp,
        body: messages?.button?.payload,
        id: messages.id,
        statusId: (statuses && statuses?.id) || "",
        userType,
        ...(messages?.context && {
          interactiveMsg: {
            id: messages?.context?.id,
            reply: messages?.interactive,
          },
        }),
      };
      if (existingDoc) {
        existingDoc.lastTimeStamp = timestamp;
        existingDoc.Messages.push(newMessage);
        existingDoc.msgCount.push(newMessage);
        const data = await existingDoc.save();
        const dbType = req.query.dbType || req.body?.dbType || "demo";
        io.to(dbType).emit("UpdateMsg", { dbType, data });
        io.to(dbType).emit("StatusChange", { dbType, data });
      }
    }

    // ─────────────────────────────────────────────────────────────
    // 🔟 HANDLE USER INPUT FROM INTERACTIVE MESSAGES
    // ─────────────────────────────────────────────────────────────
   // ─────────────────────────────────────────────────────────────
// 🔥 SKIP STATUS-ONLY WEBHOOKS (no messages)
// ─────────────────────────────────────────────────────────────
if (!messages) {
  console.log("ℹ️ Status update only - no user message to process");
  res.status(200).send("OK");
  return;
}

if (messages.type === "interactive") { 
      if (messages.interactive?.type === "list_reply") {
        userInput = messages.interactive.list_reply?.title;
      } else if (messages.interactive?.type === "button_reply") {
        userInput = messages.interactive.button_reply?.title;
      }
    }

    if (messages?.button?.payload) {
      userInput = messages?.button?.payload;
    }

    console.log("UserInput", userInput);
    console.log("From", from);

    // ─────────────────────────────────────────────────────────────
    // 1️⃣1️⃣ HANDLE POST-INTERACTION ACTIONS (Request Demo, Subscription, Quiz, etc.)
    // ─────────────────────────────────────────────────────────────
    if (userInput) {
      const from = messages.from;

      // Request Demo
      if (
        messages?.button?.payload === "Request Demo" ||
        messages?.interactive?.button_reply?.title?.trim() === "Request Demo" ||
        messages?.button?.payload === "Let's Discuss" ||
        messages?.interactive?.button_reply?.title?.trim() === "Let's Discuss"
      ) {
        await sendWhatsAppMessage(messages, value, `Our team will reach out to you shortly.`);
      }

      // Subscription Charges
      let bodyText = `
RxPL Subscription Charges are as below:

1 Month   @ ₹ 25,000
3 Months  @ ₹ 50,000
6 Months  @ ₹ 75,000
1 Year    @ ₹ 1,25,000`;

      if (messages?.button?.payload === "Subscription Charges?") {
        const statusId = await sendWhatsAppButtons(
          from,
          bodyText,
          [
            {
              type: "reply",
              reply: {
                id: "check_subscription",
                title: "Request Demo",
              },
            },
          ],
          messages,
          statuses,
        );
        const profile = value?.contacts?.[0]?.profile?.name || "Unknown";
        const timestamp = messages.timestamp;
        const userType = "Admin";
        let existingDoc = await Whatsapp.findOne({ From: from });

        const newMessage = {
          timestamp: timestamp,
          body: bodyText,
          id: messages.id,
          userType,
          statusId: statusId || "",
        };

        if (existingDoc) {
          existingDoc.lastTimeStamp = timestamp;
          existingDoc.profile = profile;
          existingDoc.Messages.push(newMessage);
          existingDoc.msgCount.push(newMessage);
          const data = await existingDoc.save();
          const dbType = req.query.dbType || req.body?.dbType || "demo";
          io.to(dbType).emit("UpdateMsg", { dbType, data });
          io.to(dbType).emit("StatusChange", { dbType, data });
        } else {
          const data = await Whatsapp.create({
            profile: profile,
            From: from,
            lastTimeStamp: timestamp,
            Messages: [newMessage],
            msgCount: [newMessage],
            To: value?.metadata?.display_phone_number || "",
          });
          const dbType = req.query.dbType || req.body?.dbType || "demo";
          io.to(dbType).emit("UpdateMsg", { dbType, data });
          io.to(dbType).emit("StatusChange", { dbType, data });
        }
      }

      // Start Questionnaire
      if (
        messages?.interactive?.button_reply?.title?.trim() === "Try Semaglutide Quiz" ||
        messages?.button?.payload === "Try Semaglutide Quiz" ||
        messages?.text?.body === "@"
      ) {
        await Session.deleteOne({ phoneNumber: from });
        await Session.create({ phoneNumber: from, currentQuestionIndex: 0 });
        await sendQuestion(from, 0, messages, (statuses && statuses?.id) || "");
        const session1 = await Session.findOne({
          phoneNumber: from,
          isComplete: false,
        });
        startQuestionTimer(
          session1._id,
          session1.currentQuestionIndex,
          from,
          messages,
          statuses,
        );
        return res.status(200).send("Questionnaire started");
      }

      // Continue Questionnaire
      const session = await Session.findOne({
        phoneNumber: from,
        isComplete: false,
      });
      const totalQuestions = await QuestionModel.countDocuments();

      if (session) {
        const currentQuestion = await QuestionModel.findOne()
          .skip(session.currentQuestionIndex)
          .limit(1);

        if (!currentQuestion) {
          return res.status(404).send("Question not found");
        }

        if (userInput) {
          const expired = session.expiredQuestions?.some((id) =>
            id.equals(currentQuestion._id),
          );
          const alreadyAnswered = session.answers?.some((a) =>
            a.questionId.equals(currentQuestion._id),
          );

          if (!expired && !alreadyAnswered) {
            session.answers.push({
              questionId: currentQuestion._id,
              answer: userInput,
            });
            await session.save();

            if (session.currentQuestionIndex < totalQuestions - 1) {
              session.currentQuestionIndex += 1;
              await session.save();
              await sendQuestion(from, session.currentQuestionIndex, messages, statuses);
              startQuestionTimer(
                session._id,
                session.currentQuestionIndex,
                from,
                messages,
                statuses,
              );
            } else {
              session.isComplete = true;
              await session.save();
              const statusId = await sendWhatsAppText(
                from,
                "Quiz Completed. Thank you",
                messages,
                statuses,
              );

              let existingDoc = await Whatsapp.findOne({ From: from });
              const timestamp = messages?.timestamp;
              const userType = "Admin";

              const newMessage = {
                timestamp: timestamp,
                body: "Quiz Completed. Thank you",
                id: messages.id,
                statusId: statusId || "",
                userType,
              };
              if (existingDoc) {
                existingDoc.lastTimeStamp = timestamp;
                existingDoc.Messages.push(newMessage);
                existingDoc.msgCount.push(newMessage);
                const data = await existingDoc.save();
                const dbType = req.query.dbType || req.body?.dbType || "demo";
                io.to(dbType).emit("UpdateMsg", { dbType, data });
                io.to(dbType).emit("StatusChange", { dbType, data });
              }
              await finalizeQuestionnaire(session, messages, statuses);
            }
          }
        }
        return res.status(200).send("Processed");
      }

      // Restart IcreateImage
      if (
        messages?.interactive?.button_reply?.title?.trim() === "Restart" ||
        messages?.interactive?.button_reply?.title?.trim() === "Try on WhatsApp" ||
        messages?.button?.payload === "Try on WhatsApp"
      ) {
        await sendiCreateImageFlow(
          messages.from,
          value.contacts[0]?.profile?.name || "User",
          messages,
        );
        startFlowTimer(messages.from, messages);
      }
    }

    // ─────────────────────────────────────────────────────────────
    // 1️⃣2️⃣ HANDLE STATUS UPDATES
    // ─────────────────────────────────────────────────────────────
  if (statuses) {
  const statusId = statuses?.id;
  const status = statuses?.status;

  if (statusId && status) {
    const chatId = value?.messages?.[0]?.from ||
                   value?.contacts?.[0]?.wa_id ||
                   value?.metadata?.phone_number_id ||
                   messages?.from ||
                   messages?.to ||
                   "";

    const { getModels } = require("../config/multidb");
    const incomingPhoneId = value?.metadata?.phone_number_id;
    const isCompany = incomingPhoneId === process.env.COMPANY_PHONE_ID;
    const mode = isCompany ? "company" : "demo";
    const { Whatsapp: WhatsappForMode, CampaignModel: CampaignModelForMode } = getModels(mode);

    // ✅ 1. TRY TO UPDATE MESSAGES ARRAY FIRST
    let updatedMessage = null;
    if (messages?.from || messages?.to || value?.contacts?.[0]?.wa_id) {
      const contactId = messages?.from || messages?.to || value?.contacts?.[0]?.wa_id;
      updatedMessage = await WhatsappForMode.findOneAndUpdate(
        { 
          From: contactId, 
          "Messages.statusId": statusId 
        },
        { $set: { "Messages.$.status": status } },
        { new: true },
      );

      // If not found by statusId, try by id
      if (!updatedMessage) {
        updatedMessage = await WhatsappForMode.findOneAndUpdate(
          { 
            From: contactId, 
            "Messages.id": statusId 
          },
          { $set: { "Messages.$.status": status } },
          { new: true },
        );
      }
    }

    // ✅ 2. ALWAYS UPDATE CAMPAIGN DETAILS (this is where your statusId is)
    const campaignUpdateQuery = {
      $set: { "CampaignDetails.$.status": status },
    };

    if (status === "failed") {
      campaignUpdateQuery.$set["CampaignDetails.$.FailureReason"] =
        statuses?.errors?.[0]?.message || statuses?.errors?.[0] || "Failed";
      campaignUpdateQuery.$inc = { "CampaignDetails.$.FailureCount": 1 };
    }

    // Update CampaignModel's CampaignDetails
    const updatedCampaign = await CampaignModelForMode.findOneAndUpdate(
      { "CampaignDetails.statusId": statusId },
      campaignUpdateQuery,
      { new: true },
    );

    // Update Whatsapp's CampaignDetails
    const updatedWhatsappCampaign = await WhatsappForMode.findOneAndUpdate(
      { "CampaignDetails.statusId": statusId },
      campaignUpdateQuery,
      { new: true },
    );

    // ✅ 3. EMIT EVENTS
    // Emit CampaignStatusUpdated for campaign details page
    const matchedDetail = (updatedCampaign?.CampaignDetails || []).find(
      (d) => d?.statusId && String(d.statusId) === String(statusId),
    );

    const campaignPayload = {
      campaignId: updatedCampaign?._id || updatedWhatsappCampaign?._id,
      statusId,
      status,
      recipientId: matchedDetail?.ContactNo ?? chatId,
      messageId: statusId,
      FailureReason: status === "failed" ? (statuses?.errors?.[0]?.message || "Failed") : undefined,
    };

    // Emit to the specific dbType room
    io.to(mode).emit("CampaignStatusUpdated", { 
      dbType: mode, 
      data: campaignPayload 
    });

    // If we have the full campaign document, emit CampaignUpdated
    if (updatedCampaign) {
      io.to(mode).emit("CampaignUpdated", { 
        dbType: mode, 
        data: updatedCampaign 
      });
    }

    if (updatedWhatsappCampaign) {
      io.to(mode).emit("UpdateMsg", { 
        dbType: mode, 
        data: updatedWhatsappCampaign 
      });
    }

    // If we updated the message, emit StatusChange
    if (updatedMessage) {
      io.to(mode).emit("StatusChange", { 
        dbType: mode, 
        data: updatedMessage 
      });
    }

    // ✅ 4. EMIT SIMPLE STATUS UPDATE (for real-time UI updates)
    io.to(mode).emit("MessageStatusUpdated", {
      dbType: mode,
      messageId: statusId,
      statusId,
      status,
      chatId: chatId,
    });

    console.log(`✅ Status updated for ${statusId}: ${status}`);
  }
}

    // ─────────────────────────────────────────────────────────────
    // 1️⃣3️⃣ HANDLE SPECIAL TEXT TRIGGERS
    // ─────────────────────────────────────────────────────────────
    if (messages && messages?.text?.body === "Hey digiLATERAL, create my Mother's Day video card") {
      await sendMotherDayFlow(messages.from, value.contacts[0]?.profile?.name || "User");
    }

    if (messages && messages?.text?.body === "Test") {
      await sendTemplateMessageText(
        messages.from,
        "personalizedchatbotwhatsappv2",
        "en_US",
        messages,
      );
      startFlowTimer(messages.from, messages);
    }

    // ─────────────────────────────────────────────────────────────
    // 1️⃣4️⃣ HANDLE INTERACTIVE FLOW RESPONSES (Mother's Day)
    // ─────────────────────────────────────────────────────────────
    if (messages && messages.interactive && messages.interactive.type === "flow") {
      const flowResponse = messages.interactive.flow_response;

      if (flowResponse && flowResponse.action === "data_exchange") {
        if (flowResponse.data_json) {
          const formData = JSON.parse(flowResponse.data_json);
          if (!/^[a-zA-Z\s]+$/.test(formData.MotherName)) {
            const errorResponse = encryptResponse(
              {
                screen: "USER_FORM",
                data: {
                  error: "Please enter only letters for Mother's Name",
                },
              },
              aesKeyBuffer,
              initialVectorBuffer,
            );
            return res.send(errorResponse);
          }

          await UserModel.create({
            Name: formData.Name,
            MotherName: formData.MotherName,
            Phone: formData.Phone,
          });
        }
      }
    }

    // ─────────────────────────────────────────────────────────────
    // 1️⃣5️⃣ HANDLE MEDIA DOWNLOADS (Image, Video, Document)
    // ─────────────────────────────────────────────────────────────
    if (messages) {
      if (messages.type === "image") {
        downloadMedia(messages?.image?.id, messages, value);
      }
      if (messages.type === "video") {
        downloadMedia(messages?.video?.id, messages, value);
      }
      if (messages.type === "document") {
        downloadMedia(messages?.document?.id, messages, value);
      }
    }

    // ─────────────────────────────────────────────────────────────
    // 1️⃣6️⃣ HANDLE OTHER BUTTON PAYLOADS
    // ─────────────────────────────────────────────────────────────
    if (messages?.button?.payload === "I'm Interested" ||
        messages?.button?.payload === "Let's Connect" ||
        messages?.button?.payload === "Let's Discuss Activity") {
      await sendWhatsAppMessage(messages, value, `Our team will reach out to you shortly.`);
    }

    res.status(200).send("Webhook processed");
  } catch (error) {
    console.error("Webhook Error:", error);
    res.status(500).send("Internal Server Error");
  }
};

async function startSavedFlow(flow, phoneNumber, messages, value) {
  const startNode = flow.nodes.find((n) => n.type === "start");

  if (!startNode) return;

  const firstEdge = flow.edges.find((e) => e.source === startNode.id);

  if (!firstEdge) return;

  const nextNode = flow.nodes.find((n) => n.id === firstEdge.target);

  if (!nextNode) return;

  await executeNode(nextNode, flow, phoneNumber, messages, value);
}

// ========== FLOW TRIGGERING FUNCTIONS ==========

const handleFlowTrigger = async (
  from,
  userInput,
  messages,
  value,
  statuses,
  io,
) => {
  try {
    console.log(`Flow trigger - from: ${from}, userInput: ${userInput}`); // Add this log

    // Find active flows that might be triggered by this input
    const activeFlows = await FlowModel.find({ isActive: true });

    if (!activeFlows || activeFlows.length === 0) {
      return; // No active flows to process
    }

    // Check if user is currently in a flow session
    let userSession = await getUserFlowSession(from);
    console.log(`User session: ${userSession ? "exists" : "not exists"}`); // Add this log

    if (userSession) {
      // User is in an active flow, process the current step
      await processFlowStep(
        userSession,
        userInput,
        from,
        messages,
        value,
        statuses,
        io,
      );
    } else {
      // No session: check if user input triggers any flow
      const triggeredFlow = await findTriggeredFlow(activeFlows, userInput);
      if (triggeredFlow) {
        await startFlow(triggeredFlow, from, messages, value, statuses, io);
      }
    }
  } catch (error) {
    console.error("Flow handling error:", error);
    throw error;
  }
};

const findTriggeredFlow = async (flows, userInput) => {
  const input = userInput;

  for (const flow of flows) {
    if (!flow?.isActive) continue;

    // Check flow-level triggers first
    if (flow?.triggerKeywords && flow?.triggerKeywords?.length > 0) {
      const keywords = flow?.triggerKeywords?.map((k) => k);
      if (keywords?.some((keyword) => input?.includes(keyword))) {
        return flow;
      }
    }

    // Check first message node text as trigger
    const firstMessageNode = getFirstMessageNode(flow);
    if (firstMessageNode && firstMessageNode.data?.text) {
      const triggerText = firstMessageNode.data.text;

      // Exact match
      if (input === triggerText) {
        return flow;
      }

      // Contains match (user input contains trigger text)
      if (input?.includes(triggerText)) {
        return flow;
      }

      // Trigger text contains user input (for short responses)
      if (triggerText?.includes(input)) {
        return flow;
      }
    }

    // Default triggers
    const defaultTriggers = ["ascvd"];
    if (defaultTriggers?.includes(input)) {
      return flow;
    }
  }

  return null;
};

const getFirstMessageNode = (flow) => {
  // Find the start node
  const startNode = flow.nodes.find((node) => node.type === "start");
  if (!startNode) return null;

  // Find the edge from start node
  const startEdge = flow.edges.find((edge) => edge.source === startNode.id);
  if (!startEdge) return null;

  // Find the target node of the start edge
  const firstNode = flow.nodes.find((node) => node.id === startEdge.target);

  // If it's a message node, return it
  if (firstNode && firstNode.type === "message") {
    return firstNode;
  }

  return null;
};

const checkTriggerMatch = (flow, userInput) => {
  const input = userInput;

  // Get the first message node text as trigger
  const firstMessageNode = getFirstMessageNode(flow);
  if (firstMessageNode && firstMessageNode.data?.text) {
    const triggerText = firstMessageNode.data.text;
    return input === triggerText || input.includes(triggerText);
  }

  // Default triggers
  const defaultTriggers = ["start", "begin", "help", "menu", "hi", "hello"];
  return defaultTriggers.includes(input);
};

const startFlow = async (flow, from, messages, value, statuses, io) => {
  try {
    // 1. Find the start node
    const startNode = flow.nodes.find((node) => node.type === "start");
    if (!startNode) {
      console.warn("No start node found for flow:", flow._id);
      return;
    }

    // 2. Find the first node after start
    const startEdge = flow.edges.find((edge) => edge.source === startNode.id);
    console.log("StartEdge", startEdge);

    let firstRealNode = null;
    if (startEdge) {
      firstRealNode = flow.nodes.find((node) => node.id === startEdge.target);
    }

    // 3. Create session pointing to the firstRealNode (not the start node)
    await createUserFlowSession(
      from,
      flow._id,
      firstRealNode?.id || startNode.id, // fallback to startNode.id if no edge
    );

    // 4. Execute the first node normally
    if (firstRealNode) {
      await executeFlowNode(
        firstRealNode,
        from,
        messages,
        value,
        statuses,
        io,
        flow,
      );
    } else {
      // No first node — just end session or send message
      await sendWhatsAppText(
        from,
        "No steps found in this flow.",
        messages,
        statuses,
      );
    }
  } catch (error) {
    console.error("Error starting flow:", error);
    throw error;
  }
};

const findStartNode = (nodes, edges) => {
  // Find trigger node first
  const triggerNode = nodes.find(
    (node) => node.type === "trigger" || node.type === "start",
  );

  if (!triggerNode) return null;

  // Find the edge that connects from trigger node
  const outgoingEdge = edges.find((edge) => edge.source === triggerNode.id);

  if (!outgoingEdge) return null;

  // Find the target node
  return nodes.find((node) => node.id === outgoingEdge.target);
};
const handleWaListNode = async (node, from, messages, statuses) => {
  // Implement WA list handling
  const sections = node.data?.sections || [];
  await sendWhatsAppList(
    from,
    node.data?.body || "",
    sections,
    messages,
    statuses,
  );
};
async function sendMediaMessage(to, mediaType, mediaUrl, caption = "", filename = "", creds = {}) {
  const { getModels } = require("../config/multidb");
  const isCompany = creds.mode === "company";
  const _phoneId = creds.PHONE_ID || process.env.PHONE_ID;
  const _token = creds.SYSTEMTOKEN || process.env.SYSTEMTOKEN;
  const { Whatsapp } = getModels(isCompany ? "company" : "demo");

  const payload = {
    messaging_product: "whatsapp",
    to,
    type: mediaType,
  };

  if (mediaType === "image") {
    payload.image = { link: mediaUrl, caption };
  } else if (mediaType === "video") {
    payload.video = { link: mediaUrl, caption };
  } else if (mediaType === "document") {
    payload.document = { link: mediaUrl, filename };
  } else if (mediaType === "audio") {
    payload.audio = { link: mediaUrl };
  } else if (mediaType === "sticker") {
    payload.sticker = { link: mediaUrl };
  }

  const response = await axios.post(
    `https://graph.facebook.com/v22.0/${_phoneId}/messages`,
    payload,
    {
      headers: {
        Authorization: `Bearer ${_token}`,
        "Content-Type": "application/json",
      },
    }
  );

  const whatsappMessageId = response.data.messages[0].id;
  const timestamp = Math.floor(Date.now() / 1000).toString();

  const newMessage = {
    timestamp,
    body: filename || `${mediaType} media`,
    msgType: mediaType,
    id: whatsappMessageId,
    userType: "Admin",
    statusId: whatsappMessageId,
    status: "sent",
    messageCharge: 0,
    pricingUpdated: false,
    mediaUrl: mediaUrl,
  };

  const updatedDoc = await Whatsapp.findOneAndUpdate(
    { From: to },
    {
      $push: { Messages: newMessage, msgCount: newMessage },
      $set: { lastTimeStamp: timestamp },
    },
    { upsert: true, new: true },
  );

  const emitDb = isCompany ? "company" : "demo";
  const io = socket.getIo();
  io.to(emitDb).emit("UpdateMsg", {
    dbType: emitDb,
    data: updatedDoc,
  });
  io.to(emitDb).emit("StatusChange", {
    dbType: emitDb,
    data: updatedDoc,
  });

  return whatsappMessageId;
}
const handleWaMediaNode = async (node, from, messages, statuses) => {
  // Implement media sending
  const mediaType = node.data?.mediaType || "image";
  // Send appropriate media type
};

const handleWaTemplateNode = async (node, from, messages, statuses) => {
  // Implement template sending
  await sendTemplateMessage(
    from,
    node.data?.name,
    node.data?.language || "en_US",
  );
};

const handleInputNode = async (node, from, messages, statuses) => {
  // Input nodes just wait for user response
  console.log(`Waiting for input from ${from}`);
};

async function handleApiNode(node, session, messages, value, creds) {
  const url = node.data.url || "";
  const method = node.data.method || "GET";
  const headers = node.data.headers || {};
  const bodyTemplate = node.data.bodyTemplate || "";
  const responseVariable = node.data.responseVariable || "api_response";
  const variables = session.variables || {};

  // Replace variables in URL, headers, body
  const processedUrl = replaceVariables(url, variables);
  const processedHeaders = {};
  for (const [k, v] of Object.entries(headers)) {
    processedHeaders[k] = replaceVariables(v, variables);
  }

  let processedBody = null;
  if (bodyTemplate && method !== "GET") {
    const replaced = replaceVariables(bodyTemplate, variables);
    try {
      processedBody = JSON.parse(replaced);
    } catch {
      processedBody = replaced;
    }
  }

  try {
    const response = await axios({
      url: processedUrl,
      method,
      headers: processedHeaders,
      data: processedBody,
      timeout: 30000,
    });

    // Store response in session variables
    if (!session.variables) session.variables = {};
    session.variables[responseVariable] = response.data;
    await session.save();
  } catch (error) {
    console.error("API Node Error:", error.message);
    // Optionally store error in a variable (e.g., session.variables.api_error = error.message)
    // You could also route to error edge by throwing or setting a flag.
    // For now, we store error and continue (the edge will be taken based on node.data.errorHandle?)
    if (!session.variables) session.variables = {};
    session.variables[`${responseVariable}_error`] = error.message;
    await session.save();
    // Optionally re-throw to let the caller decide
  }
}
async function sendWhatsAppFlow(to, flowId, flowToken, bodyText, creds = {}) {
  const _phoneId = creds.PHONE_ID || process.env.PHONE_ID;
  const _token = creds.SYSTEMTOKEN || process.env.SYSTEMTOKEN;
  const payload = {
    messaging_product: "whatsapp",
    to,
    type: "interactive",
    interactive: {
      type: "flow",
      body: { text: bodyText || "Please fill the form." },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: flowId,
          flow_cta: "Open Form",
          flow_token: flowToken,
          flow_action: "navigate",
        },
      },
    },
  };
  const response = await axios.post(
    `https://graph.facebook.com/v22.0/${_phoneId}/messages`,
    payload,
    {
      headers: {
        Authorization: `Bearer ${_token}`,
        "Content-Type": "application/json",
      },
    }
  );
  // Save to DB (optional but recommended)
  // You can reuse the save logic from sendWhatsAppButtons
  return response.data.messages[0].id;
}
function evaluateCondition(node, session) {
  const varName = (node.data.variable || "").trim();
  const operator = node.data.operator || "==";
  const compareValue = node.data.value || "";
  const varValue = session.variables ? session.variables[varName] : undefined;

  // If variable doesn't exist, condition is false
  if (varValue === undefined || varValue === null) return false;

  // Handle numeric vs string comparison
  const numVar = Number(varValue);
  const numCompare = Number(compareValue);
  const isNumeric = !isNaN(numVar) && !isNaN(numCompare) && compareValue !== "";

  if (isNumeric) {
    switch (operator) {
      case "==": return numVar === numCompare;
      case "!=": return numVar !== numCompare;
      case ">":  return numVar > numCompare;
      case "<":  return numVar < numCompare;
      case ">=": return numVar >= numCompare;
      case "<=": return numVar <= numCompare;
      default:   return false;
    }
  } else {
    const strVar = String(varValue).trim();
    const strCompare = String(compareValue).trim();
    switch (operator) {
      case "==": return strVar === strCompare;
      case "!=": return strVar !== strCompare;
      default:   return false;
    }
  }
}
function replaceVariables(text, variables) {
  if (!text || typeof text !== "string") return text;
  return text.replace(/\{\{(.*?)\}\}/g, (_, key) => {
    const val = key.split('.').reduce((obj, k) => obj?.[k], variables);
    return val !== undefined ? val : "";
  });
}
const executeFlowNode = async (
  node,
  from,
  messages,
  value,
  statuses,
  io,
  flow,
) => {
  try {
    // SAFETY CHECK - handle undefined nodes
    if (!node || typeof node !== "object" || !node.type) {
      console.error("Invalid node received:", node);
      console.error("Current flow nodes:", flow.nodes);

      // Try to recover by ending session or finding a valid node
      await sendWhatsAppText(
        from,
        "Something went wrong. Restarting flow.",
        messages,
        statuses,
      );
      await endUserFlowSession(from);
      return;
    }
    // Execute the current node
    switch (node.type) {
      case "message":
        await handleMessageNode(node, from, messages, statuses);
        break;
      case "wa_buttons":
        await handleWaButtonsNode(node, from, messages, statuses);
        break;
      case "wa_list":
        await handleWaListNode(node, from, messages, statuses);
        break;
      case "wa_media":
        await handleWaMediaNode(node, from, messages, statuses);
        break;
      case "wa_template":
        await handleWaTemplateNode(node, from, messages, statuses);
        break;
      case "input":
        await handleInputNode(node, from, messages, statuses);
        break;
      case "delay":
        await handleDelayNode(node, from, messages, value, statuses, io, flow);
        break;
      case "condition":
        await handleConditionNode(
          node,
          from,
          messages,
          value,
          statuses,
          io,
          flow,
        );
        break;
      case "api":
        await handleApiNode(node, from, messages, value, statuses, io, flow);
        break;
      default:
        break;
        console.log(`Unknown node type: ${node.type}`);
    }

    // Update user session with current node
    await updateUserFlowSession(from, node.id);

    // For non-interactive nodes, automatically proceed to next node
    if (!isInteractiveNode(node)) {
      await proceedToNextNode(node, from, messages, value, statuses, io, flow);
    }
  } catch (error) {
    console.error(`Error executing node ${node.id}:`, error);
    throw error;
  }
};

const isInteractiveNode = (node) => {
  // End nodes don't require user interaction, they terminate the flow
  if (node.type === "end" || node.type === "end_session") {
    return false;
  }

  // These nodes expect user input and should re-prompt on invalid responses
  return ["wa_buttons", "wa_list", "input", "condition", "message"].includes(
    node.type,
  );
};

// Automatically proceed to next node for non-interactive nodes
const proceedToNextNode = async (
  currentNode,
  from,
  messages,
  value,
  statuses,
  io,
  flow,
) => {
  console.log("inside proceed to next");
  const nextNode = await findNextNode(currentNode, flow.edges, flow.nodes);
  console.log("NextNode", nextNode);
  if (nextNode === "end") {
    // End of flow
    await sendWhatsAppText(
      from,
      "Thank you! Flow completed.",
      messages,
      statuses,
    );
    let userSession = await getUserFlowSession(messages.from);
    const response = await axios.post(
      "https://risk.assessment1.digilateral.com/api/ASCVD/calculate-ascvd",
      {
        phone_number: messages.from.slice(2, 12),
        patient_name: userSession?.responses[0]?.answer,
        age: Number(userSession?.responses[1]?.answer),
        gender: userSession?.responses[2]?.answer,
        race: userSession?.responses[3]?.answer,
        total_cholesterol: Number(userSession?.responses[4]?.answer),
        hdl_cholesterol: Number(userSession?.responses[5]?.answer),
        systolic_bp: Number(userSession?.responses[6]?.answer),
        bp_treated: userSession?.responses[7]?.answer === "Yes" ? true : false,
        smoker: userSession?.responses[8]?.answer,
        diabetic: userSession?.responses[9]?.answer === "Yes" ? true : false,
      },
    );
    if (response.status === 201) {
      const pdfG = await axios.get(
        `https://risk.assessment1.digilateral.com/api/ASCVD/generatePdf?id=${response.data.id}`,
      );
      console.log("pdf", pdfG.data.fileName);
      const response1 = await axios({
        url: `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
        method: "post",
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
        data: JSON.stringify({
          messaging_product: "whatsapp",
          to: value.from,
          type: "document",
          document: {
            link: `https://trunk-ripe-refused-yorkshire.trycloudflare.com/pdfs/${pdfG.data.fileName}`,
            filename: pdfG.data.fileName,
          },
        }),
      });
    }
    console.log("SagarRespsThankyou", response);
    await endUserFlowSession(from);
  } else if (nextNode) {
    // Small delay for better user experience
    setTimeout(async () => {
      await executeFlowNode(
        nextNode,
        from,
        messages,
        value,
        statuses,
        io,
        flow,
      );
    }, 500);
  } else {
    // No next node found, end session
    await endUserFlowSession(from);
  }
};

// Node execution handlers
const handleMessageNode = async (node, from, messages, statuses) => {
  // CORRECT: Use node.data.text instead of node.data.message
  const messageText = node.data?.text; // Fallback to "Hello" instead of "Hello from flow!"

  if (node.data?.hasButtons) {
    // Send message with buttons
    await sendWhatsAppButtons(
      from,
      messageText,
      node.data.buttons || [],
      messages,
      statuses,
    );
  } else {
    // Send simple text message (THIS WILL SEND YOUR ACTUAL FLOW MESSAGE)
    await sendWhatsAppText(from, messageText, messages, statuses);
  }
};

// ADD THIS HANDLER FUNCTION
const handleWaButtonsNode = async (node, from, messages, statuses) => {
  const buttons = (node.data?.options || []).map((option) => ({
    type: "reply",
    reply: {
      id: option.id, // Use the actual button ID from your flow
      title: option.title,
    },
  }));

  await sendWhatsAppButtons(
    from,
    node.data?.prompt || "Choose:",
    buttons,
    messages,
    statuses,
  );
};

const handleQuestionNode = async (node, from, messages, statuses) => {
  const questionText = node.data?.question || "Please provide your answer:";

  if (node.data?.options) {
    // Send as interactive list or buttons
    const buttons = node.data.options.map((option, index) => ({
      type: "reply",
      reply: {
        id: `option_${index}`,
        title: option.text,
      },
    }));

    await sendWhatsAppButtons(from, questionText, buttons, messages, statuses);
  } else {
    // Send as text question
    await sendWhatsAppText(from, questionText, messages, statuses);
  }
};

const handleConditionNode = async (
  node,
  from,
  messages,
  value,
  statuses,
  io,
  flow,
) => {
  // Get user's last response
  const userSession = await getUserFlowSession(from);
  const lastResponse = userSession?.lastResponse;

  // Evaluate condition
  const conditionMet = evaluateCondition(node.data?.condition, lastResponse);

  // Find next node based on condition
  const nextNodeId = conditionMet ? node.data?.trueNext : node.data?.falseNext;
  const nextNode = flow.nodes.find((n) => n.id === nextNodeId);

  if (nextNode) {
    await executeFlowNode(nextNode, from, messages, value, statuses, io, flow);
  }
};

const handleActionNode = async (node, from, messages, value, statuses, io) => {
  const action = node.data?.action;

  switch (action?.type) {
    case "save_data":
      await saveUserData(from, action.data);
      break;
    case "send_notification":
      await sendNotification(action.recipient, action.message);
      break;
    case "trigger_webhook":
      await triggerExternalWebhook(action.webhookUrl, {
        from,
        data: action.data,
      });
      break;
    case "end_conversation":
      await endUserFlowSession(from);
      break;
  }
};

const handleDelayNode = async (
  node,
  from,
  messages,
  value,
  statuses,
  io,
  flow,
) => {
  const delay = node.data?.delay || 1000; // Default 1 second

  setTimeout(async () => {
    // Find next node after delay
    const edges = flow.edges.filter((edge) => edge.source === node.id);
    if (edges.length > 0) {
      const nextNode = flow.nodes.find((n) => n.id === edges[0].target);
      if (nextNode) {
        await executeFlowNode(
          nextNode,
          from,
          messages,
          value,
          statuses,
          io,
          flow,
        );
      }
    }
  }, delay);
};

// Flow session management
const createUserFlowSession = async (
  phoneNumber,
  flowId,
  currentNodeId = null,
) => {
  const existingSession = await FlowSessionModel.findOne({ phoneNumber });

  if (existingSession) {
    // ✅ If a session exists, reset it
    existingSession.flowId = flowId;
    existingSession.currentNodeId = currentNodeId;
    existingSession.lastResponse = null;
    existingSession.isComplete = false;
    existingSession.responses = []; // clear old responses
    existingSession.lastActivity = new Date();
    await existingSession.save();
  } else {
    // ✅ Create new
    await FlowSessionModel.create({
      phoneNumber,
      flowId,
      currentNodeId,
      startedAt: new Date(),
      lastResponse: null,
      responses: [],
      isComplete: false,
    });
  }
};

const getUserFlowSession = async (phoneNumber) => {
  return await FlowSessionModel.findOne({ phoneNumber });
};

const updateUserFlowSession = async (phoneNumber, nodeId, response = null) => {
  const update = { currentNodeId: nodeId };
  if (response) {
    update.lastResponse = response;
  }

  await FlowSessionModel.findOneAndUpdate({ phoneNumber }, update);
};

const endUserFlowSession = async (phoneNumber) => {
  await FlowSessionModel.findOneAndUpdate(
    { phoneNumber },
    { isComplete: true },
  );
};

const processFlowStep = async (
  userSession,
  userInput,
  from,
  messages,
  value,
  statuses,
  io,
) => {
  try {
    console.log("inside process step");
    if (
      userSession.isComplete === true &&
      userSession.currentNodeId.startsWith("end")
    ) {
      return;
    }

    if (userInput && userInput === "exit") {
      await endUserFlowSession(from);
      return;
    }

    const flow = await FlowModel.findById(userSession.flowId);
    if (!flow) {
      await endUserFlowSession(from);
      return;
    }

    const currentNode = flow.nodes.find(
      (node) => node.id === userSession.currentNodeId,
    );
    console.log("CURRENT NODE:", JSON.stringify(currentNode, null, 2));

    console.log("NODE BUTTONS:", currentNode?.data?.buttons);

    console.log("NODE OPTIONS:", currentNode?.data?.options);

    console.log("CLICKED:", Messages_Flow?.interactive?.button_reply?.id);
    if (!currentNode) {
      await endUserFlowSession(from);
      return;
    }

    // ✅ for wa_buttons store button id not title
    let storedAnswer = userInput;
    let storedLastResponse;
    if (currentNode.type === "wa_buttons") {
      const matchedOption = currentNode.data.options?.find(
        (opt) => opt.id === userInput,
      );

      if (matchedOption) {
        // ✅ store the option title (your own stored title)
        storedAnswer = matchedOption.title;
        storedLastResponse = matchedOption.id;
      }
    }
    console.log("currentNode", currentNode);
    console.log("btn", userInput);
    await FlowSessionModel.findOneAndUpdate(
      { phoneNumber: from },
      {
        currentNodeId: currentNode.id,
        lastResponse: storedLastResponse,
        lastActivity: new Date(),
        $push: {
          responses: {
            nodeId: currentNode.id,
            question: currentNode.data?.text || currentNode.data?.prompt || "",
            answer: storedLastResponse || storedAnswer, // ✅ store ID here
          },
        },
      },
    );

    const nextNode = await findNextNode(
      currentNode,
      flow.edges,
      flow.nodes,
      storedLastResponse,
    );
    console.log("NextNode", nextNode);
    if (nextNode === "end") {
      await sendWhatsAppText(
        from,
        "Thank you! Flow completed.",
        messages,
        statuses,
      );
      const response = await axios.post(
        "https://trunk-ripe-refused-yorkshire.trycloudflare.com/api/ASCVD/calculate-ascvd",
        {
          phone_number: messages.from.slice(2, 12),
          patient_name: userSession?.responses[0]?.answer,
          age: Number(userSession?.responses[1]?.answer),
          gender: userSession?.responses[2]?.answer,
          race: userSession?.responses[3]?.answer,
          total_cholesterol: Number(userSession?.responses[4]?.answer),
          hdl_cholesterol: Number(userSession?.responses[5]?.answer),
          systolic_bp: Number(userSession?.responses[6]?.answer),
          bp_treated:
            userSession?.responses[7]?.answer === "Yes" ? true : false,
          smoker: userSession?.responses[8]?.answer,
          diabetic: userSession?.responses[9]?.answer === "Yes" ? true : false,
        },
      );
      if (response.status === 201) {
        const pdfG = await axios.get(
          `https://trunk-ripe-refused-yorkshire.trycloudflare.com/api/ASCVD/generatePdf?id=${response.data.id}`,
        );
        console.log("pdf", pdfG.data.fileName);
        const response1 = await axios({
          url: `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
          method: "post",
          headers: {
            Authorization: `Bearer ${systemToken}`,
            "Content-Type": "application/json",
          },
          data: JSON.stringify({
            messaging_product: "whatsapp",
            to: value.from,
            type: "document",
            document: {
              link: `https://trunk-ripe-refused-yorkshire.trycloudflare.com/pdfs/${pdfG.data.fileName}`,
              filename: pdfG.data.fileName,
            },
          }),
        });
      }
      await endUserFlowSession(from);
    } else if (nextNode) {
      await executeFlowNode(
        nextNode,
        from,
        messages,
        value,
        statuses,
        io,
        flow,
      );
    } else {
      await executeFlowNode(
        currentNode,
        from,
        messages,
        value,
        statuses,
        io,
        flow,
      );
    }
  } catch (error) {
    console.error("Error processing flow step:", error);
    await endUserFlowSession(from);
  }
};

const findNextNode = async (currentNode, edges, nodes, userInput = null) => {
  // Find edges that originate from current node
  const outgoingEdges = edges.filter((edge) => edge.source === currentNode.id);

  if (outgoingEdges.length === 0) {
    return "end"; // End of flow
  }

  // SPECIAL HANDLING FOR INTERACTIVE NODES
  if (currentNode.type === "wa_buttons" && userInput) {
    // Look for edge with sourceHandle matching the button ID
    const buttonEdge = outgoingEdges.find(
      (edge) => edge.sourceHandle === userInput,
    );

    if (buttonEdge) {
      return nodes.find((node) => node.id === buttonEdge.target);
    }

    // NO MATCHING BUTTON FOUND - return null to trigger re-send
    return null;
  }

  if (currentNode.type === "condition" && userInput) {
    // Handle condition nodes based on user input
    for (const edge of outgoingEdges) {
      if (edge.data?.condition) {
        if (evaluateCondition(edge.data.condition, userInput)) {
          return nodes.find((node) => node.id === edge.target);
        }
      }
    }

    // NO CONDITION MATCHED - return null to trigger re-send
    return null;
  }

  // For input nodes, always take the first edge (any input is valid)
  if (currentNode.type === "input" && outgoingEdges.length === 1) {
    return nodes.find((node) => node.id === outgoingEdges[0].target);
  }

  // For non-interactive nodes, just take the first edge
  if (outgoingEdges.length === 1) {
    return nodes.find((node) => node.id === outgoingEdges[0].target);
  }

  // Default to first edge if no conditions match
  return nodes.find((node) => node.id === outgoingEdges[0].target);
};

const saveUserData = async (phoneNumber, data) => {
  // Implement based on your data model
  // Could save to user profile, session data, etc.
  console.log(`Saving data for ${phoneNumber}:`, data);
};

const sendNotification = async (recipient, message) => {
  // Implement notification logic
  console.log(`Notification to ${recipient}: ${message}`);
};

const triggerExternalWebhook = async (webhookUrl, data) => {
  if (!webhookUrl) return;

  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  } catch (error) {
    console.error("Webhook trigger error:", error);
  }
};

//----------------------------------------------------------------------

const getAllWebhooks = async (req, res) => {
  let mode = req.query["hub.mode"];
  let challenge = req.query["hub.challenge"];
  let token = req.query["hub.verify_token"];

  console.log("MODE:", mode);
  console.log("TOKEN:", token);
  console.log("MYTOKEN:", mytoken);
  console.log("CHALLENGE:", challenge);

  if (mode && token === mytoken) {
    console.log("✅ VERIFIED");
    return res.status(200).send(challenge);
  }

  console.log("❌ TOKEN MISMATCH");
  return res.sendStatus(403);
};

const ReplyParticularMessage = async (req, res) => {
  try {
    const io = socket.getIo();
    const Id = req.params.adminId;

    // 🔒 BLOCK ADMIN REPLIES IN COMPANY DB
    const dbType = req.query.dbType || req.body?.dbType;
    if (dbType === "company") {
      return res.status(403).json({
        success: false,
        message: "Reply disabled for company database (demo only)",
      });
    }

    const AdminExists = await AdminModel.findById(Id);
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }
    const response = await axios({
      url: `https://graph.facebook.com/v22.0/${PHONE_ID}/messages`,
      method: "post",
      headers: {
        Authorization: `Bearer ${systemToken}`,
        "Content-Type": "application/json",
      },
      data: JSON.stringify({
        messaging_product: "whatsapp",
        to: req.body.to,
        type: "text",
        text: {
          body: req.body.message,
        },
        context: {
          message_id: req.body.messageId,
        },
      }),
    });

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const messageId = `local_${Date.now()}`;

    const newMessage = {
      timestamp: timestamp,
      body: req.body.message,
      id: messageId,
      userType: "Admin",
      statusId: response?.data?.messages[0]?.id,
      replyId: req.body.messageId,
    };

    // Check if a record already exists for this recipient
    let existingDoc = await Whatsapp.findOne({ From: req.body.to });

    if (existingDoc) {
      existingDoc.lastTimeStamp = timestamp;
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
     const dbType = req.query.dbType || req.body?.dbType || "demo";
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    } else {
      const data = await Whatsapp.create({
        From: req.body.from,
        To: req.body.to,
        Messages: [newMessage],
        lastTimeStamp: timestamp,
        msgCount: [newMessage],
      });
    const dbType = req.query.dbType || req.body?.dbType || "demo";
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    }
    return res.status(200).json({
      success: true,
      message: "Message Sent Success",
    });
  } catch (error) {
    console.log(error.message);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

async function downloadMedia(mediaId, messageData, value) {
  try {
    const io = socket.getIo();
    // 1. Get media URL
    const mediaRes = await axios.get(
      `https://graph.facebook.com/v22.0/${mediaId}`,
      {
        headers: { Authorization: `Bearer ${systemToken}` },
      },
    );

    // console.log("MediaResponse", mediaRes.data);

    const mediaUrl = mediaRes.data.url;

    // 2. Download media with headers
    const mediaStream = await axios.get(mediaUrl, {
      responseType: "arraybuffer",
      headers: { Authorization: `Bearer ${systemToken}` },
    });

    // 3. Get content type (e.g. image/jpeg)
    const contentType = mediaStream.headers["content-type"];

    // 4. Get file extension
    const extension = contentType.split("/")[1]; // e.g. "jpeg"

    // 5. Get filename from Content-Disposition if available
    let filename = `image_${mediaId}_.${extension}`;
    const savePath = path.join(__dirname, "../s3_uploads", filename);
    // 5. Save to disk
    fs.writeFileSync(savePath, mediaStream.data);
    console.log(`✅ Saved media to ${savePath}`);

    // let existingDoc = await Whatsapp.findOne({ From: messageData?.from });
    let existingDoc = await Whatsapp.findOne({
      From: String(messageData?.from).startsWith("91")
        ? messageData?.from
        : `91${messageData?.from}`,
    });

    const userType = messageData?.from === "919820770814" ? "Admin" : "User";

    const newMessage = {
  timestamp: messageData.timestamp,
  body: filename,
  msgType: messageData.type, // image, video, document
  mediaUrl: `https://wazzup2.digilateral.com/s3_uploads/${filename}`,
  id: messageData.id,
  userType: messageData.from === "919820770814" ? "Admin" : "User",
};

    if (existingDoc) {
      // Push new message to existing doc
      existingDoc.lastTimeStamp = messageData.timestamp;
      userType === "User" ? (existingDoc.adminReadLast = false) : "";
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
      const dbType = "demo";
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    } else {
      // Create new doc
      const data = await Whatsapp.create({
        profile: value?.contacts[0]?.profile?.name,
        From: messageData.from,
        To: value?.metadata?.display_phone_number || "",
        Messages: [newMessage],
        //adminReadLast: userType === "User" ? true : "",
        lastTimeStamp: messageData.timestamp,
        msgCount: [newMessage],
      });
    const dbType = "demo";
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
      //io.emit("UpdateMsg", data);
      // console.log("EmitSuccess", data);
    }

    // 6. Save to disk
    // const filePath = path.join(__dirname, '../uploads', filename);
    // fs.writeFileSync(filePath, mediaStream.data);
    // console.log(`✅ Saved: ${filename} (${contentType})`);
    // return { buffer: mediaStream.data, filename, contentType };
    let fileName1 = `${messageData.from}_${uuidv4()}.${extension}`;
    const filePath = path.join(__dirname, "../s3_uploads", filename);

    fs.writeFileSync(filePath, mediaStream.data);

    const getExistingData = await IcreateModel.findOne({
      phoneNumber: messageData.from.replace(/^91/, ""),
      isComplete: false,
    });
    if (getExistingData && getExistingData.data.length > 0) {
      const lastIndex = getExistingData.data.length - 1;
      // Add inImg field
      getExistingData.data[lastIndex].inImg = filename;
      // Save the document
      await getExistingData.save();
    }

    if (getExistingData) {
      const pythonScriptPath = path.join(__dirname, "../dussera.py");
      const outputPath = path.join(
        __dirname,
        "../uploads",
        `${
          getExistingData?.data?.[getExistingData.data.length - 1].doctorName
        }_${uuidv4()}.jpg`,
      );

      let envPython = `/var/www/Wazzup/Server/venv/bin/python3`;
      let pcommand = `${envPython} ${pythonScriptPath} "${
        getExistingData?.data?.[getExistingData.data.length - 1].doctorName
      }" "${filePath}" "${outputPath}"`;
      console.log("MsgD", pcommand);
      await exec1(pcommand);

      if (getExistingData && getExistingData.data.length > 0) {
        const lastIndex = getExistingData.data.length - 1;
        // Add inImg field
        getExistingData.data[lastIndex].outImg = outputPath;
        // Save the document
        await getExistingData.save();
      }

      // Delete input file after processing
      // fs.unlink(filePath, (err) => {
      //   if (err) console.error("Error deleting input image:", err);
      // });

      // ✅ Step 1: Upload image to WhatsApp
      const formData = new FormData();
      formData.append("file", fs.createReadStream(outputPath));
      formData.append("type", "image/jpeg");
      formData.append("messaging_product", "whatsapp");

      const mediaUpload = await axios.post(
        `https://graph.facebook.com/v22.0/${PHONE_ID}/media`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${systemToken}`,
            ...formData.getHeaders(),
          },
        },
      );

      const mediaId = mediaUpload.data.id;
      console.log("✅ Uploaded mediaId:", mediaId);

      // ✅ Step 2: Send image via mediaId
      const response = await axios.post(
        `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
        {
          messaging_product: "whatsapp",
          to: messageData?.from,
          type: "image",
          image: {
            id: mediaId,
            caption: `Hey ${value?.contacts[0]?.profile?.name},\nHere's your personalised card`,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${systemToken}`,
            "Content-Type": "application/json",
          },
        },
      );

      //---------------Save Admin Response start -------------------
      let existingDoc = await Whatsapp.findOne({ From: `${messageData.from}` });
      const timestamp = messageData?.timestamp;
      const userType = "Admin";

      const newMessage = {
        timestamp: timestamp,
        body: `${mediaId} & ${outputPath}\n\nHey ${value?.contacts[0]?.profile?.name},\nHere's your personalised card`,
        id: messageData.id,
        statusId: response?.data?.messages[0]?.id || "",
        userType,
      };
      if (existingDoc) {
        existingDoc.lastTimeStamp = timestamp;
        existingDoc.Messages.push(newMessage);
        existingDoc.msgCount.push(newMessage);
        const data = await existingDoc.save();
        io.emit("UpdateMsg", data);
        io.emit("StatusChange", data);
      }
      //---------------Save Admin Response End -------------------

      setTimeout(async () => {
        const statusId = await sendWhatsAppButtonsWithFooter(
          messageData.from,
          `*Create Personalised Cards on WhatsApp Chatbot @ ₹6666*\n\n*Also available on weblink @ ₹5555* unlimited downloads*\n\n_Team *digiLATERAL*_`,
          [
            {
              type: "reply",
              reply: {
                id: "lets_discuss", // unique identifier
                title: "Let's Discuss", // button text (max 20 chars)
              },
            },
          ],
        );

        //---------------Save Admin Response start -------------------
        let existingDoc1 = await Whatsapp.findOne({
          From: `${messageData.from}`,
        });
        const timestamp1 = messageData?.timestamp;
        const userType1 = "Admin";

        let body = "*Interactive Button*"; // default

        const newMessage1 = {
          timestamp: timestamp,
          body,
          id: messageData.id,
          statusId: statusId || "",
          userType: userType1,
          interactiveMsg: {
            type: "button",
            body: {
              text: `*Create Personalised Cards on WhatsApp Chatbot @ ₹6666*\n\n*Also available on weblink @ ₹5555* unlimited downloads*\n\n_Team *digiLATERAL*_`,
            },
            action: {
              button: [
                {
                  type: "reply",
                  reply: {
                    id: "lets_discuss", // unique identifier
                    title: "Let's Discuss", // button text (max 20 chars)
                  },
                },
              ],
            },
          },
        };
        if (existingDoc1) {
          existingDoc1.lastTimeStamp = timestamp1;
          existingDoc1.Messages.push(newMessage1);
          existingDoc1.msgCount.push(newMessage1);
          const data = await existingDoc1.save();
          io.emit("UpdateMsg", data);
          io.emit("StatusChange", data);
        }
        //---------------Save Admin Response End -------------------
      }, 2000);

      await IcreateModel.findOneAndUpdate(
        { _id: getExistingData._id },
        { $set: { isComplete: true, errorIndex: 0 } },
        { new: true },
      );

      // Delete output file after upload
      // setTimeout(() => {
      //   fs.unlink(outputPath, (err) => {
      //     if (err) {
      //       console.error("Error deleting output image:", err);
      //     } else {
      //       console.log("✅ Deleted local output image:", outputPath);
      //     }
      //   });
      // }, 1000);
    }
  } catch (err) {
    console.error("PythonErr", err);
    const getExistingData = await IcreateModel.findOne({
      phoneNumber: messageData.from.replace(/^91/, ""),
      isComplete: false,
    });
    if (getExistingData.errorIndex === 0) {
      await sendWhatsAppMessage(
        messageData,
        value,
        `*Please upload again*\n*Error:* _Attempt 1/3_\n_Either multiple face, or face obstruction in image or no face detected or image size and/or quality error._`,
      );
      await IcreateModel.findOneAndUpdate(
        { _id: getExistingData._id },
        { $set: { errorIndex: 1 } },
      );
      // Start flow timer
      // startFlowTimer(messageData.from, messageData);
    } else if (getExistingData.errorIndex === 1) {
      await sendWhatsAppMessage(
        messageData,
        value,
        `*Please upload again*\n*Error:* _Attempt 2/3_\n_Either multiple face, or face obstruction in image or no face detected or image size and/or quality error._`,
      );
      await IcreateModel.findOneAndUpdate(
        { _id: getExistingData._id },
        { $set: { errorIndex: 2 } },
      );
      // startFlowTimer(messageData.from, messageData);
    } else if (getExistingData.errorIndex === 2) {
      await sendWhatsAppMessage(
        messageData,
        value,
        `*Error:* _Attempt 3/3_\n_Either multiple face, or face obstruction in image or no face detected or image size and/or quality error._`,
      );
      await IcreateModel.findOneAndUpdate(
        { _id: getExistingData._id },
        { $set: { errorIndex: 0, isComplete: true, Timer: 0 } },
      );
      const statusId = await sendWhatsAppButtons(
        `${messageData.phoneNumber}`,
        `*Sorry! No (correct) input received.*`,
        [
          {
            type: "reply",
            reply: {
              id: "restart_iCreate", // unique identifier
              title: "Restart", // button text (max 20 chars)
            },
          },
          {
            type: "reply",
            reply: {
              id: "lets_discuss", // unique identifier
              title: "Let's Discuss", // button text (max 20 chars)
            },
          },
        ],
      );

      //---------------Save Admin Response start -------------------
      let existingDoc = await Whatsapp.findOne({
        From: `91${messageData.phoneNumber}`,
      });
      const timestamp = messageData?.timestamp;
      const userType = "Admin";

      let body = "*Interactive Button*"; // default

      const newMessage = {
        timestamp: timestamp,
        body,
        id: messageData?.id,
        statusId: statusId || "",
        userType,
        interactiveMsg: {
          type: "button",
          body: {
            text: `Sorry! No input received. Please restart`,
          },
          action: {
            button: [
              {
                type: "reply",
                reply: {
                  id: "restart_iCreate", // unique identifier
                  title: "Restart", // button text (max 20 chars)
                },
              },
              {
                type: "reply",
                reply: {
                  id: "lets_discuss", // unique identifier
                  title: "Let's Discuss", // button text (max 20 chars)
                },
              },
            ],
          },
        },
      };
      if (existingDoc) {
        existingDoc.lastTimeStamp = timestamp;
        existingDoc.Messages.push(newMessage);
        existingDoc.msgCount.push(newMessage);
        const data = await existingDoc.save();
        io.emit("UpdateMsg", data);
        io.emit("StatusChange", data);
      }
      // startFlowTimer(messageData.from, messageData);
      //---------------Save Admin Response End -------------------
    }
  }
}
// downloadMedia(715625157965436);

const SendMediaToNumber = async (req, res) => {
  try {
    const io = socket.getIo();
    const Id = req.params.adminId;
    const Type = req.body.type;
    const toNumber = req.body.to;
    const dbType = req.query.dbType; // Get database type from query

    // 🔒 BLOCK ADMIN MEDIA SENDING IN COMPANY DB
    if (dbType === "company") {
      return res.status(403).json({
        success: false,
        message: "Media sending disabled for company database (demo only)",
      });
    }

    // Validate required fields
    if (!Id) {
      return res.status(400).json({
        success: false,
        message: "Admin ID is required",
      });
    }

    if (!Type) {
      return res.status(400).json({
        success: false,
        message: "File type is required (image, video, or document)",
      });
    }

    if (!toNumber) {
      return res.status(400).json({
        success: false,
        message: "Recipient phone number is required",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "File upload failed - no file received",
      });
    }

    // Use multidb configuration for Whatsapp model
    const { getModels } = require("../config/multidb");
    const models = getModels(dbType);
    const WhatsappModel = models.Whatsapp;

    const AdminExists = await AdminModel.findById(Id);
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    const filePath = req.file.path;

    // 🔥 VERIFY FILE WAS SAVED
    if (!fs.existsSync(filePath)) {
      return res.status(400).json({
        success: false,
        message: `File upload failed: File not found at ${filePath}`,
      });
    }

    // build a public URL (if you serve s3_uploads statically)
    const fileName = path.basename(filePath);
    const fileUrl = `${"https://febutazchampions.digilateral.com"}/s3_uploads/${encodeURIComponent(
      fileName,
    )}`;

    let response;
    const normalizedType = Type?.toLowerCase();

    if (normalizedType === "video") {
      response = await axios({
        url: `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
        method: "post",
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
        data: JSON.stringify({
          messaging_product: "whatsapp",
          to: toNumber,
          type: normalizedType,
          video: {
            link: fileUrl,
          },
        }),
      });
    } else if (normalizedType === "image") {
      response = await axios({
        url: `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
        method: "post",
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
        data: JSON.stringify({
          messaging_product: "whatsapp",
          to: toNumber,
          type: normalizedType,
          image: {
            link: fileUrl,
          },
        }),
      });
    } else if (normalizedType === "document") {
      response = await axios({
        url: `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
        method: "post",
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
        data: JSON.stringify({
          messaging_product: "whatsapp",
          to: toNumber,
          type: "document",
          document: {
            link: fileUrl,
            filename: fileName,
          },
        }),
      });
    } else {
      return res.status(400).json({
        success: false,
        message: `Unsupported file type: ${Type}. Expected: image, video, or document`,
      });
    }

    // Validate response from WhatsApp API
    if (!response || !response.data) {
      throw new Error("No response from WhatsApp API");
    }

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const messageId = `local_${Date.now()}`;

   const newMessage = {
  timestamp: timestamp,
  body: fileName,
  msgType: normalizedType, // image, video, document
  mediaUrl: fileUrl,
  id: messageId,
  userType: "Admin",
  statusId: response?.data?.messages?.[0]?.id || messageId,
};

    // Check if a record already exists for this recipient
    let existingDoc = await WhatsappModel.findOne({ From: toNumber });

    if (existingDoc) {
      existingDoc.lastTimeStamp = timestamp;
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      await existingDoc.save();
      const dbType = req.query.dbType || "demo";
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data: existingDoc,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data: existingDoc,
});
    } else {
      const data = await WhatsappModel.create({
        From: toNumber,
        To: toNumber,
        Messages: [newMessage],
        lastTimeStamp: timestamp,
        msgCount: [newMessage],
      });
      io.emit("UpdateMsg", data);
      io.emit("StatusChange", data);
    }
    return res.status(200).json({
      success: true,
      message: "Message Sent Success",
    });
  } catch (error) {
    console.error("SendMediaToNumber Error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
      error:
        process.env.NODE_ENV === "development" ? error.toString() : undefined,
    });
  }
};

const sendVideoMessage = async (to, name, mediaId) => {
  // First send text message with name
  await axios.post(
    `https://graph.facebook.com/v22.0/${PHONE_ID}/messages`,
    {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: to.replace(/\D/g, ""),
      type: "text",
      text: { body: `${name}, Mothers Day Card!` },
    },
    {
      headers: {
        Authorization: `Bearer ${systemToken}`,
        "Content-Type": "application/json",
      },
    },
  );

  // Then send the video
  const response = await axios.post(
    `https://graph.facebook.com/v22.0/${PHONE_ID}/messages`,
    {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: to.replace(/\D/g, ""),
      type: "video",
      video: { id: mediaId },
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    },
  );

  return response.data;
};

const FailedMessages = async (req, res) => {
  try {
    const Id = req.params.adminId;
    const AdminExists = await AdminModel.findById(Id);

    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    // Get all users with at least one message
    const allUsers = await Whatsapp.find({ "Messages.0": { $exists: true } });

    // Process and filter messages
    const processedData = allUsers
      .map((user) => {
        // Get the last message (most recent)
        const lastMessage = user.Messages[user.Messages.length - 1];
        return {
          profile: user.profile,
          phoneNumber: user.From,
          timestamp: lastMessage.timestamp,
          messageId: lastMessage.statusId,
          status: lastMessage.status,
        };
      })
      // .filter(item => item.status === 'failed') // Only failed messages
      .sort((a, b) => b.timestamp - a.timestamp); // Newest first

    return res.status(200).json({
      success: true,
      message: "Failed messages fetched successfully",
      data: processedData,
      count: processedData.length,
    });
  } catch (error) {
    console.error("Error fetching failed messages:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const TotalUnreadMessages = async (req, res) => {
  try {
    const io = socket.getIo();
    const Id = req.params.adminId;
    const AdminExists = await AdminModel.findById(Id);
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }
    const CountUnreadMessages = await Whatsapp.find({ adminReadLast: false });
    return res.status(200).json({
      success: true,
      message: "Count Fetched Success",
      count: CountUnreadMessages.length,
    });
  } catch (error) {
    console.error("Error fetching failed messages:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const FetchAllTemplates = async (req, res) => {
  try {
    const io = socket.getIo();
    const Id = req.params.adminId;
    const AdminExists = await AdminModel.findById(Id);
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }
    const response = await axios({
      url: `https://graph.facebook.com/v22.0/${WABA_ID}/message_templates`,
      method: "get",
      headers: {
        Authorization: `Bearer ${systemToken}`,
        "Content-Type": "application/json",
      },
    });
    //To Fetch Single Template then used
    // `https://graph.facebook.com/v22.0/${WABA_ID}/message_templates?name=hello_world`

    // const templateResponse = await axios.get(
    //   `https://graph.facebook.com/v22.0/${PHONE_ID}/message_templates`,
    //   {
    //     headers: {
    //       Authorization: `Bearer ${systemToken}`,
    //     },
    //     params: {
    //       name: "front_video",
    //     }
    //   }
    // );
    return res.status(200).json({
      success: true,
      message: "Templates Fetch Success",
      data: response.data.data,
    });
  } catch (error) {
    console.error("Error fetching failed Templates:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const deleteTemplateByName = async (req, res) => {
  try {
    const response = await axios.delete(
      `https://graph.facebook.com/v22.0/${WABA_ID}/message_templates`,
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
        params: {
          name: req.params.name,
          hsm_id: req.params.id,
        },
      },
    );
    return res.status(200).json({
      message: "Template deleted successfully",
      response: response.data,
    });
  } catch (error) {
    const err = error.response?.data || error.message;
    res.status(500).json({ message: "Failed to delete template", error: err });
  }
};

const createTemplateWithImage = async (req, res) => {
  try {
    // 1. Get absolute file path
    const imagePath = path.resolve(
      __dirname,
      "../uploads/Translation_on_us_digiLATERAL (1).jpg",
    );

    // 2. Upload media with retry logic
    const mediaId = await uploadMediaWithVerification(imagePath, "image/jpeg");

    // 3. Create template with verified media
    const payload = {
      name: `utility_image_${Date.now()}`, // Unique name
      category: "UTILITY",
      language: "en_US",
      components: [
        {
          type: "HEADER",
          format: "IMAGE",
          example: {
            header_handle: [mediaId], // Must be array
          },
        },
        {
          type: "BODY",
          text: "Hi {{1}}, your request {{2}} is received.",
          example: {
            body_text: [["User", "12345"]],
          },
        },
      ],
    };

    // 4. Create template with delay
    await new Promise((resolve) => setTimeout(resolve, 3000));
    const response = await createWhatsAppTemplate(payload);

    res.status(200).json(response.data);
  } catch (error) {
    console.error("Final Error:", error.response?.data || error.message);
    res.status(500).json({
      error: "Template creation failed",
      details: error.response?.data || error.message,
    });
  }
};

const uploadMediaForTemplate = async (filePath, mimeType) => {
  const form = new FormData();
  console.log("Uploading:", filePath);
console.log("Mime:", mimeType);
  form.append("file", fs.createReadStream(filePath), {
  filename: path.basename(filePath),
  contentType: mimeType,
});
  form.append("type", mimeType);
  form.append("messaging_product", "whatsapp");

  const uploadRes = await axios.post(
    `https://graph.facebook.com/v22.0/${WABA_ID}/media`,
    form,
    {
      headers: {
        Authorization: `Bearer ${process.env.SYSTEMTOKEN}`,
        ...form.getHeaders(),
      },
    },
  );

  console.log("Uploaded Media:", uploadRes.data);
  return uploadRes.data.id;
};

const uploadMediaForTemplate1 = async (filePath, mimeType) => {
  try {
    const form = new FormData();
    console.log("Uploading:", filePath);
console.log("Mime:", mimeType);
    form.append("file", fs.createReadStream(filePath), {
  filename: path.basename(filePath),
  contentType: mimeType,
});
    form.append("type", mimeType);
    form.append("messaging_product", "whatsapp");

    const uploadRes = await axios.post(
      `https://graph.facebook.com/v22.0/${PHONE_ID}/media`,
      form,
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          ...form.getHeaders(),
        },
      },
    );

    if (!uploadRes.data.id) {
      throw new Error("Media ID not found in response");
    }

    return uploadRes.data.id;
  } catch (error) {
    console.error(
      "Upload media failed:",
      error.response?.data || error.message,
    );
    throw new Error("Failed to upload media to WhatsApp");
  }
};

// Improved media upload with verification
const uploadMediaWithVerification = async (filePath, mimeType) => {
  try {
    // 1. Upload media
    const mediaId = await uploadMediaForTemplate(filePath, mimeType);

    // 2. Verify media is ready (important!)
    await verifyMediaReady(mediaId);

    return mediaId;
  } catch (error) {
    console.log(error.response.data.error);
  }
};

const uploadMediaWithVerification1 = async (filePath, mimeType) => {
  try {
    // 1. Upload media
    const mediaId = await uploadMediaForTemplate1(filePath, mimeType);

    // 2. Verify media is ready (important!)
    await verifyMediaReady(mediaId);

    return mediaId;
  } catch (error) {
    console.log(error.response.data.error);
  }
};

// Verify media is fully processed
const verifyMediaReady = async (mediaId) => {
  let attempts = 0;
  const maxAttempts = 5;

  while (attempts < maxAttempts) {
    try {
      const response = await axios.get(
        `https://graph.facebook.com/v22.0/${mediaId}`,
        {
          headers: {
            Authorization: `Bearer ${systemToken}`,
          },
        },
      );

      if (response.data && response.data.url) {
        return true;
      }
    } catch (error) {
      attempts++;
      if (attempts >= maxAttempts) {
        throw new Error(`Media not ready after ${maxAttempts} attempts`);
      }
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
};

// Template creation function
const createWhatsAppTemplate = async (payload) => {
  return await axios.post(
    `https://graph.facebook.com/v22.0/${WABA_ID}/message_templates`,
    payload,
    {
      headers: {
        Authorization: `Bearer ${systemToken}`,
        "Content-Type": "application/json",
      },
    },
  );
};
async function sendFullTemplate(to, templateName, languageCode, components, creds = {}) {
  const { getModels } = require("../config/multidb");
  const isCompany = creds.mode === "company";
  const _phoneId = creds.PHONE_ID || process.env.PHONE_ID;
  const _token = creds.SYSTEMTOKEN || process.env.SYSTEMTOKEN;
  const { Whatsapp } = getModels(isCompany ? "company" : "demo");

  const payload = {
    messaging_product: "whatsapp",
    to,
    type: "template",
    template: {
      name: templateName,
      language: { code: languageCode },
      components: components || [],
    },
  };

  const response = await axios.post(
    `https://graph.facebook.com/v22.0/${_phoneId}/messages`,
    payload,
    {
      headers: {
        Authorization: `Bearer ${_token}`,
        "Content-Type": "application/json",
      },
    }
  );

  const whatsappMessageId = response.data.messages[0].id;
  const timestamp = Math.floor(Date.now() / 1000).toString();

  const newMessage = {
    timestamp,
    body: `Template: ${templateName}`,
    msgType: "template",
    id: whatsappMessageId,
    userType: "Admin",
    statusId: whatsappMessageId,
    status: "sent",
    messageCharge: 0,
    pricingUpdated: false,
    templateName: templateName,
  };

  const updatedDoc = await Whatsapp.findOneAndUpdate(
    { From: to },
    {
      $push: { Messages: newMessage, msgCount: newMessage },
      $set: { lastTimeStamp: timestamp },
    },
    { upsert: true, new: true },
  );

  const emitDb = isCompany ? "company" : "demo";
  const io = socket.getIo();
  io.to(emitDb).emit("UpdateMsg", {
    dbType: emitDb,
    data: updatedDoc,
  });
  io.to(emitDb).emit("StatusChange", {
    dbType: emitDb,
    data: updatedDoc,
  });

  return whatsappMessageId;
}
//Send the Template Message to Any Number
const sendTemplateMessage = async (to, tempName, langCode) => {
  try {
    const payload = {
      name: `utility_image_${Date.now()}`, // Unique name
      category: "UTILITY",
      language: langCode,
      type: "template",
      messaging_product: "whatsapp",
      to: to,
      template: {
        name: tempName,
        language: {
          code: langCode,
        },
        // components: [
        //   {
        //     type: "body",
        //     parameters: [
        //       { type: "text", text: "User" }, // {{1}}
        //       { type: "text", text: "12345" }, // {{2}}
        //     ],
        //   },
        // ],
      },
    };

    // 3. Send message
    const response = await axios.post(
      `https://graph.facebook.com/v22.0/${PHONE_ID}/messages`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      },
    );

    console.log("Response", response?.data?.messages[0]);
    return true;
  } catch (error) {
    console.error(
      "Error sending template message:",
      error.response?.data || error.message,
    );
    // throw error;
  }
};

const uploadTemplateMediaToS3Uploads = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
      });
    }

    const filePath = req.file.path;
    const stats = fs.statSync(filePath);

    console.log("Original size:", stats.size);

    // 🔥 If image and size > 5MB → compress
    if (req.file.mimetype.startsWith("image/") && stats.size > 5242880) {
      const compressedPath = filePath.replace(
        /\.(png|jpg|jpeg)$/i,
        "_compressed.jpg",
      );

      await sharp(filePath)
        .resize({ width: 1200 }) // Resize safely
        .jpeg({ quality: 80 }) // Compress quality
        .toFile(compressedPath);

      const newStats = fs.statSync(compressedPath);

      console.log("Compressed size:", newStats.size);

      if (newStats.size > 5242880) {
        return res.status(400).json({
          success: false,
          message: "Image exceeds WhatsApp 5MB limit even after compression",
        });
      }

      // Replace original file
      fs.unlinkSync(filePath);
      fs.renameSync(compressedPath, filePath);
    }

    res.status(200).json({
      success: true,
      message: "File uploaded successfully",
      filename: req.file.filename,
      path: req.file.path,
    });
  } catch (error) {
    console.error("Error uploading file:", error);
    res.status(500).json({
      success: false,
      message: "Failed to upload file",
      error: error.message,
    });
  }
};

const uploadMediaSimple = async (filePath, mimeType) => {
  const fileName = path.basename(filePath);
  const content = fs.readFileSync(filePath);
  const fileLength = content.length;

  const url = `https://graph.facebook.com/v22.0/app/uploads?file_length=${fileLength}&file_name=${fileName}&file_type=${mimeType}`;

  const sessionRes = await axios.post(url, null, {
    headers: {
      Authorization: `Bearer ${systemToken}`,
    },
  });

  const uploadSessionId = sessionRes.data.id;

  // Upload whole file at once
  const uploadRes = await axios.post(
    `https://graph.facebook.com/v22.0/${uploadSessionId}`,
    content,
    {
      headers: {
        "Content-Type": mimeType,
        file_offset: "0",
        Authorization: `OAuth ${systemToken}`,
      },
    },
  );

  const mediaHandle = uploadRes.data.h;
  console.log("Media handle:", mediaHandle);
  return mediaHandle;
};

const downloadMediaToLocal = async (mediaUrl, format) => {
  try {
    const extension = {
      image: "jpg",
      video: "mp4",
      document: "pdf",
    }[format];
    const uploadDir = path.join(__dirname, "../s3_uploads");
    const filename = `media_${Date.now()}.${extension}`;
    const filePath = path.join(uploadDir, filename);

    const response = await axios({
      method: "get",
      url: mediaUrl,
      responseType: "stream",
    });

    const writer = fs.createWriteStream(filePath);
    response.data.pipe(writer);

    await new Promise((resolve, reject) => {
      writer.on("finish", resolve);
      writer.on("error", reject);
    });

    return filePath;
  } catch (error) {
    console.error("Failed to download media:", error);
    throw new Error("Media download failed");
  }
};

const downloadMediaToLocal1 = async (mediaUrl, format, imgKey) => {
  try {
    const extension = {
      image: "jpg",
      video: "mp4",
      document: "pdf",
    }[format];
    const uploadDir = path.join(__dirname, "../s3_uploads");
    const filename = imgKey;
    const filePath = path.join(uploadDir, filename);

    const response = await axios({
      method: "get",
      url: mediaUrl,
      responseType: "stream",
    });

    const writer = fs.createWriteStream(filePath);
    response.data.pipe(writer);

    await new Promise((resolve, reject) => {
      writer.on("finish", resolve);
      writer.on("error", reject);
    });

    return filePath;
  } catch (error) {
    console.error("Failed to download media:", error);
    throw new Error("Media download failed");
  }
};

const sendAnyTemplates = async (req, res) => {
  try {
    const io = socket.getIo();
    const adminId = req.params.adminId;
    const adminExists = await AdminModel.findById(adminId);

    // 🔒 BLOCK ADMIN TEMPLATE SENDING IN COMPANY DB
    const dbType = req.query.dbType || req.body?.dbType;
    if (dbType === "company") {
      return res.status(403).json({
        success: false,
        message: "Template sending disabled for company database (demo only)",
      });
    }

    if (!adminExists) {
      return res
        .status(404)
        .json({ success: false, message: "Admin Not Found" });
    }

    if (
      !req.body.filteredTemplates ||
      req.body.filteredTemplates.length === 0
    ) {
      return res
        .status(400)
        .json({ success: false, message: "No templates provided" });
    }

    const templateRequest = req.body.filteredTemplates[0];

    if (
      !templateRequest.tempName ||
      !templateRequest.langCode ||
      !templateRequest.to
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields (tempName, langCode, or to)",
      });
    }

    const tempName = `${templateRequest.tempName}_temp`;

    // ✅ STEP 1: FETCH TEMPLATE FROM YOUR DATABASE (NOT Meta)
    const templateDb = await TemplateModel.findOne({
      TemplateName: templateRequest.tempName,
    });

    if (!templateDb) {
      return res.status(404).json({
        success: false,
        message: "Template not found in database",
      });
    }

    // ✅ STEP 2: GET TEMPLATE DETAILS FROM WHATSAPP (only for structure, not media)
    const templateResponse = await axios.get(
      `https://graph.facebook.com/v22.0/${WABA_ID}/message_templates`,
      {
        headers: { Authorization: `Bearer ${systemToken}` },
        params: { name: templateRequest.tempName },
      },
    );

    const templateDetails = templateResponse.data.data.find(
      (t) => t.name === templateRequest.tempName,
    );

    if (!templateDetails) {
      return res
        .status(404)
        .json({ success: false, message: "Template not found in WhatsApp" });
    }

    // 2. Base payload
    const payload = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: templateRequest.to,
      type: "template",
      template: {
        name: templateRequest.tempName,
        language: { code: templateRequest.langCode },
        components: [],
      },
    };

    // 3. Handle body variables
    const bodyComponent = templateDetails.components.find(
      (c) => c.type === "BODY",
    );
    if (bodyComponent) {
      const variableMatches = bodyComponent.text.match(/\{\{\d+\}\}/g) || [];
      const variableValues = bodyComponent.example?.body_text?.[0] || [];

      if (variableMatches.length > 0) {
        if (variableValues.length < variableMatches.length) {
          return res.status(400).json({
            success: false,
            message: `Template expects ${variableMatches.length} body variables, but found ${variableValues.length}`,
          });
        }
        payload.template.components.push({
          type: "body",
          parameters: variableMatches.map((_, i) => ({
            type: "text",
            text: variableValues[i],
          })),
        });
      }
    }

    // ================= HEADER HANDLING (FIXED - USING YOUR S3 URL) =================
    const headerComponent = templateDetails.components.find(
      (c) => c.type === "HEADER",
    );

    if (headerComponent) {
      const format = headerComponent.format; // IMAGE, VIDEO, DOCUMENT, TEXT

      // MEDIA HEADERS - USE YOUR S3 URL, NOT Meta's header_handle
      if (["IMAGE", "VIDEO", "DOCUMENT"].includes(format)) {
        // ✅ USE YOUR DATABASE STORED MediaUrl - NOT header_handle
        const fileLink = `https://wazzup2.digilateral.com/s3_uploads/${templateDb.MediaUrl}`;

        console.log("Using S3 Image URL:", fileLink);

        const headerParam = {
          type: "header",
          parameters: [],
        };

        if (format === "IMAGE") {
          headerParam.parameters.push({
            type: "image",
            image: { link: fileLink }, // ✅ S3 URL, not expiring Meta URL
          });
        }

        if (format === "VIDEO") {
          headerParam.parameters.push({
            type: "video",
            video: { link: fileLink },
          });
        }

        if (format === "DOCUMENT") {
          headerParam.parameters.push({
            type: "document",
            document: { link: fileLink },
          });
        }

        payload.template.components.push(headerParam);
      }

      // TEXT HEADER
      if (format === "TEXT") {
        const hasVariable = headerComponent.text?.includes("{{");

        if (hasVariable) {
          if (!templateRequest.headerText) {
            return res.status(400).json({
              success: false,
              message: "TEXT header requires headerText value",
            });
          }

          payload.template.components.push({
            type: "header",
            parameters: [
              {
                type: "text",
                text: templateRequest.headerText,
              },
            ],
          });
        }
        // If TEXT without variable → do nothing
      }
    }

    // Remove empty components array
    if (payload.template.components.length === 0) {
      delete payload.template.components;
    }

    // Handle buttons (same as before)
    const buttonComponents = templateDetails.components.filter(
      (c) => c.type === "BUTTONS",
    );

    if (buttonComponents.length > 0) {
      for (const buttonComp of buttonComponents) {
        for (let i = 0; i < buttonComp.buttons.length; i++) {
          const button = buttonComp.buttons[i];
          const buttonType = button.type.toLowerCase();

          const buttonComponent = {
            type: "button",
            sub_type: buttonType,
            index: i,
          };

          if (buttonType === "quick_reply") {
            buttonComponent.parameters = [
              {
                type: "payload",
                payload: button.text,
              },
            ];
          } else if (buttonType === "url") {
            if (button.url && button.url.includes("{{")) {
              const urlExample = button.example?.[0] || "";
              buttonComponent.parameters = [
                {
                  type: "text",
                  text: urlExample,
                },
              ];
              payload.template.components.push(buttonComponent);
            }
            continue;
          } else if (buttonType === "copy_code") {
            const codeExample =
              button.example && button.example.length > 0
                ? button.example[0]
                : "";
            if (codeExample) {
              buttonComponent.parameters = [
                {
                  type: "text",
                  text: codeExample,
                },
              ];
            }
          }

          payload.template.components.push(buttonComponent);
        }
      }
    }

    console.log("FINAL PAYLOAD:", JSON.stringify(payload, null, 2));

    // 5. Send the template message
    const response = await axios.post(
      `https://graph.facebook.com/v22.0/${PHONE_ID}/messages`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    // 6. Save to DB (same as before)
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const messageId = `local_${Date.now()}`;
    const messageBody = `${templateDb.TemplateName}_temp`;

    const newMessage = {
      timestamp,
      msgType: "template",
      mediaUrl: templateDb.MediaUrl || null,
      body: messageBody,
      id: messageId,
      userType: "Admin",
      statusId: response?.data?.messages[0]?.id,
    };

    let existingDoc = await Whatsapp.findOne({ From: templateRequest.to });
    if (existingDoc) {
      existingDoc.lastTimeStamp = timestamp;
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
      const dbType = req.query.dbType || req.body?.dbType || "demo";
      io.to(dbType).emit("UpdateMsg", {
        dbType,
        data,
      });
      io.to(dbType).emit("StatusChange", {
        dbType,
        data,
      });
    } else {
      const data = await Whatsapp.create({
        From: req.body.from,
        To: templateRequest.to,
        Messages: [newMessage],
        lastTimeStamp: timestamp,
        msgCount: [newMessage],
      });
      const dbType = req.query.dbType || req.body?.dbType || "demo";
      io.to(dbType).emit("UpdateMsg", {
        dbType,
        data,
      });
      io.to(dbType).emit("StatusChange", {
        dbType,
        data,
      });
    }

    return res.status(200).json({
      success: true,
      message: "Template sent successfully",
      data: response.data,
    });
  } catch (error) {
    console.error(
      "Error sending template:",
      error.response?.data || error.message,
    );
    return res.status(500).json({
      success: false,
      message: "Failed to send template",
      error: error.response?.data || error.message,
    });
  }
};

const syncTemplates = async (req, res) => {
  try {
    const { adminId } = req.params;
    console.log(`🔄 Syncing templates for admin: ${adminId}`);

    // Fetch all templates from Meta
    const response = await axios.get(
      `https://graph.facebook.com/v22.0/${process.env.WABA_ID}/message_templates`,
      {
        headers: {
          Authorization: `Bearer ${process.env.SYSTEMTOKEN}`,
        },
      }
    );

    let syncedCount = 0;
    let mediaDownloaded = 0;
    let mediaSkipped = 0;

    for (const temp of response.data.data) {
      try {
        const header = temp.components.find(c => c.type === "HEADER");
        const body = temp.components.find(c => c.type === "BODY");
        const footer = temp.components.find(c => c.type === "FOOTER");
        const buttons = temp.components.find(c => c.type === "BUTTONS");

        let mediaUrl = "";
        const existing = await TemplateModel.findOne({ TemplateName: temp.name });

        // Check if template has media header
        const hasMediaHeader = header && header.format && header.format !== "TEXT";
        const headerHandle = header?.example?.header_handle?.[0];

        if (hasMediaHeader && headerHandle) {
          try {
            console.log(`📥 Downloading media for template: ${temp.name}`);
            
            // Get media info from Meta
            const mediaInfo = await axios.get(
              `https://graph.facebook.com/v22.0/${headerHandle}`,
              {
                headers: { Authorization: `Bearer ${process.env.SYSTEMTOKEN}` },
              }
            );

            const metaUrl = mediaInfo.data.url;
            
            if (metaUrl) {
              const mimeType = mediaInfo.data.mime_type || "image/jpeg";
              const extension = mimeType.split("/")[1] || "jpg";
              const filename = `${temp.name}_${Date.now()}.${extension}`;

              // Download media
              const mediaData = await axios.get(metaUrl, {
                responseType: "arraybuffer",
                headers: { Authorization: `Bearer ${process.env.SYSTEMTOKEN}` },
              });

              // Save to s3_uploads
              const filePath = path.join(__dirname, "../s3_uploads", filename);
              fs.writeFileSync(filePath, mediaData.data);

              mediaUrl = filename; // Store just the filename
              mediaDownloaded++;
              console.log(`✅ Downloaded: ${filename} for ${temp.name}`);
              console.log(`   Size: ${(mediaData.data.length / 1024).toFixed(2)} KB`);
            } else {
              console.log(`⚠️ No URL found for ${temp.name}`);
              mediaSkipped++;
              mediaUrl = existing?.MediaUrl || "";
            }

          } catch (mediaError) {
            console.log(`⚠️ Skipping media for ${temp.name}: ${mediaError.message}`);
            mediaSkipped++;
            mediaUrl = existing?.MediaUrl || "";
          }
        } else {
          console.log(`ℹ️ ${temp.name} has no media header (text-only)`);
          mediaSkipped++;
          mediaUrl = existing?.MediaUrl || "";
        }

        // Update or create template in database
        await TemplateModel.findOneAndUpdate(
          { TemplateName: temp.name },
          {
            TemplateName: temp.name,
            TemplateId: temp.id,
            languageCode: temp.language,
            category: temp.category,
            status: temp.status,
            headerType: header?.format || "none",
            header: header?.text || "",
            body: body?.text || "",
            footer: footer?.text || "",
            buttons: buttons?.buttons || [],
            MediaUrl: mediaUrl, // ✅ Store the filename
            syncedAt: new Date(),
          },
          { upsert: true, new: true }
        );
        
        syncedCount++;
        
      } catch (templateError) {
        console.error(`❌ Failed to sync ${temp.name}:`, templateError.message);
      }
    }

    return res.json({
      success: true,
      message: "Templates synced successfully",
      stats: {
        total: response.data.data.length,
        synced: syncedCount,
        mediaDownloaded: mediaDownloaded,
        mediaSkipped: mediaSkipped,
      },
    });
    
  } catch (err) {
    console.error("Sync error:", err.response?.data || err);
    return res.status(500).json({
      success: false,
      message: "Failed to sync templates",
      error: err.response?.data || err.message,
    });
  }
};



const createTemplate = async (req, res) => {
  try {
    const adminId = req.params.adminId;

    // 🔥 Use findById
    const AdminExists = await AdminModel.findById(adminId);
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    const templateData = req.body.templateData;
    const mediaKey = req.body.key;
    let mediaId = null;

    // Handle media upload if mediaKey exists and header is media type
    if (mediaKey && templateData.components.header?.format) {
      await TemplateModel.create({
        TemplateId: response.data.id,
        TemplateName: templateData.name,
        languageCode: templateData.language,
        MediaUrl: mediaKey,
        HeaderType: templateData.components.header.format,
      });
      const format = templateData.components.header.format.toLowerCase();

      const mimeTypes = {
        image: "image/jpeg",
        video: "video/mp4",
        document: "application/pdf",
      };

      if (mimeTypes[format]) {
        const mediaUrl = `${"https://febutazchampions.digilateral.com"}/s3_uploads/${mediaKey}`;

        // Download to local uploads folder
        const localPath = await downloadMediaToLocal(mediaUrl, format);

        // Upload to WhatsApp and get media ID
        mediaId = await uploadMediaSimple(localPath, mimeTypes[format]);
        try {
          fs.unlinkSync(localPath);
          console.log("File deleted successfully");
        } catch (err) {
          console.error("Error deleting file:", err);
        }
      }
    }

    // Prepare components array
    const components = [];

    // Add header if exists
    if (
      templateData.components.header?.format &&
      (templateData.components.header?.text || mediaId)
    ) {
      const headerComponent = {
        type: "HEADER",
        format: templateData.components.header.format,
      };

      if (templateData.components.header.format === "text") {
        headerComponent.text = templateData.components.header.text;
      } else if (mediaId) {
        headerComponent.example = {
          header_handle: [mediaId],
        };
      }

      components.push(headerComponent);
    }

    // Handle body component
    const bodyComponent = {
      text: templateData.components.body.text,
      type: "BODY",
    };

    if (
      templateData.components.body.example &&
      /\{\{\d+\}\}/.test(templateData.components.body.text)
    ) {
      bodyComponent.example = templateData.components.body.example;
    }

    components.push(bodyComponent);

    // Add footer if exists
    if (templateData.components.footer?.text) {
      components.push(templateData.components.footer);
    }

    if (templateData.components.buttons?.length > 0) {
      const buttonComponents = {
        type: "BUTTONS",
        buttons: [],
      };

      templateData.components.buttons.forEach((btn, idx) => {
        const button = {
          type: btn.type, // e.g., QUICK_REPLY, URL, PHONE_NUMBER, COPY_CODE
          text: btn.text,
        };

        if (btn.type === "URL") {
          button.url = btn.url;
        }

        if (btn.type === "PHONE_NUMBER") {
          button.phone_number = btn.phone_number;
        }

        if (btn.type === "COPY_CODE") {
          button.example = [btn.example];
        }

        buttonComponents.buttons.push(button);
      });

      components.push(buttonComponents);
    }

    // Create template using form-data if media exists, otherwise JSON
    let response;
    if (mediaId) {
      const templateFormData = new FormData();
      templateFormData.append("name", templateData.name);
      templateFormData.append("category", templateData.category);
      templateFormData.append("language", templateData.language);
      templateFormData.append("components", JSON.stringify(components));

      response = await axios.post(
        `https://graph.facebook.com/v22.0/${WABA_ID}/message_templates`,
        templateFormData,
        {
          headers: {
            ...templateFormData.getHeaders(),
            Authorization: `Bearer ${systemToken}`,
          },
        },
      );
    } else {
      response = await axios.post(
        `https://graph.facebook.com/v22.0/${WABA_ID}/message_templates`,
        {
          name: templateData.name,
          category: templateData.category,
          language: templateData.language,
          components: components,
        },
        {
          headers: {
            Authorization: `Bearer ${systemToken}`,
            "Content-Type": "application/json",
          },
        },
      );
    }

    res.status(200).json({
      success: true,
      message: "Template created successfully",
      data: response.data,
    });
  } catch (error) {
    console.error(
      "Error creating template:",
      error.response?.data || error.message,
    );
    res.status(500).json({
      success: false,
      message: "Failed to create template",
      error: error.response?.data || error.message,
    });
  }
};

const getTemplateDataFromMediaUrl = async (req, res) => {
  try {
    const Id = req.params.adminId;

    const mediaKey = req.params.mediaUrl;
    const AdminExists = await AdminModel.findById(Id);
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    let templateName;

    if (mediaKey.endsWith("_temp")) {
      // If it's a _temp key, extract template name
      templateName = mediaKey.replace("_temp", "");
    } else {
      // Otherwise, find in database
      const response = await TemplateModel.findOne({ MediaUrl: mediaKey });
      if (!response) {
        return res.status(404).json({
          success: false,
          message: "Template not found for given mediaKey",
        });
      }
      templateName = response.TemplateName;
    }

    // Now fetch template from Facebook using templateName
    const templateResponse = await axios.get(
      `https://graph.facebook.com/v22.0/${WABA_ID}/message_templates`,
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
        },
        params: {
          name: templateName,
        },
      },
    );

    return res.status(200).json({
      success: true,
      message: "Template Fetch Success",
      data: templateResponse.data.data[0],
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch template",
      error: error.response?.data || error.message,
    });
  }
};

const handleGetAllUserContacts = async (req, res) => {
  console.time("total");
  try {
    const dbType = req.query.dbType === "company" ? "company" : "demo";
    const { Whatsapp } = getModels(dbType);
    const {
      page = 1,
      limit = 50,
      search,
      selectedName,
      selectedProfileName,
      selectedCompanyName,
      selectedDesignation,
      selectedCompanyEmail,
      selectedPersonalEmail,
      selectedTag,
      groupName,
      campaignName,
      excludeCampaign,
      status,
    } = req.query;

    const skip = (page - 1) * limit;
    let query = {};
    const orConditions = [];

    // Search keyword in multiple fields (only if search term provided)
    if (search) {
      const searchRegex = new RegExp(search, "i");
      orConditions.push(
        { profile: searchRegex },
        { From: searchRegex },
        { Name: searchRegex },
        { CompanyName: searchRegex },
        { Designation: searchRegex },
        { PersonalEmail: searchRegex },
        { CompanyEmail: searchRegex },
        { tags: { $elemMatch: { $regex: searchRegex } } },
        { GroupName: { $elemMatch: { $regex: searchRegex } } },
      );
    }

    // Individual filters (added as AND conditions)
    if (groupName) {
      query.GroupName = { $elemMatch: { $regex: new RegExp(groupName, "i") } };
    }
    if (selectedName) {
      query.Name = new RegExp(selectedName, "i");
    }
    if (selectedProfileName) {
      query.profile = new RegExp(selectedProfileName, "i");
    }

    // Handle multiple company names
    if (selectedCompanyName !== undefined && selectedCompanyName !== "") {
      const companiesArr = selectedCompanyName.split(",").map((c) => c.trim());
      const companiesNonEmpty = companiesArr.filter((c) => c !== "");
      const includeBlank = companiesArr.some((c) => c === "");
      if (companiesNonEmpty.length > 0 || includeBlank) {
        const inArray = includeBlank
          ? [...companiesNonEmpty, "", null]
          : companiesNonEmpty;
        query.CompanyName = { $in: inArray };
      }
    }

    // Handle multiple designations
    if (selectedDesignation !== undefined && selectedDesignation !== "") {
      const designationsArr = selectedDesignation
        .split(",")
        .map((d) => d.trim());
      const designationsNonEmpty = designationsArr.filter((d) => d !== "");
      const includeBlankDesignation = designationsArr.some((d) => d === "");
      if (designationsNonEmpty.length > 0 || includeBlankDesignation) {
        const inArray = includeBlankDesignation
          ? [...designationsNonEmpty, "", null]
          : designationsNonEmpty;
        query.Designation = { $in: inArray };
      }
    }

    if (selectedCompanyEmail) {
      query.CompanyEmail = new RegExp(selectedCompanyEmail, "i");
    }
    if (selectedPersonalEmail) {
      query.PersonalEmail = new RegExp(selectedPersonalEmail, "i");
    }
    if (selectedTag) {
      query.tags = { $elemMatch: { $regex: new RegExp(selectedTag, "i") } };
    }

    // 🔥 FIX: Campaign and Status filtering - use $elemMatch for array filtering
    // 🔥 FIX: Campaign and Status filtering - use $elemMatch for array filtering
if (campaignName || status) {
  console.log("campaignName:", campaignName);
console.log("excludeCampaign:", excludeCampaign);
console.log("typeof excludeCampaign:", typeof excludeCampaign);
  const campaignFilter = {};
  
 // Handle multiple campaign names
const campaignNames = campaignName
  ? campaignName
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean)
  : [];

if (campaignNames.length > 0) {
  const elemMatch = {
    campaignName: {
      $in: campaignNames.map(
        (name) => new RegExp(`^${name}$`, "i")
      ),
    },
  };

  if (status) {
    elemMatch.status = status;
  }

  const isExclude =
  excludeCampaign === true ||
  excludeCampaign === "true";

if (isExclude) {
  campaignFilter.CampaignDetails = {
    $not: {
      $elemMatch: elemMatch,
    },
  };
} else {
  campaignFilter.CampaignDetails = {
    $elemMatch: elemMatch,
  };
}
} else if (status) {
  campaignFilter.CampaignDetails = {
    $elemMatch: {
      status,
    },
  };
}

query = {
  ...query,
  ...campaignFilter,
};
}
    // Attach OR filters if present
    if (orConditions.length > 0) {
      query.$or = orConditions;
    }

    console.log("Query:", JSON.stringify(query, null, 2));
console.time("count");

const totalCount = await Whatsapp.countDocuments(query);

console.timeEnd("count");

console.time("find");

const data = await Whatsapp.find(query)
  .select(
    "From _id profile tags Name CompanyName Designation PersonalEmail CompanyEmail CampaignDetails GroupName createdAt updatedAt",
  )
  .skip(skip)
  .limit(Number(limit))
  .lean();

console.timeEnd("find");
console.timeEnd("total");
    return res.status(200).json({
      success: true,
      data,
      totalCount,
      message: "Paginated Numbers Fetch Success",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const handleGetAllContactsWithoutPagination = async (req, res) => {
  try {
    const dbType = req.query.dbType === "company" ? "company" : "demo";
    const { Whatsapp } = getModels(dbType);
    const {
      search,
      selectedName,
      selectedProfileName,
      selectedCompanyName,
      selectedDesignation,
      selectedCompanyEmail,
      selectedPersonalEmail,
      selectedTag,
      groupName,
      campaignName,
      excludeCampaign,

      status,
    } = req.query;

    let query = {};
    const orConditions = [];

    if (search) {
      const searchRegex = new RegExp(search, "i");
      orConditions.push(
        { profile: searchRegex },
        { From: searchRegex },
        { Name: searchRegex },
        { CompanyName: searchRegex },
        { Designation: searchRegex },
        { PersonalEmail: searchRegex },
        { CompanyEmail: searchRegex },
        { tags: { $elemMatch: { $regex: searchRegex } } },
        { GroupName: { $elemMatch: { $regex: searchRegex } } },
      );
    }

    // Individual filters
    if (groupName) {
      query.GroupName = { $elemMatch: { $regex: new RegExp(groupName, "i") } };
    }
    if (selectedName) {
      query.Name = new RegExp(selectedName, "i");
    }
    if (selectedProfileName) {
      query.profile = new RegExp(selectedProfileName, "i");
    }

    if (selectedCompanyName !== undefined && selectedCompanyName !== "") {
      const companiesArr = selectedCompanyName.split(",").map((c) => c.trim());
      const companiesNonEmpty = companiesArr.filter((c) => c !== "");
      const includeBlank = companiesArr.some((c) => c === "");
      if (companiesNonEmpty.length > 0 || includeBlank) {
        const inArray = includeBlank
          ? [...companiesNonEmpty, "", null]
          : companiesNonEmpty;
        query.CompanyName = { $in: inArray };
      }
    }

    if (selectedDesignation !== undefined && selectedDesignation !== "") {
      const designationsArr = selectedDesignation
        .split(",")
        .map((d) => d.trim());
      const designationsNonEmpty = designationsArr.filter((d) => d !== "");
      const includeBlankDesignation = designationsArr.some((d) => d === "");
      if (designationsNonEmpty.length > 0 || includeBlankDesignation) {
        const inArray = includeBlankDesignation
          ? [...designationsNonEmpty, "", null]
          : designationsNonEmpty;
        query.Designation = { $in: inArray };
      }
    }

    if (selectedCompanyEmail) {
      query.CompanyEmail = new RegExp(selectedCompanyEmail, "i");
    }
    if (selectedPersonalEmail) {
      query.PersonalEmail = new RegExp(selectedPersonalEmail, "i");
    }
    if (selectedTag) {
      query.tags = { $elemMatch: { $regex: new RegExp(selectedTag, "i") } };
    }

    // 🔥 FIX: Campaign and Status filtering
    if (campaignName || status) {
      console.log("campaignName:", campaignName);
console.log("excludeCampaign:", excludeCampaign);
console.log("typeof excludeCampaign:", typeof excludeCampaign);
      const campaignFilter = {};
      
     // Handle multiple campaign names
const campaignNames = campaignName
  ? campaignName
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean)
  : [];

if (campaignNames.length > 0) {
  const elemMatch = {
    campaignName: {
      $in: campaignNames.map(
        (name) => new RegExp(`^${name}$`, "i")
      ),
    },
  };

  if (status) {
    elemMatch.status = status;
  }

  const isExclude =
  excludeCampaign === true ||
  excludeCampaign === "true";

if (isExclude) {
  campaignFilter.CampaignDetails = {
    $not: {
      $elemMatch: elemMatch,
    },
  };
} else {
  campaignFilter.CampaignDetails = {
    $elemMatch: elemMatch,
  };
}
} else if (status) {
  campaignFilter.CampaignDetails = {
    $elemMatch: {
      status,
    },
  };
}

query = {
  ...query,
  ...campaignFilter,
};
    }
    if (orConditions.length > 0) {
      query.$or = orConditions;
    }
console.log("campaignName:", campaignName);
console.log(
  "campaignNames:",
  campaignNames
);
console.log(
  JSON.stringify(query, null, 2)
);
    const totalCount = await Whatsapp.countDocuments(query);

    const data = await Whatsapp.find(query)
      .select(
        "From _id profile tags Name CompanyName Designation PersonalEmail CompanyEmail CampaignDetails GroupName createdAt updatedAt",
      )
      .lean();

    return res.status(200).json({
      success: true,
      data,
      totalCount,
      message: "All Contacts Fetched",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};



const handleAddTagToContacts = async (req, res) => {
  try {
    const { adminId } = req.params;
    const { phoneNumbers, tag, dbType } = req.body;

    const admin = await AdminModel.findById(adminId);

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    const { Whatsapp } = getModels(dbType);

    const result = await Whatsapp.updateMany(
      {
        From: { $in: phoneNumbers },
      },
      {
        $addToSet: {
          tags: tag,
        },
      }
    );

    return res.status(200).json({
      success: true,
      modified: result.modifiedCount,
      message: "Tags updated successfully",
    });
  } catch (err) {
    console.log(err);

    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};




const getDistinctCampaignsWithStatus = async (req, res) => {
  try {
    const dbType = req.query.dbType === "company" ? "company" : "demo";
    const { Whatsapp } = getModels(dbType);
    const { status } = req.query;
    const { id } = req.params; // Get userId from params

    // Build match condition
    const matchCondition = {
      CampaignDetails: { $exists: true, $ne: [] }
    };

    // If status is provided, filter by status
    if (status && status !== "") {
      matchCondition["CampaignDetails.status"] = status;
    }

    // If userId is provided, you might want to filter by user
    // if (id && isValidObjectId(id)) {
    //   matchCondition.userId = new mongoose.Types.ObjectId(id);
    // }

    const result = await Whatsapp.aggregate([
      { $match: matchCondition },
      { $unwind: "$CampaignDetails" },
      ...(status && status !== "" ? [
        { $match: { "CampaignDetails.status": status } }
      ] : []),
      { $group: { _id: "$CampaignDetails.campaignName" } },
      { $match: { _id: { $nin: [null, ""] } } },
      { $sort: { _id: 1 } },
    ]);

    const campaigns = result.map((item) => item._id);

    return res.status(200).json({
      success: true,
      data: campaigns,
      count: campaigns.length,
      message: "Unique campaigns fetched successfully",
    });
  } catch (error) {
    console.error("Error in getDistinctCampaignsWithStatus:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// Use in your controllers

const handleAddContactListByAdmin = async (req, res) => {
  try {
    const Id = req.params.adminId;
    const AdminExists = await AdminModel.findById(Id);
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }
    if (!req.file.path) {
      return res.status(400).json({
        error: "Excel sheet missing",
      });
    }
    // EXCEL SHEET Upload file....
    const workbook = xlsx.readFile(req.file.path);
    const sheetName = workbook.SheetNames[0];
    const sheetData = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    // Check if the Excel sheet is empty
    if (!sheetData || sheetData.length === 0) {
      return res.status(400).json({
        success: false,
        error: "Data Missing",
      });
    }

    const errorMessages = [];

    for (let i = 0; i < sheetData.length; i++) {
      const row = sheetData[i];
      const rowNumber = i + 2; // Assuming headers are on row 1
      console.log("SheetDataExcel :", row);

      const requiredFields = ["Name", "MobileNo"];
      const missingFields = requiredFields.filter(
        (field) => !row[field] || String(row[field]).trim() === "",
      );

      if (missingFields.length > 0) {
        errorMessages.push(
          `Row ${rowNumber}: Missing fields - ${missingFields.join(", ")}`,
        );
        continue; // Skip rest of the row
      }

      // Check the MR exists or not
      let existingUser = await Whatsapp.findOne({
        From: String(row.MobileNo).startsWith("91")
          ? row.MobileNo
          : `91${row.MobileNo}`,
      });

      const tagsArray = Array.isArray(row.Tags)
        ? row.Tags
        : typeof row.Tags === "string" && row.Tags.trim()
          ? row.Tags.split(",")
              .map((tag) => tag.trim())
              .filter((tag) => tag)
          : [];

      if (existingUser) {
        /*const combinedTags = [
          ...new Set([...(existingUser.tags || []), ...tagsArray]),
        ];*/
        const oldTags = Array.isArray(existingUser.tags)
          ? existingUser.tags
          : [];
        const newTags = tagsArray.filter(
          (tag) => !oldTags.includes(tag), // only keep tags not already present
        );
        existingUser.Name = row.Name;
        existingUser.tags = [...oldTags, ...newTags];
        existingUser.adminReadLast = true;
        existingUser.CompanyName = row.CompanyName;
        existingUser.Designation = row.Designation;
        existingUser.PersonalEmail = row.PersonalEmail;
        existingUser.CompanyEmail = row.CompanyEmail;
        await existingUser.save();
      } else {
        // MR doesn't exist, create new MR
        existingUser = new Whatsapp({
          From: String(row.MobileNo).startsWith("91")
            ? row.MobileNo
            : `91${row.MobileNo}`,
          To: "919820770814",
          Name: row.Name,
          tags: tagsArray,
          adminReadLast: true,
          CompanyName: row.CompanyName,
          Designation: row.Designation,
          PersonalEmail: row.PersonalEmail,
          CompanyEmail: row.CompanyEmail,
        });
        await existingUser.save();
      }
    }

    if (errorMessages.length > 0) {
      console.log("Check", errorMessages);
      return res.status(400).json({
        success: false,
        errorType: "validation",
        error: errorMessages,
      });
    }
    fs.unlink(req.file.path, (err) => {
      if (err) console.error("Error deleting uploaded file:", err);
    });
    res
      .status(200)
      .json({ message: "Data uploaded successfully", success: true });
  } catch (error) {
    console.error(error);
    const err = error.message;
    res.status(500).json({
      error: err,
      err,
    });
  }
};

const handleUpdateUserDetails = async (req, res) => {
  try {
    const { adminId, userId } = req.params;

    const AdminExists = await AdminModel.findById(adminId);
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    const checkUserPresent = await Whatsapp.findById(userId);
    if (!checkUserPresent) {
      return res.status(404).json({
        success: false,
        message: "User Not Present",
      });
    }

    // Merge new tags into existing tags
    const updatedTags = [...new Set([...(req.body.Tags || [])])]; // avoids duplicates

    const groupName = Array.isArray(req.body.GroupName)
      ? req.body.GroupName.filter((g) => g && g.trim() !== "") // keep only non-empty strings
      : req.body.GroupName && req.body.GroupName.trim() !== ""
        ? [req.body.GroupName]
        : [];

    await Whatsapp.findByIdAndUpdate(userId, {
      Name: req.body.Name,
      From: req.body.MobileNo,
      tags: updatedTags,
      CompanyName: req.body.CompanyName,
      Designation: req.body.Designation,
      PersonalEmail: req.body.PersonalEmail,
      CompanyEmail: req.body.CompanyEmail,
      GroupName: groupName,
    });

    return res.status(200).json({
      success: true,
      message: "User Update Success",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

const handleCreateNewContact = async (req, res) => {
  try {
    const Id = req.params.adminId;
    const AdminExists = await AdminModel.findById(Id);
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    const checkContactExists = await Whatsapp.findOne({
      From: String(req.body.MobileNo).startsWith("91")
        ? req.body.MobileNo
        : `91${req.body.MobileNo}`,
    });

    if (checkContactExists) {
      return res.status(404).json({
        status: false,
        success: "Contact Details Already Exists",
      });
    }

    if (!req.body.MobileNo) {
      return res.status(404).json({
        status: false,
        success: "Enter Contact No",
      });
    }

    const tagsArray = Array.isArray(req.body.Tags)
      ? req.body.Tags
      : String(req.body.Tags)
          .split(",")
          .map((tag) => tag.trim())
          .filter((tag) => tag);

    const groupName = Array.isArray(req.body.GroupName)
      ? req.body.GroupName.filter((g) => g && g.trim() !== "") // remove null/undefined/""
      : req.body.GroupName && req.body.GroupName.trim() !== ""
        ? [req.body.GroupName]
        : []; // empty array if nothing valid

    await Whatsapp.create({
      From: String(req.body.MobileNo).startsWith("91")
        ? req.body.MobileNo
        : `91${req.body.MobileNo}`,
      To: "919820770814",
      Name: req.body.Name,
      tags: tagsArray,
      adminReadLast: true,
      CompanyName: req.body.CompanyName,
      Designation: req.body.Designation,
      PersonalEmail: req.body.PersonalEmail,
      CompanyEmail: req.body.CompanyEmail,
      GroupName: groupName,
    });

    return res.status(200).json({
      success: false,
      message: "New User Created Success",
    });
  } catch (error) {
    console.error(error);
    const err = error.message;
    res.status(500).json({
      error: err,
      err,
    });
  }
};

const handleDeleteParticularContactDetails = async (req, res) => {
  try {
    const { adminId, userId } = req.params;
    const AdminExists = await AdminModel.findById(adminId);
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }
    const deleteUser = await Whatsapp.findByIdAndDelete(userId);
    return res.status(200).json({
      success: true,
      message: "User Deleted Success",
    });
  } catch (error) {
    console.error(error);
    const err = error.message;
    res.status(500).json({
      error: err,
      err,
    });
  }
};

const handleCreateCampaign = async (req, res) => {
  try {
    const { adminId } = req.params;
    const { CampainName, TemplateName, ContactNo, dbType } = req.body; // ✅ Get dbType from body
    
    console.log("📊 Creating campaign with dbType:", dbType || "demo");
    
    // ✅ Use dbType to get the correct CampaignModel
    const models = getModels(dbType || "demo");
    const CampaignModel = models.CampaignModel;
    
    // 🔥 Use findById
    const AdminExists = await AdminModel.findById(adminId);
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }
    
    if (
      !CampainName ||
      !TemplateName ||
      !Array.isArray(ContactNo) ||
      ContactNo.length === 0
    ) {
      return res.status(404).json({
        success: false,
        message: "Fill All Details",
      });
    }
    
    const contactArray = Array.isArray(ContactNo)
      ? ContactNo.map((phone) =>
          phone.trim().startsWith("91") ? phone.trim() : `91${phone.trim()}`,
        )
      : String(ContactNo)
          .split(",")
          .map((phone) => phone.trim())
          .filter((phone) => phone)
          .map((phone) => (phone.startsWith("91") ? phone : `91${phone}`));

    const checkCampaignPresent = await CampaignModel.find({
      CampainName: CampainName,
    });
    
    if (checkCampaignPresent.length > 0) {
      return res.status(404).json({
        success: false,
        message: "Campaign With This Name Already Exists",
      });
    }
    
    const createCampaign = await CampaignModel.create({
      CampainName: CampainName,
      TemplateName: TemplateName,
      ContactNo: contactArray,
      MessageFrom: "919820770814",
      dbType: dbType || "demo", // ✅ Store dbType in campaign
    });
    
    await createCampaign.save();
    
    // ✅ Pass dbType to checkCampaigns
    checkCampaigns(CampainName, dbType || "demo");
    
    return res.status(200).json({
      success: true,
      message: "Campaign Created Success",
    });
  } catch (error) {
    console.error(error);
    const err = error.message;
    res.status(500).json({
      error: err,
      err,
    });
  }
};

const handleGetAllCreatedCampaign = async (req, res) => {
  //  console.log("🔥 handleGetAllCreatedCampaign HIT");
  try {
    const { adminId } = req.params;
    const { dbType = "demo" } = req.query;

    const { Whatsapp } = getModels(dbType);
// console.log("Collection:", CampaignModel.collection.name);

// const doc = await CampaignModel.findOne({
//   _id: "6a3cc3a11e27af72cd7251bd",
// }).lean();

// console.log("Document from model:");
// console.log(JSON.stringify(doc, null, 2));
    const AdminExists = await AdminModel.findById(adminId).lean();
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    const count = await CampaignModel.countDocuments();

    console.log(
      "Using DB:",
      dbType,
      "CampaignModel:",
      CampaignModel?.collection?.name,
      "Count:",
      count,
    );

    console.log(
      "Using DB:",
      dbType,
      "Count:",
      await CampaignModel.countDocuments(),
    );

  const campaigns = await Whatsapp.aggregate([
  {
    $unwind: "$CampaignDetails",
  },

  {
    $group: {
      _id: "$CampaignDetails.campaignName",

      CampainName: {
        $first: "$CampaignDetails.campaignName",
      },

      TemplateName: {
        $first: "$CampaignDetails.Templatename",
      },

     createdAt: {
  $min: "$CampaignDetails.createdAt",
},

      CampainCompleted: {
  $max: "$CampaignDetails.updatedAt",
},

      totalContacts: {
        $sum: 1,
      },

      Sent: {
        $sum: {
          $cond: [
            {
              $in: [
                "$CampaignDetails.status",
                ["sent", "delivered", "read"],
              ],
            },
            1,
            0,
          ],
        },
      },

      Delivered: {
        $sum: {
          $cond: [
            {
              $in: [
                "$CampaignDetails.status",
                ["delivered", "read"],
              ],
            },
            1,
            0,
          ],
        },
      },

      Read: {
        $sum: {
          $cond: [
            {
              $eq: [
                "$CampaignDetails.status",
                "read",
              ],
            },
            1,
            0,
          ],
        },
      },

      Failed: {
        $sum: {
          $cond: [
            {
              $eq: [
                "$CampaignDetails.status",
                "failed",
              ],
            },
            1,
            0,
          ],
        },
      },

      Replied: {
        $sum: {
          $cond: [
            {
              $eq: [
                "$CampaignDetails.status",
                "replied",
              ],
            },
            1,
            0,
          ],
        },
      },
    },
  },

  {
    $sort: {
      createdAt: -1,
    },
  },
]);
    return res.status(200).json({
      success: true,
      message: "Fetch All Campaign Details with counts",
      data: campaigns,
    });
  } catch (error) {
    console.error("❌ handleGetAllCreatedCampaign failed", {
      adminId: req.params?.adminId,
      dbType: req.query?.dbType,
      error: error?.message,
      stack: error?.stack,
    });

    return res.status(500).json({
      success: false,
      error: error.message,
      stack: error.stack,
      dbType: req.query?.dbType,
    });
  }
};

const handleAddGroupContactListByAdmin = async (req, res) => {
  try {
    const Id = req.params.adminId;
    const GroupName = req.body.GroupName;
    const AdminExists = await AdminModel.findById(Id);
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }
    if (!req.file.path) {
      return res.status(400).json({
        error: "Excel sheet missing",
      });
    }
    // EXCEL SHEET Upload file....
    const workbook = xlsx.readFile(req.file.path);
    const sheetName = workbook.SheetNames[0];
    const sheetData = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    // Check if the Excel sheet is empty
    if (!sheetData || sheetData.length === 0) {
      return res.status(400).json({
        success: false,
        error: "Data Missing",
      });
    }

    const errorMessages = [];

    for (let i = 0; i < sheetData.length; i++) {
      const row = sheetData[i];
      const rowNumber = i + 2; // Assuming headers are on row 1
      console.log("SheetDataExcel :", row);

      const requiredFields = ["MobileNo"];
      const missingFields = requiredFields.filter(
        (field) => !row[field] || String(row[field]).trim() === "",
      );

      if (missingFields.length > 0) {
        errorMessages.push(
          `Row ${rowNumber}: Missing fields - ${missingFields.join(", ")}`,
        );
        continue; // Skip rest of the row
      }

      let rawMobile = String(row.MobileNo).replace(/[^0-9]/g, ""); // remove non-digits

      // Handle leading zero
      if (rawMobile.length > 10 && rawMobile.startsWith("0")) {
        rawMobile = rawMobile.slice(1);
      }

      // Add 91 if it's only a 10-digit number
      if (rawMobile.length === 10) {
        rawMobile = `91${rawMobile}`;
      }

      // Optional: validate final format
      if (rawMobile.length !== 12 || !rawMobile.startsWith("91")) {
        throw new Error(`Invalid mobile number format: ${row.MobileNo}`);
      }

      let existingUser = await Whatsapp.findOne({
        From: String(row.MobileNo).startsWith("91")
          ? row.MobileNo
          : `91${row.MobileNo}`,
      });

      const tagsArray = Array.isArray(row.Tags)
        ? row.Tags
        : typeof row.Tags === "string" && row.Tags.trim()
          ? row.Tags.split(",")
              .map((tag) => tag.trim())
              .filter((tag) => tag)
          : [];

      if (existingUser) {
        /*const combinedTags = [
          ...new Set([...(existingUser.tags || []), ...tagsArray]),
        ];*/
        const oldTags = Array.isArray(existingUser.tags)
          ? existingUser.tags
          : [];
        const newTags = tagsArray.filter(
          (tag) => !oldTags.includes(tag), // only keep tags not already present
        );
        existingUser.Name = row.Name;
        existingUser.tags = [...oldTags, ...newTags];
        existingUser.adminReadLast = true;
        existingUser.CompanyName = row.CompanyName;
        existingUser.Designation = row.Designation;
        existingUser.PersonalEmail = row.PersonalEmail;
        existingUser.CompanyEmail = row.CompanyEmail;
        if (!existingUser.GroupName.includes(GroupName)) {
          existingUser.GroupName.push(GroupName);
        }
        await existingUser.save();
      } else {
        const formattedGroupName = [GroupName];
        existingUser = new Whatsapp({
          From: String(row.MobileNo).startsWith("91")
            ? row.MobileNo
            : `91${row.MobileNo}`,
          To: "919820770814",
          Name: row.Name,
          tags: tagsArray,
          adminReadLast: true,
          CompanyName: row.CompanyName,
          Designation: row.Designation,
          PersonalEmail: row.PersonalEmail,
          CompanyEmail: row.CompanyEmail,
          GroupName: formattedGroupName,
        });
        await existingUser.save();
      }
    }

    if (errorMessages.length > 0) {
      return res.status(400).json({
        success: false,
        errorType: "validation",
        error: errorMessages,
      });
    }
    fs.unlink(req.file.path, (err) => {
      if (err) console.error("Error deleting uploaded file:", err);
    });
    res
      .status(200)
      .json({ message: "Data uploaded successfully", success: true });
  } catch (error) {
    console.error(error);
    const err = error.message;
    res.status(500).json({
      error: err,
      err,
    });
  }
};


const handleRetrySendingTemplates = async (req, res) => {
  try {
    const { adminId } = req.params;
    const { dbType = "demo" } = req.query;

    const {
      campaignName,
      templateName,
      FailedContactNo,
    } = req.body;

    const AdminExists = await AdminModel.findById(adminId);

    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    if (
      !Array.isArray(FailedContactNo) ||
      FailedContactNo.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Failed Contacts Not Found",
      });
    }

    const { Whatsapp } = getModels(dbType);

    // Verify campaign exists in WhatsappModel
    const campaignExists = await Whatsapp.exists({
      CampaignDetails: {
        $elemMatch: {
          campaignName,
          Templatename: templateName,
        },
      },
    });

    if (!campaignExists) {
      return res.status(404).json({
        success: false,
        message: "Campaign Not Found",
      });
    }

    // Start retry
    const campaign = {
  CampainName: campaignName,
  TemplateName: templateName,
  dbType,
};

await retrySendingCampaigns(
  campaign,
  FailedContactNo,
  templateName
);

    return res.status(200).json({
      success: true,
      message: "Retry Sending Message Success",
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

const handleGetSingleCampaignDetails = async (req, res) => {
  try {
    console.time("Total API");

    const { adminId } = req.params;
    const {
      campaignName,
      templateName,
      dbType = "demo",
    } = req.query;

    console.time("Admin");

    const adminExists = await AdminModel.findById(adminId).lean();

    console.timeEnd("Admin");

    if (!adminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    const { Whatsapp, MrModel } = getModels(dbType);

    console.time("Whatsapp");

    const whatsappEntries = await Whatsapp.aggregate([
      {
        $match: {
          "CampaignDetails.campaignName": campaignName,
          "CampaignDetails.Templatename": templateName,
        },
      },
      {
        $project: {
          From: 1,
          Name: 1,
          profile: 1,
          tags: 1,
          CompanyName: 1,
          Designation: 1,
          PersonalEmail: 1,
          CompanyEmail: 1,
          createdAt: 1,
          updatedAt: 1,

          CampaignDetails: {
            $filter: {
              input: "$CampaignDetails",
              as: "c",
              cond: {
                $and: [
                  {
                    $eq: ["$$c.campaignName", campaignName],
                  },
                  {
                    $eq: ["$$c.Templatename", templateName],
                  },
                ],
              },
            },
          },
        },
      },
    ]);

    console.timeEnd("Whatsapp");

    if (!whatsappEntries.length) {
      return res.status(404).json({
        success: false,
        message: "Campaign Not Found",
      });
    }

    console.time("MR");

    const phoneNumbers = whatsappEntries
      .map((doc) => doc.From?.replace(/^91/, ""))
      .filter(Boolean);

    const mrList = await MrModel.find(
      {
        PhoneNo: { $in: phoneNumbers },
      },
      {
        PhoneNo: 1,
        MrId: 1,
        MrName: 1,
        HQ: 1,
        Region: 1,
      }
    ).lean();

    const mrMap = new Map();

    mrList.forEach((mr) => {
      mrMap.set(mr.PhoneNo, mr);
    });

    console.timeEnd("MR");

    const firstWhatsapp = whatsappEntries[0];

    const findCampaign = {
      CampainName: campaignName,
      TemplateName: templateName,
      createdAt: firstWhatsapp.createdAt,
      updatedAt: firstWhatsapp.updatedAt,
      CampaignDetails: [],
    };

    for (const contact of whatsappEntries) {
      const campaignDetail = contact.CampaignDetails[0];

      if (!campaignDetail) continue;

      const mr = mrMap.get(contact.From.replace(/^91/, ""));

      findCampaign.CampaignDetails.push({
        ...campaignDetail,

        ContactNo: contact.From,
        From: contact.From,

        Name: contact.Name || "",
        profile: contact.profile || "",
        tags: contact.tags || [],
        CompanyName: contact.CompanyName || "",
        Designation: contact.Designation || "",
        PersonalEmail: contact.PersonalEmail || "",
        CompanyEmail: contact.CompanyEmail || "",

        MrId: mr?.MrId || "",
        MrName: mr?.MrName || "",
        HQ: mr?.HQ || "",
        Region: mr?.Region || "",

        createdAt: contact.createdAt || null,
        updatedAt: contact.updatedAt || null,

        Replayed: campaignDetail.Replayed || false,
      });
    }

    console.log("Contacts:", findCampaign.CampaignDetails.length);

    console.timeEnd("Total API");

    return res.status(200).json(findCampaign);
  } catch (error) {
    console.error("handleGetSingleCampaignDetails Error:", error);

    return res.status(500).json({
      success: false,
      error: error.message,
      stack: error.stack,
    });
  }
};

const handleGetSingleTemplateDetails = async (req, res) => {
  try {
    const { adminId: Id, templateName } = req.params;

    const AdminExists = await AdminModel.findById(Id);
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    const templateResponse = await axios.get(
      `https://graph.facebook.com/v22.0/${WABA_ID}/message_templates`,
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
        },
        params: {
          name: `${templateName}`,
        },
      },
    );

    if (!templateResponse?.data?.data?.length) {
      return res.status(404).json({
        success: false,
        message: "Template Not Found",
      });
    }

    const component = templateResponse.data.data[0]?.components[0];

    if (component?.format === "VIDEO" || component?.format === "IMAGE") {
      const findTemplate = await TemplateModel.findOne({
        TemplateName: templateName,
      });

      if (findTemplate?.MediaUrl) {
        // Add MediaUrl to the first component
        component.MediaUrl = findTemplate.MediaUrl;
      }

      return res.status(200).json(templateResponse.data.data);
    }

    // For non-video/image, just return as-is
    return res.status(200).json(templateResponse.data.data);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: error.message,
    });
  }
};

function validateFlow(nodes, edges) {
  const warnings = [];
  const startNodes = nodes.filter((n) => n.type === "start");
  if (startNodes.length !== 1)
    warnings.push(
      `Flow should have exactly one Start node (found ${startNodes.length}).`,
    );

  // Reachability
  const startId = startNodes[0]?.id;
  if (startId) {
    const adj = new Map();
    for (const e of edges) {
      if (!adj.has(e.source)) adj.set(e.source, []);
      adj.get(e.source).push(e.target);
    }
    const seen = new Set([startId]);
    const q = [startId];
    while (q.length) {
      const v = q.shift();
      for (const w of adj.get(v) || [])
        if (!seen.has(w)) {
          seen.add(w);
          q.push(w);
        }
    }
    const unreachable = nodes.filter((n) => !seen.has(n.id));
    if (unreachable.length)
      warnings.push(
        `Unreachable nodes: ${unreachable
          .map((n) => `${n.type}(${n.id})`)
          .join(", ")}`,
      );
  }

  // WA specific
  for (const n of nodes) {
    if (n.type === "wa_buttons") {
      const opts = n.data?.options || [];
      if (opts.length === 0 || opts.length > 3)
        warnings.push(`WA Buttons ${n.id} must have 1–3 options.`);
      for (const o of opts) {
        if ((o.title || "").length > 20)
          warnings.push(`Button title too long in ${n.id}: "${o.title}"`);
        const has = edges.some(
          (e) => e.source === n.id && e.sourceHandle === o.id,
        );
        if (!has)
          warnings.push(
            `Buttons ${n.id} option "${o.title}" is not connected.`,
          );
      }
    }
    if (n.type === "wa_list") {
      const btn = n.data?.buttonText || "";
      if (!btn || btn.length > 20)
        warnings.push(`WA List ${n.id} button text required (≤20 chars).`);
      for (const s of n.data?.sections || [])
        if ((s.rows || []).length > 10)
          warnings.push(`WA List section "${s.title}" exceeds 10 rows.`);
    }
    if (n.type === "wa_template") {
      if (!n.data?.name) warnings.push(`Template ${n.id} needs a name.`);
      const buttons = n.data?.buttons || [];
      if (buttons.length > 3) warnings.push(`Template ${n.id} max 3 buttons.`);
    }
  }

  return warnings;
}

function exportToMetaMessages(nodes, edges) {
  // Simple linear traversal for demo (first outgoing edge). For branches, include edge labels in your runtime.
  const start = nodes.find((n) => n.type === "start");
  if (!start) return { messages: [], schema: {} };
  const adj = new Map();
  for (const e of edges) {
    if (!adj.has(e.source)) adj.set(e.source, []);
    adj.get(e.source).push(e);
  }
  const ordered = [];
  let cur = start.id;
  const seen = new Set();
  let guard = 0;
  while (cur && guard++ < 999) {
    const node = nodes.find((n) => n.id === cur);
    if (!node) break;
    if (seen.has(cur) && node.type !== "end_session") break;
    seen.add(cur);
    ordered.push(node);
    const e = (adj.get(cur) || [])[0];
    cur = e?.target;
  }

  const messages = [];
  for (const n of ordered) {
    if (n.type === "message")
      messages.push({ type: "text", text: { body: n.data.text || "" } });
    if (n.type === "wa_buttons")
      messages.push({
        type: "interactive",
        interactive: {
          type: "button",
          body: { text: n.data.prompt || "" },
          action: {
            buttons: (n.data.options || []).slice(0, 3).map((o) => ({
              type: "reply",
              reply: { id: o.id, title: (o.title || "").slice(0, 20) },
            })),
          },
        },
      });
    if (n.type === "wa_list")
      messages.push({
        type: "interactive",
        interactive: {
          type: "list",
          body: { text: n.data.body || "" },
          action: {
            button: n.data.buttonText || "View",
            sections: (n.data.sections || []).map((s) => ({
              title: s.title,
              rows: (s.rows || [])
                .slice(0, 10)
                .map((r) => ({ id: r.id, title: r.title })),
            })),
          },
        },
      });
    if (n.type === "wa_media")
      messages.push({
        type: n.data.mediaType || "image",
        [n.data.mediaType || "image"]: {
          link: n.data.url,
          caption: n.data.caption,
        },
      });
    if (n.type === "wa_template")
      messages.push({
        type: "template",
        template: {
          name: n.data.name,
          language: { code: n.data.language || "en_US" },
          components: [
            ...(n.data.headerType && n.data.headerType !== "none"
              ? [{ type: "header", format: n.data.headerType.toUpperCase() }]
              : []),
            {
              type: "body",
              parameters: (n.data.bodyParams || []).map((p) => ({
                type: "text",
                text: `{{${p}}}`,
              })),
            },
            ...((n.data.buttons || []).length
              ? [{ type: "button", sub_type: "quick_reply", index: 0 }]
              : []),
          ],
        },
      });
    if (n.type === "end_session")
      messages.push({ type: "text", text: { body: "[Session Ended]" } });
  }

  const schema = {
    nodes: nodes.map((n) => ({ id: n.id, type: n.type, data: n.data })),
    edges,
  };
  return { messages, schema };
}

const handleAddFlows = async (req, res) => {
  try {
    const { adminId } = req.params;
    const adminExists = await AdminModel.findById(adminId);

    if (!adminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    const { name, description, nodes, edges, webhookUrl } = req.body;

    // Validate flow structure
    const validationWarnings = validateFlow(nodes, edges);

    const flow = await FlowModel.create({
      name,
      description,
      nodes,
      edges,
      adminId,
      webhookUrl,
      isActive: true,
      metadata: { validationWarnings },
    });

    return res.status(200).json({
      success: true,
      message: "Flow Saved Successfully",
      data: flow,
      warnings: validationWarnings,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};
const getFlowById = async (req, res) => {
  try {
    const { flowId } = req.params;

    const flow = await FlowModel.findById(flowId);

    if (!flow) {
      return res.status(404).json({
        success: false,
        message: "Flow not found",
      });
    }

    res.status(200).json({
      success: true,
      data: flow,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
const getFlowsByAdmin = async (req, res) => {
  try {
    const { adminId } = req.params;

    const flows = await FlowModel.find({
      adminId,
      isActive: true,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      data: flows,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};
const updateFlowTrigger = async (req, res) => {
  try {
    const { flowId } = req.params;
    const { trigger } = req.body;

    const flow = await FlowModel.findByIdAndUpdate(
      flowId,
      {
        trigger,
      },
      { new: true },
    );

    return res.json({
      success: true,
      data: flow,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
const updateFlowSettings = async (req, res) => {
  try {
    const { flowId } = req.params;

    const { trigger, description, thumbnail } = req.body;

    const flow = await FlowModel.findByIdAndUpdate(
      flowId,
      {
        trigger,
        description,
        thumbnail,
      },
      { new: true },
    );

    return res.json({
      success: true,
      data: flow,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
const uploadFlowThumbnail = async (req, res) => {
  try {
    const { flowId } = req.params;
    const dbType = req.query.dbType || req.headers["x-db-type"] || "demo";

    console.log("📁 Upload request received:", {
      flowId,
      dbType,
      file: req.file ? req.file.filename : "No file",
    });

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
      });
    }

    // Import models with dbType
    const { getModels } = require("../config/multidb");
    const models = getModels(dbType);

    // 🔥 FIX: Use the correct model name - 'Flow' or 'Flows' based on your schema
    // Check what models are available
    console.log("📊 Available models:", Object.keys(models));

    // Try to find the flow model (could be 'Flow', 'Flows', or 'FlowModel')
    const FlowModel = models.Flow || models.Flows || models.FlowModel;

    if (!FlowModel) {
      console.error(
        "❌ Flow model not found. Available models:",
        Object.keys(models),
      );
      return res.status(500).json({
        success: false,
        message: `Flow model not found. Available models: ${Object.keys(models).join(", ")}`,
      });
    }

    console.log("📁 Uploaded file:", req.file.filename);
    console.log("🏷️ Flow ID:", flowId);
    console.log("🗄️ DB Type:", dbType);
    console.log("📊 Using model:", FlowModel.collection.name);

    // Get the base URL for the file
    const protocol = req.protocol;
    const host = req.get("host");
    const baseUrl = process.env.BASE_URL || `${protocol}://${host}`;
    const thumbnailUrl = `${baseUrl}/s3_uploads/${req.file.filename}`;

    console.log("🔗 Thumbnail URL:", thumbnailUrl);

    // Find and update the flow
    const flow = await FlowModel.findById(flowId);

    if (!flow) {
      return res.status(404).json({
        success: false,
        message: "Flow not found",
      });
    }

    // Update thumbnail
    flow.thumbnail = thumbnailUrl;
    await flow.save();

    console.log("✅ Thumbnail updated for flow:", flowId);

    return res.json({
      success: true,
      thumbnail: thumbnailUrl,
      data: flow,
    });
  } catch (error) {
    console.error("❌ Error uploading thumbnail:", error);
    console.error("Stack trace:", error.stack);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
      stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
    });
  }
};
// Add this function after your other flow-related functions
const deleteFlow = async (req, res) => {
  try {
    const { flowId } = req.params;
    const { adminId } = req.params; // If you have adminId in params

    // If you want to verify admin exists
    if (adminId) {
      const adminExists = await AdminModel.findById(adminId);
      if (!adminExists) {
        return res.status(404).json({
          success: false,
          message: "Admin Not Found",
        });
      }
    }

    // Find and delete the flow
    const flow = await FlowModel.findByIdAndDelete(flowId);

    if (!flow) {
      return res.status(404).json({
        success: false,
        message: "Flow not found",
      });
    }

    // Also delete any active flow sessions associated with this flow
    await FlowSessionModel.deleteMany({ flowId: flowId });

    return res.status(200).json({
      success: true,
      message: "Flow deleted successfully",
      data: flow,
    });
  } catch (error) {
    console.error("Error deleting flow:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
    });
  }
};

// Alternative version without adminId check (if adminId is not in params)
const deleteFlowSimple = async (req, res) => {
  try {
    const { flowId } = req.params;

    const flow = await FlowModel.findByIdAndDelete(flowId);

    if (!flow) {
      return res.status(404).json({
        success: false,
        message: "Flow not found",
      });
    }

    // Also delete any active flow sessions associated with this flow
    await FlowSessionModel.deleteMany({ flowId: flowId });

    return res.status(200).json({
      success: true,
      message: "Flow deleted successfully",
      data: flow,
    });
  } catch (error) {
    console.error("Error deleting flow:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Internal Server Error",
    });
  }
};

const handleDeleteParticularGroup = async (req, res) => {
  try {
    const allWhatsappDocs = await Whatsapp.find({});

    if (!allWhatsappDocs || allWhatsappDocs.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No WhatsApp data found",
      });
    }

    let cleanedCount = 0;
    let deletedCount = 0;

    for (const doc of allWhatsappDocs) {
      const originalGroups = doc.GroupName || [];

      // Keep only "Clients"
      const updatedGroups = originalGroups.filter(
        (groupName) => groupName === "Clients",
      );

      if (updatedGroups.length === 0) {
        // No "Clients" group left → delete the whole document
        await Whatsapp.deleteOne({ _id: doc._id });
        deletedCount++;
      } else if (updatedGroups.length < originalGroups.length) {
        // Some groups were removed → update document
        doc.GroupName = updatedGroups;
        await doc.save();
        cleanedCount++;
      }
    }

    return res.status(200).json({
      success: true,
      message: "WhatsApp groups cleaned successfully",
      cleanedDocuments: cleanedCount,
      deletedDocuments: deletedCount,
    });
  } catch (error) {
    console.error("Error cleaning WhatsApp data:", error);
    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

const handleAddQuestions = async (req, res) => {
  try {
    const { adminId } = req.params;
    const AdminExists = await AdminModel.findById(adminId);
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    const {
      QuestionName,
      Options,
      Type,
      Score,
      RefrenceAnswer,
      QuestionType,
      Timer,
    } = req.body;

    await QuestionModel.create({
      QuestionName: QuestionName,
      Options: Options,
      Type: Type,
      Score: Score,
      RefrenceAnswer: RefrenceAnswer,
      QuestionType: QuestionType,
      Timer: Timer,
    });
    return res.status(200).json({
      success: true,
      message: "Question Added Success",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: error.message,
    });
  }
};

const handleGetQuizReports = async (req, res) => {
  try {
    const { adminId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    // Check admin
    const AdminExists = await AdminModel.findById(adminId);
    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    // Fetch quiz data
    const QuizData = await Session.find({})
      .skip(skip)
      .limit(Number(limit))
      .lean();

    // Collect all phoneNumbers & questionIds for batch fetching
    const phoneNumbers = QuizData.map((q) => q.phoneNumber);
    const allQuestionIds = QuizData.flatMap(
      (q) => q.answers?.map((a) => a.questionId) || [],
    );

    // Fetch all Whatsapp & Questions in one go
    const whatsappMap = await Whatsapp.find({ From: { $in: phoneNumbers } })
      .select("Name From profile -_id")
      .lean()
      .then((data) => {
        const map = {};
        data.forEach((w) => {
          map[w.From] = w;
        });
        return map;
      });

    const questionMap = await QuestionModel.find({
      _id: { $in: allQuestionIds },
    })
      .select("QuestionName")
      .lean()
      .then((data) => {
        const map = {};
        data.forEach((q) => {
          map[q._id.toString()] = q.QuestionName;
        });
        return map;
      });

    // Merge whatsapp data + question names
    const QuizDataWithMerged = QuizData.map((q) => {
      const whatsappInfo = whatsappMap[q.phoneNumber] || {};
      const answersWithNames = (q.answers || []).map((a) => ({
        ...a,
        QuestionName: questionMap[a.questionId] || null,
      }));
      return {
        ...q,
        ...whatsappInfo,
        answers: answersWithNames,
      };
    });

    const totalCount = await Session.countDocuments();

    return res.status(200).json({
      success: true,
      message: "Paginated Data Success",
      QuizData: QuizDataWithMerged,
      totalCount,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: error.message,
    });
  }
};

const GetRecentContacts = async (req, res) => {
  console.log("🔥 GetRecentContacts HIT");

  try {
    const io = socket.getIo();
    const Id = req.params.adminId;
    const dbType = req.query.dbType === "company" ? "company" : "demo";
    const { Whatsapp } = getModels(dbType);

    console.log("before admin");

    // Validate admin exists
    const AdminExists = await AdminModel.findById(Id);

    if (!AdminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    console.log("after admin");

    // Last 24 hours
    const nowSeconds = Math.floor(Date.now() / 1000);
    const twentyFourHoursAgoSeconds = nowSeconds - 24 * 60 * 60;

    const excludedNumber = "919820770814";

    console.time("aggregate");

    const matchStage = {
  From: { $ne: excludedNumber },
};

if (dbType === "demo") {
  matchStage["GroupName.0"] = { $exists: true };
}

const contacts = await Whatsapp.aggregate([
  {
    $match: matchStage,
  },
  {
    $project: {
      profile: 1,
      Name: 1,
      From: 1,
      lastUserMessage: {
        $arrayElemAt: [
          {
            $filter: {
              input: "$Messages",
              as: "msg",
              cond: {
                $eq: ["$$msg.userType", "User"],
              },
            },
          },
          -1,
        ],
      },
    },
  },
  {
    $match: {
      "lastUserMessage.timestamp": {
        $gte: String(twentyFourHoursAgoSeconds),
      },
    },
  },
  {
    $project: {
      _id: 0,
      profile: 1,
      Name: 1,
      From: 1,
      lastTimeStamp: "$lastUserMessage.timestamp",
    },
  },
  {
    $sort: {
      lastTimeStamp: -1,
    },
  },
]);

    console.timeEnd("aggregate");
    console.log("Contacts:", contacts.length);

    // Emit to all connected admins
    io.emit("UpdateRecentContact", contacts);

    return res.status(200).json({
      success: true,
      data: contacts,
      count: contacts.length,
      message: "Recent contacts fetched successfully",
    });
  } catch (error) {
    console.error("Error fetching recent contacts:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const handleAddReplyMessagesClient = async (req, res) => {
  try {
    const io = socket.getIo();
    const Id = req.params.adminId;
    // Validate admin exists
    const AdminExists = await AdminModel.findById(Id);
    if (!AdminExists) {
      return res
        .status(404)
        .json({ success: false, message: "Admin Not Found" });
    }
    const { ReplyText } = req.body;
    let replyDoc = await ReplyModel.findOne(); // assuming only one doc exists

    if (!replyDoc) {
      // Create new doc with first reply
      replyDoc = new ReplyModel({ ReplyMessages: [ReplyText] });
      await replyDoc.save();
    } else {
      // Check if reply already exists in array
      if (!replyDoc.ReplyMessages.includes(ReplyText)) {
        replyDoc.ReplyMessages.push(ReplyText);
        await replyDoc.save();
      }
    }
    io.emit("replyTxt", replyDoc);
    res.json({ success: true, data: replyDoc });
  } catch (error) {
    console.error("Error fetching recent Reply Messages:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const handleGetAllReplyMessges = async (req, res) => {
  try {
    const Id = req.params.adminId;

    const AdminExists = await AdminModel.findById(Id);
    if (!AdminExists) {
      return res
        .status(404)
        .json({ success: false, message: "Admin Not Found" });
    }

    const response = await ReplyModel.find({});
    return res.status(200).json({ data: response[0].ReplyMessages });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const handleAddNumberToBlackList = async (req, res) => {
  try {
    const Id = req.params.adminId;

    const AdminExists = await AdminModel.findById(Id);
    if (!AdminExists) {
      return res
        .status(404)
        .json({ success: false, message: "Admin Not Found" });
    }
    const { BlockNo } = req.body;

    // Find the blacklist doc (only one for whole system)
    let blockDoc = await BlockModel.findOne();
    if (!blockDoc) {
      blockDoc = new BlockModel({ BlockNumber: [] });
    }

    // Check if number already exists
    const exists = blockDoc.BlockNumber.find((b) => b.MobileNo === BlockNo);

    if (exists) {
      return res.status(400).json({
        success: false,
        message: "Number Already Blacklisted",
      });
    }

    // Add new number
    blockDoc.BlockNumber.push({
      MobileNo: BlockNo,
      isBlock: true,
    });

    await blockDoc.save();

    return res.status(200).json({
      success: true,
      message: "Number Blocked Successfully",
    });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const handleCheckBlackListed = async (req, res) => {
  try {
    const Id = req.params.adminId;

    const AdminExists = await AdminModel.findById(Id);
    if (!AdminExists) {
      return res
        .status(404)
        .json({ success: false, message: "Admin Not Found" });
    }
    const { mobileNo } = req.params;
    // Find the blacklist doc (only one for whole system)
    let blockDoc = await BlockModel.findOne();
    if (!blockDoc) {
      blockDoc = new BlockModel({ BlockNumber: [] });
    }
    // Check if number already exists
    const exists = blockDoc.BlockNumber.find((b) => b?.MobileNo === mobileNo);
    if (exists?.isBlock === true) {
      return res.status(200).json({
        success: true,
        message: "No is BlackListed",
        blockListed: true,
      });
    } else {
      return res.status(200).json({
        success: true,
        message: "No is NOT BlackListed",
        blockListed: false,
      });
    }
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

// Helper functions for date formatting
function formatDate(date) {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
}

function formatTime(date) {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

async function checkCampaigns(CampainName, dbType = "demo") {
  try {
    const io = socket.getIo();
    const now = new Date();
    const processedContacts = new Set();

    // Conservative settings for limited resources
    const BATCH_SIZE = 50; // Smaller batches for 1 CPU
    const DELAY_BETWEEN_BATCHES = 2000; // 2 seconds between batches
    const DELAY_BETWEEN_MESSAGES = 200; // 200ms between individual messages
    const MAX_CONCURRENT_DB = 3; // Limit concurrent DB operations

    // ✅ Use the correct models for this dbType
    const models = getModels(dbType);
    const CampaignModel = models.CampaignModel;
    const WhatsappModel = models.WhatsappModel;

    console.log(`📊 checkCampaigns called with dbType: ${dbType}`);

    const campaigns = await CampaignModel.find({
      $or: [{ status: { $exists: false } }, { status: true }],
    }).lean();

    for (const campaign of campaigns) {
      console.log(`Triggering campaign: ${campaign.CampainName}`);
      
      // ✅ Get dbType from campaign or use passed value
      const campaignDbType = campaign.dbType || dbType || "demo";
      
      // Update campaign status
      await CampaignModel.updateOne(
        { _id: campaign._id },
        { $set: { status: false } },
      );

      // Get template details once per campaign
      const templateDetails = await getTemplateDetailsOptimized(
        campaign.TemplateName,
      );
      if (!templateDetails) {
        console.error(`Template not found: ${campaign.TemplateName}`);
        continue;
      }

      const languageCode = templateDetails?.language?.code || "en_US";
      const uniqueContacts = [...new Set(campaign.ContactNo)];

      // Pre-process media once per campaign
      const mediaInfo = await prepareMediaOptimized(campaign, templateDetails);

      // Process contacts in small batches
      const contactBatches = chunkArray(uniqueContacts, BATCH_SIZE);
      let totalProcessed = 0;

      for (let i = 0; i < contactBatches.length; i++) {
        const batch = contactBatches[i];
        console.log(
          `Processing batch ${i + 1}/${contactBatches.length} (${
            batch.length
          } contacts)`,
        );

        // ✅ Pass campaignDbType to processBatchSequentially
        await processBatchSequentially(
          batch,
          campaign,
          templateDetails,
          languageCode,
          mediaInfo,
          io,
          campaignDbType // ✅ Pass dbType
        );

        totalProcessed += batch.length;
        console.log(
          `Progress: ${totalProcessed}/${uniqueContacts.length} contacts processed`,
        );

        // Longer delay between batches for server recovery
        if (i < contactBatches.length - 1) {
          await delay(DELAY_BETWEEN_BATCHES);

          // Force garbage collection hint (if available)
          if (global.gc) {
            global.gc();
          }
        }
      }

      // Update campaign completion
      await CampaignModel.findOneAndUpdate(
        { CampainName: campaign.CampainName },
        { CampainCompleted: new Date() },
      );

      console.log(`Campaign ${campaign.CampainName} completed successfully`);
    }
  } catch (error) {
    console.error("Error checking campaigns:", error);
  }
}

// Process batch with controlled concurrency
async function processBatchSequentially(
  batch,
  campaign,
  templateDetails,
  languageCode,
  mediaInfo,
  io,
  dbType
) {
  for (const contact of batch) {
    try {
      await processSingleContactOptimized(
        contact,
        campaign,
        templateDetails,
        languageCode,
        mediaInfo,
        io,
        dbType
      );
      // Small delay between messages to prevent overwhelming
      await delay(200);
    } catch (error) {
      console.error(`Error processing contact ${contact}:`, error.message);
    }
  }
}

// Memory-optimized template caching with size limit
const templateCache = new Map();
const MAX_CACHE_SIZE = 20;

async function getTemplateDetailsOptimized(templateName) {
  if (templateCache.has(templateName)) {
    return templateCache.get(templateName);
  }

  try {
    const templateResponse = await axios.get(
      `https://graph.facebook.com/v22.0/${WABA_ID}/message_templates`,
      {
        headers: { Authorization: `Bearer ${systemToken}` },
        params: { name: templateName },
        timeout: 10000,
      },
    );

    const templateDetails = templateResponse.data.data.find(
      (t) => t.name === templateName,
    );

    if (templateDetails) {
      // Limit cache size to prevent memory issues
      if (templateCache.size >= MAX_CACHE_SIZE) {
        const firstKey = templateCache.keys().next().value;
        templateCache.delete(firstKey);
      }
      templateCache.set(templateName, templateDetails);
    }

    return templateDetails;
  } catch (error) {
    console.error(`Error fetching template ${templateName}:`, error.message);
    return null;
  }
}

// Optimized media preparation with memory management
async function prepareRetryMediaOptimized(campaign, templateDetails) {
  const templateComp = templateDetails?.components?.[0];
  let mediaId = null;
  let imgKey = null;
  let tempName = null;

  if (templateComp?.type === "HEADER" && templateComp?.format) {
    const format = templateComp.format;

    if (["IMAGE", "VIDEO", "DOCUMENT"].includes(format)) {
      try {
        const response = await TemplateModel.findOne({
          TemplateName: campaign.TemplateName,
        }).lean();

        if (response) {
          imgKey = response.MediaUrl;
          const localPath = path.join(__dirname, "../s3_uploads", imgKey);
          const mimeTypes = {
            IMAGE: "image/jpeg",
            VIDEO: "video/mp4",
            DOCUMENT: "application/pdf",
          };

          if (fs.existsSync(localPath)) {
            console.log(`Using existing file for retry: ${imgKey}`);
            mediaId = await uploadMediaWithVerification1(
              localPath,
              mimeTypes[format],
            );
          } else {
            console.log(`Downloading file for retry: ${imgKey}`);
            const mediaUrl = `${"https://febutazchampions.digilateral.com"}/s3_uploads/${imgKey}`;
            const downloadedPath = await downloadMediaToLocal1(
              mediaUrl,
              format.toLowerCase(),
              imgKey,
            );
            mediaId = await uploadMediaWithVerification1(
              downloadedPath,
              mimeTypes[format],
            );
          }
        }
      } catch (error) {
        console.error(`Error preparing retry media:`, error.message);
        tempName = `${campaign.TemplateName}_temp`;
      }
    } else {
      tempName = `${campaign.TemplateName}_temp`;
    }
  } else {
    tempName = `${campaign.TemplateName}_temp`;
  }

  return { mediaId, imgKey, tempName, format: templateComp?.format };
}

async function prepareMediaOptimized(campaign, templateDetails) {
  const templateComp = templateDetails?.components?.[0];
  let mediaId = null;
  let imgKey = null;
  let tempName = null;

  if (templateComp?.type === "HEADER" && templateComp?.format) {
    const format = templateComp.format;

    if (["IMAGE", "VIDEO", "DOCUMENT"].includes(format)) {
      try {
        const response = await TemplateModel.findOne({
          TemplateName: campaign.TemplateName,
        }).lean(); // Use lean() for memory efficiency

        if (response) {
          imgKey = response.MediaUrl;
          const localPath = path.join(__dirname, "../s3_uploads", imgKey);
          const mimeTypes = {
            IMAGE: "image/jpeg",
            VIDEO: "video/mp4",
            DOCUMENT: "application/pdf",
          };
          tempName = `${response.TemplateName}_temp`;
          if (fs.existsSync(localPath)) {
            console.log(`Using existing file: ${imgKey}`);
            mediaId = await uploadMediaWithVerification1(
              localPath,
              mimeTypes[format],
            );
          } else {
            console.log(`Downloading file: ${imgKey}`);
            const mediaUrl = `${"https://febutazchampions.digilateral.com"}/s3_uploads/${imgKey}`;
            const downloadedPath = await downloadMediaToLocal1(
              mediaUrl,
              format.toLowerCase(),
              imgKey,
            );
            mediaId = await uploadMediaWithVerification1(
              downloadedPath,
              mimeTypes[format],
            );
          }
        }
      } catch (error) {
        console.error(`Error preparing media:`, error.message);
        tempName = `${campaign.TemplateName}_temp`;
      }
    } else {
      tempName = `${campaign.TemplateName}_temp`;
    }
  } else {
    tempName = `${campaign.TemplateName}_temp`;
  }

  return { mediaId, imgKey, tempName, format: templateComp?.format };
}

// Memory-efficient single contact processing
async function processSingleContactOptimized(
  contact,
  campaign,
  templateDetails,
  languageCode,
  mediaInfo,
  io,
  dbType
) {
  const { mediaId, imgKey, tempName, format } = mediaInfo;

  // Build minimal payload
  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: contact,
    type: "template",
    template: {
      name: campaign.TemplateName,
      language: { code: languageCode },
      components: [],
    },
  };

  // Add header component if media exists
  if (mediaId && format) {
    const headerComponent = { type: "header", parameters: [] };

    switch (format) {
      case "IMAGE":
        headerComponent.parameters.push({
          type: "image",
          image: { id: mediaId },
        });
        break;
      case "VIDEO":
        headerComponent.parameters.push({
          type: "video",
          video: { id: mediaId },
        });
        break;
      case "DOCUMENT":
        headerComponent.parameters.push({
          type: "document",
          document: { id: mediaId, filename: "document.pdf" },
        });
        break;
    }
    payload.template.components.push(headerComponent);
  }

  let statusId = null;
  let messageStatus = "sent";
  let failureReason = null;

  try {
    // Send WhatsApp message with conservative timeout
    const response = await axios.post(
      `https://graph.facebook.com/v22.0/${PHONE_ID}/messages`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
        timeout: 15000,
      },
    );

    statusId = response?.data?.messages[0]?.id;
    console.log(`✓ Message sent to ${contact}`);
  } catch (error) {
    console.log(`✗ Failed to send message to ${contact}: ${error.message}`);
    messageStatus = "failed";
    failureReason = "API Error";
  }

  // Update records sequentially to avoid DB overload
  try {
    await updateWhatsappRecordOptimized(
      contact,
      campaign,
      statusId,
      messageStatus,
      failureReason,
      io,
      dbType 
    );
    await updateCampaignRecordOptimized(
      campaign,
      contact,
      statusId,
      messageStatus,
      failureReason,
    );

    if (messageStatus === "sent") {
      await createMessageRecordOptimized(
        contact,
        campaign,
        imgKey,
        tempName,
        templateDetails,
        statusId,
        io,
        dbType 
      );
    }
  } catch (dbError) {
    console.error(`Database error for ${contact}:`, dbError.message);
  }
}

// Optimized database operations
async function updateWhatsappRecordOptimized(
  contact,
  campaign,
  statusId,
  messageStatus,
  failureReason,
  io,
  dbType
) {
  const normalizedContact = String(contact).startsWith("91")
    ? contact
    : `91${contact}`;

const now = new Date();

const campaignDetail = {
  campaignName: campaign.CampainName,
  Templatename: campaign.TemplateName,
  timestamp: Math.floor(Date.now() / 1000).toString(),
  statusId,
  status: "sent",
  createdAt: now,
  updatedAt: now,
};

  if (messageStatus === "failed") {
    campaignDetail.status = "failed";
    campaignDetail.FailureReason = failureReason;
    campaignDetail.FailureCount = 1;
  }

  // Use findOneAndUpdate for atomic operation
  const updatedDoc = await Whatsapp.findOneAndUpdate(
    { From: normalizedContact },
    {
      $push: { CampaignDetails: campaignDetail },
      $set: { lastTimeStamp: Math.floor(Date.now() / 1000).toString() },
    },
    { new: true, upsert: false },
  );

  if (updatedDoc) {
    io.to(dbType).emit("UpdateMsg", { dbType, data: updatedDoc });   // 👈 was io.emit("UpdateMsg", updatedDoc)
    io.to(dbType).emit("StatusChange", { dbType, data: updatedDoc });
  }
}

async function updateCampaignRecordOptimized(
  campaign,
  contact,
  statusId,
  messageStatus,
  failureReason,
) {
  const campaignDetail = {
    ContactNo: contact,
    timestamp: Math.floor(Date.now() / 1000).toString(),
    statusId: statusId,
  };

  if (messageStatus === "failed") {
    campaignDetail.status = "failed";
    campaignDetail.FailureReason = failureReason;
    campaignDetail.FailureCount = 1;
  }

  await CampaignModel.findOneAndUpdate(
    { CampainName: campaign.CampainName },
    { $push: { CampaignDetails: campaignDetail } },
  );
}

async function createMessageRecordOptimized(
  contact,
  campaign,
  imgKey,
  tempName,
  templateDetails,
  statusId,
  io,
  dbType
) {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const messageId = `local_${Date.now()}_${Math.random()
    .toString(36)
    .substr(2, 9)}`;
  console.log("tempName", tempName);
  console.log("imgKey", imgKey);
  let messageBody = tempName || imgKey || "";

  // Optimize message body creation
  if (!messageBody) {
    const bodyComponent = templateDetails.components.find(
      (comp) => comp.type === "BODY",
    );
    if (bodyComponent?.text) {
      messageBody = bodyComponent.text.replace(/\{\{\d+\}\}/g, ""); // Simple placeholder removal
    }
  }

  const newMessage = {
    timestamp: timestamp,
    body: messageBody,
    id: messageId,
    userType: "Admin",
    statusId: statusId,
    status: "sent", 
  };

  const normalizedContact = String(contact).startsWith("91")
    ? contact
    : `91${contact}`;

  const updatedDoc = await Whatsapp.findOneAndUpdate(
    { From: normalizedContact },
    {
      $push: {
        Messages: newMessage,
        msgCount: newMessage,
      },
      $set: { lastTimeStamp: timestamp },
    },
    { new: true },
  );
  
  console.log("Emitting CampaignUpdated");
  console.log("dbType:", dbType);
  console.log("Clients:", io.sockets.adapter.rooms.get(dbType));
  
  if (updatedDoc) {
    // 👇 ADD THIS EMIT for NewMessage
    io.to(dbType).emit("NewMessage", {
      dbType,
      data: updatedDoc,
    });
    
    io.to(dbType).emit("UpdateMsg", {
      dbType,
      data: updatedDoc,
    });

    io.to(dbType).emit("StatusChange", {
      dbType,
      data: updatedDoc,
    });

    io.to(dbType).emit("CampaignUpdated", {
      dbType,
      data: updatedDoc,
    });
  }
}

// Utility functions
function chunkArray(array, size) {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Memory monitoring helper (optional)
function logMemoryUsage() {
  const used = process.memoryUsage();
  console.log(
    `Memory Usage: RSS: ${Math.round(
      used.rss / 1024 / 1024,
    )}MB, Heap: ${Math.round(used.heapUsed / 1024 / 1024)}MB`,
  );
}

async function retrySendingCampaigns(
    campaign,
    FailedContactNo,
    TemplateName
) {
  try {
    const io = socket.getIo();
    const processedContacts = new Set();
    let totalProcessed = 0;
    let totalSuccessful = 0;
    let totalFailed = 0;

    const dbType = campaign.dbType || "demo";
    
    // 👇 Get the correct models for this dbType
    const models = getModels(dbType);
    const CampaignModel = models.CampaignModel;
    const WhatsappModel = models.WhatsappModel;

    // Conservative settings for AWS 1 CPU, 2GB RAM
    const BATCH_SIZE = 50; // Small batches for retry
    const DELAY_BETWEEN_BATCHES = 2000; // 2 seconds between batches (was 20ms - too fast!)

    const campaigns = [campaign];

    for (const campaign of campaigns) {
      console.log(
        `Retrying failed messages for campaign: ${campaign.CampainName}`,
      );
      const currentTemplate =
    TemplateName || campaign.TemplateName;

console.log(
    "Selected Template:",
    currentTemplate
);

const templateDetails =
    await getTemplateDetailsWithCache(
        currentTemplate
    );
      if (!templateDetails) {
        console.error(`Template not found: ${campaign.TemplateName}`);
        continue;
      }

      const languageCode = templateDetails?.language?.code || "en_US";
      const uniqueContacts = [...new Set(FailedContactNo)];

      console.log(`Retrying ${uniqueContacts.length} failed contacts`);

      // Pre-process media once per campaign
      const mediaInfo = await prepareRetryMediaOptimized(
        campaign,
        templateDetails,
      );

      // Process failed contacts in small batches
      const contactBatches = chunkArray(uniqueContacts, BATCH_SIZE);
      
      // ❌ REMOVED the duplicate declaration
      // let totalProcessed = 0;  // ← DELETE THIS LINE

      for (let i = 0; i < contactBatches.length; i++) {
        const batch = contactBatches[i];
        console.log(
          `Processing retry batch ${i + 1}/${contactBatches.length} (${
            batch.length
          } contacts)`,
        );

        // Process batch sequentially for better resource management
        const batchResults = await processRetryBatchSequentially(
          batch,
          campaign,
          templateDetails,
          languageCode,
          mediaInfo,
          processedContacts,
          io,
          dbType, // 👈 ADD dbType parameter
        );

        totalProcessed += batch.length;
        totalSuccessful += batchResults.successful;
        totalFailed += batchResults.failed;

        console.log(
          `Retry batch ${i + 1} completed: ${
            batchResults.successful
          } successful, ${batchResults.failed} failed`,
        );
        console.log(
          `Overall progress: ${totalProcessed}/${uniqueContacts.length} contacts processed`,
        );

        // Delay between batches
        if (i < contactBatches.length - 1) {
          await delay(DELAY_BETWEEN_BATCHES);

          // Optional memory cleanup
          if (global.gc) {
            global.gc();
          }
        }
      }

      // 👇 Update using the correct CampaignModel for this dbType
      await CampaignModel.findOneAndUpdate(
        { CampainName: campaign.CampainName },
        {
          CampainCompleted: new Date(),
          RetryCompleted: new Date(),
          RetryStats: {
            totalRetried: totalProcessed,
            successful: totalSuccessful,
            failed: totalFailed,
          },
        },
      );

      console.log(
        `Retry campaign ${campaign.CampainName} completed: ${totalSuccessful}/${totalProcessed} successful`,
      );
      
      await CampaignModel.findOneAndUpdate(
        { CampainName: campaign.CampainName },
        { $set: { RetryContacts: [] } },
      );
    }

    return {
      success: true,
      message: "Retry campaign completed",
      stats: { totalProcessed, totalSuccessful, totalFailed },
    };
  } catch (error) {
    console.error("Error in retry campaigns:", error);
    return { success: false, message: "Error processing retry campaign" };
  }
}

async function processRetryContact(
  contact,
  campaign,
  templateDetails,
  languageCode,
  mediaInfo,
  io,
) {
  let statusId = null;
  let messageStatus = "sent";
  let failureReason = null;

  // Build payload (same as processSingleContactOptimized)
  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: contact,
    type: "template",
    template: {
      name: campaign.TemplateName,
      language: { code: languageCode },
      components: [],
    },
  };

  // Add header media if exists
  if (mediaInfo.mediaId && mediaInfo.format) {
    const headerComponent = { type: "header", parameters: [] };
    switch (mediaInfo.format) {
      case "IMAGE":
        headerComponent.parameters.push({
          type: "image",
          image: { id: mediaInfo.mediaId },
        });
        break;
      case "VIDEO":
        headerComponent.parameters.push({
          type: "video",
          video: { id: mediaInfo.mediaId },
        });
        break;
      case "DOCUMENT":
        headerComponent.parameters.push({
          type: "document",
          document: { id: mediaInfo.mediaId, filename: "document.pdf" },
        });
        break;
    }
    payload.template.components.push(headerComponent);
  }

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v22.0/${PHONE_ID}/messages`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
        timeout: 15000,
      },
    );
    statusId = response?.data?.messages[0]?.id;
    console.log(`✓ Retry sent to ${contact}`);
  } catch (err) {
    console.log(`✗ Retry failed for ${contact}:`, err.message);
    messageStatus = "failed";
    failureReason = "API Error";
  }

  // ✅ Update existing campaign record instead of pushing duplicate
  await CampaignModel.updateOne(
    { CampainName: campaign.CampainName, "CampaignDetails.ContactNo": contact },
    {
      $set: {
        "CampaignDetails.$.status": messageStatus,
        "CampaignDetails.$.FailureReason": failureReason,
        "CampaignDetails.$.statusId": statusId,
        "CampaignDetails.$.timestamp": Math.floor(Date.now() / 1000).toString(),
      },
    },
  );

  // Also update Whatsapp & Messages collections
  await updateWhatsappRecordOptimized(
    contact,
    campaign,
    statusId,
    messageStatus,
    failureReason,
    io,
  );

  if (messageStatus === "sent") {
    await createMessageRecordOptimized(
      contact,
      campaign,
      mediaInfo.imgKey,
      mediaInfo.tempName,
      templateDetails,
      statusId,
      io,
    );
  }
}

// Process retry batch sequentially (safer for limited resources)
async function processRetryBatchSequentially(
  batch,
  campaign,
  templateDetails,
  languageCode,
  mediaInfo,
  processedContacts,
  io,
  dbType 
) {
  let successful = 0;
  let failed = 0;

  for (const contact of batch) {
    if (processedContacts.has(contact)) {
      continue;
    }
    processedContacts.add(contact);

    try {
      const result = await processRetryContactOptimized(
        contact,
        campaign,
        templateDetails,
        languageCode,
        mediaInfo,
        io,
        dbType
      );

      if (result.success) {
        successful++;
        console.log(`✓ Retry successful for ${contact}`);
      } else {
        failed++;
        console.log(`✗ Retry failed for ${contact}`);
      }

      // Small delay between individual messages
      await delay(300);
    } catch (error) {
      failed++;
      console.error(`Error processing retry for ${contact}:`, error.message);
    }
  }

  return { successful, failed };
}

// Optimized retry processing for single contact
async function processRetryContactOptimized(
  contact,
  campaign,
  templateDetails,
  languageCode,
  mediaInfo,
  io,
  dbType
) {
  const { mediaId, imgKey, tempName, format } = mediaInfo;

  // Build payload
  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: contact,
    type: "template",
    template: {
      name: campaign.TemplateName,
      language: { code: languageCode },
      components: [],
    },
  };

  // Add header component if media exists
  if (mediaId && format) {
    const headerComponent = { type: "header", parameters: [] };

    switch (format) {
      case "IMAGE":
        headerComponent.parameters.push({
          type: "image",
          image: { id: mediaId },
        });
        break;
      case "VIDEO":
        headerComponent.parameters.push({
          type: "video",
          video: { id: mediaId },
        });
        break;
      case "DOCUMENT":
        headerComponent.parameters.push({
          type: "document",
          document: {
            id: mediaId,
            filename: "document.pdf",
          },
        });
        break;
    }
    payload.template.components.push(headerComponent);
  }

  // Add body components with variables
  const bodyComponent = templateDetails.components.find(
    (comp) => comp.type === "BODY",
  );
  if (bodyComponent) {
    const variableMatches = bodyComponent.text.match(/\{\{\d+\}\}/g) || [];
    const paramCount = variableMatches.length;
    const variableValues = bodyComponent.example?.body_text?.[0] || [];

    if (paramCount > 0 && variableValues.length >= paramCount) {
      const bodyParams = {
        type: "body",
        parameters: [],
      };

      for (let i = 0; i < paramCount; i++) {
        bodyParams.parameters.push({
          type: "text",
          text: variableValues[i],
        });
      }

      payload.template.components.push(bodyParams);
    }
  }

  // Add button components
  const buttonComponents = templateDetails.components.filter(
    (comp) => comp.type === "BUTTONS",
  );
  if (buttonComponents.length > 0) {
    let currentIndex = 0;
    for (const buttonComp of buttonComponents) {
      for (const button of buttonComp.buttons) {
        const subType = button.type.toLowerCase();
        let parameter = null;

        if (subType === "url") {
          if (button.url && button.url.includes("{{")) {
            const urlExample = button.example?.[0] || "";
            parameter = { type: "text", text: urlExample };
          } else {
            // 🚫 static URL button → don't push at all
            continue;
          }
        } else if (subType === "copy_code") {
          if (button.example?.[0]) {
            parameter = { type: "text", text: button.example[0] };
          } else {
            continue;
          }
        } else {
          // 🚫 skip quick_reply & phone_number → no parameters allowed
          continue;
        }

        // ✅ Only push if parameter is set
        if (parameter) {
          payload.template.components.push({
            type: "button",
            sub_type: subType,
            index: currentIndex.toString(),
            parameters: [parameter],
          });
          currentIndex += 1;
        }
      }
    }
  }

  let statusId = null;
  let messageStatus = "sent";
  let failureReason = null;

  try {
    // Send WhatsApp message with retry logic
    const response = await sendMessageWithRetry(payload, contact, 2);
    statusId = response?.data?.messages[0]?.id;
  } catch (error) {
    console.log("Error Which", error);
    console.log(`Failed to retry message for ${contact}: ${error.message}`);
    messageStatus = "failed";
    failureReason = "Retry failed - API Error";
  }

  // Update database records for retry
  try {
    await updateRetryRecordsOptimized(
      contact,
      campaign,
      statusId,
      messageStatus,
      failureReason,
      io,
      dbType
    );
    await createRetryMessageRecord(
      contact,
      campaign,
      imgKey,
      tempName,
      templateDetails,
      statusId,
      io,
      dbType
    );

    return { success: messageStatus === "sent" };
  } catch (dbError) {
    console.error(`Database error for retry ${contact}:`, dbError.message);
    return { success: false };
  }
}

// Send message with retry logic
async function sendMessageWithRetry(payload, contact, maxRetries = 2) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await axios.post(
        `https://graph.facebook.com/v22.0/${PHONE_ID}/messages`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${systemToken}`,
            "Content-Type": "application/json",
          },
          timeout: 15000,
        },
      );
      return response;
    } catch (error) {
      console.log(
        `Retry attempt ${attempt}/${maxRetries} failed for ${contact}`,
      );
      console.log(
        "META ERROR:",
        JSON.stringify(
            error.response?.data,
            null,
            2
        )
    );
      if (attempt === maxRetries) {
        throw error;
      }

      // Exponential backoff: 1s, 2s, 4s
      await delay(1000 * Math.pow(2, attempt - 1));
    }
  }
}

// Optimized database updates for retry
async function updateRetryRecordsOptimized(
  contact,
  campaign,
  statusId,
  messageStatus,
  failureReason,
  io,
  dbType 
) {
  const contactNumber = String(contact).startsWith("91")
    ? contact
    : `91${contact}`;
  const timestamp = Math.floor(Date.now() / 1000).toString();

  // Update WhatsApp record
  const updateFields = {
    "CampaignDetails.$.statusId": statusId,
    lastTimeStamp: timestamp,
  };

  if (messageStatus === "failed") {
    updateFields["CampaignDetails.$.status"] = "failed";
    updateFields["CampaignDetails.$.FailureReason"] = failureReason;
    updateFields["$inc"] = { "CampaignDetails.$.FailureCount": 1 };
  } else {
    // Reset failure status on successful retry
    updateFields["CampaignDetails.$.status"] = "sent";
    updateFields["$unset"] = { "CampaignDetails.$.FailureReason": "" };
  }

  const updatedWhatsappDoc = await Whatsapp.findOneAndUpdate(
    {
      From: contactNumber,
      "CampaignDetails.campaignName": campaign.CampainName,
    },
    messageStatus === "failed"
      ? {
          $set: {
            "CampaignDetails.$.statusId": statusId,
            "CampaignDetails.$.status": "failed",
            "CampaignDetails.$.FailureReason": failureReason,
            lastTimeStamp: timestamp,
          },
          $inc: { "CampaignDetails.$.FailureCount": 1 },
        }
      : {
          $set: {
            "CampaignDetails.$.statusId": statusId,
            "CampaignDetails.$.status": "sent",
            lastTimeStamp: timestamp,
          },
          $unset: { "CampaignDetails.$.FailureReason": "" },
        },
    { new: true },
  );

  if (updatedWhatsappDoc) {
    io.to(dbType).emit("UpdateMsg", { dbType, data: updatedWhatsappDoc });
    io.to(dbType).emit("StatusChange", {dbType,data:updatedWhatsappDoc});
  }

  // Update Campaign record
  const campaignUpdate = {
    timestamp: timestamp,
    statusId: statusId,
  };

  if (messageStatus === "failed") {
    campaignUpdate.status = "failed";
    campaignUpdate.FailureReason = failureReason;
  } else {
    campaignUpdate.status = "sent";
  }

  await CampaignModel.findOneAndUpdate(
    {
      CampainName: campaign.CampainName,
      "CampaignDetails.ContactNo": contact,
    },
    {
      $set: {
        "CampaignDetails.$.timestamp": timestamp,
        "CampaignDetails.$.statusId": statusId,
        "CampaignDetails.$.status": messageStatus,
        ...(messageStatus === "failed"
          ? {
              "CampaignDetails.$.FailureReason": failureReason,
            }
          : {}),
      },
      ...(messageStatus === "failed"
        ? {
            $inc: { "CampaignDetails.$.FailureCount": 1 },
          }
        : {
            $unset: { "CampaignDetails.$.FailureReason": "" },
          }),
    },
  );
}

// Optimized media preparation for retry (reuse from main function)

// Create message record for successful retry
async function createRetryMessageRecord(
  contact,
  campaign,
  imgKey,
  tempName,
  templateDetails,
  statusId,
  io,
  dbType  
) {
  if (!statusId) return; // Only create record for successful sends

  try {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const messageId = `retry_${Date.now()}_${Math.random()
      .toString(36)
      .substr(2, 9)}`;

    let messageBody = tempName || "";

    // Optimize message body creation
    if (!messageBody) {
      const bodyComponent = templateDetails.components.find(
        (comp) => comp.type === "BODY",
      );
      if (bodyComponent?.text) {
        const rawTemplateText = bodyComponent.text;
        const variableMatches = rawTemplateText.match(/\{\{\d+\}\}/g) || [];
        const variableValues = bodyComponent.example?.body_text?.[0] || [];

        let filledText = rawTemplateText;
        variableMatches.forEach((placeholder, index) => {
          filledText = filledText.replace(
            placeholder,
            variableValues[index] || "",
          );
        });

        messageBody = filledText;
      }
    }

    const newMessage = {
      timestamp: timestamp,
      body: messageBody,
      id: messageId,
      userType: "Admin",
      statusId: statusId,
      isRetry: true,
      status: "sent", // Mark as retry message
    };

    const normalizedContact = String(contact).startsWith("91")
      ? contact
      : `91${contact}`;

    const updatedDoc = await Whatsapp.findOneAndUpdate(
      { From: normalizedContact },
      {
        $push: {
          Messages: newMessage,
          msgCount: newMessage,
        },
        $set: { lastTimeStamp: timestamp },
      },
      { new: true },
    );

    if (updatedDoc) {
     io.to(dbType).emit("UpdateMsg", { dbType, data: updatedDoc });
      io.to(dbType).emit("StatusChange", { dbType, data: updatedDoc });
      io.to(dbType).emit("CampaignUpdated", { dbType, data: updatedDoc });
    }
  } catch (error) {
    console.error(
      `Error creating retry message record for ${contact}:`,
      error.message,
    );
  }
}

// Template cache with retry-specific optimization
const retryTemplateCache = new Map();
const MAX_RETRY_CACHE_SIZE = 5; // Smaller cache for retries

async function getTemplateDetailsWithCache(templateName) {
  if (retryTemplateCache.has(templateName)) {
    return retryTemplateCache.get(templateName);
  }

  try {
    const templateResponse = await axios.get(
      `https://graph.facebook.com/v22.0/${WABA_ID}/message_templates`,
      {
        headers: { Authorization: `Bearer ${systemToken}` },
        params: { name: templateName },
        timeout: 10000,
      },
    );

    const templateDetails = templateResponse.data.data.find(
      (t) => t.name === templateName,
    );

    if (templateDetails) {
      // Manage cache size for memory efficiency
      if (retryTemplateCache.size >= MAX_RETRY_CACHE_SIZE) {
        const firstKey = retryTemplateCache.keys().next().value;
        retryTemplateCache.delete(firstKey);
      }
      retryTemplateCache.set(templateName, templateDetails);
    }

    return templateDetails;
  } catch (error) {
    console.error(
      `Error fetching template for retry ${templateName}:`,
      error.message,
    );
    return null;
  }
}

// Memory monitoring for retry operations
function logRetryMemoryUsage(operation = "") {
  const used = process.memoryUsage();
  console.log(
    `${operation} Memory Usage: RSS: ${Math.round(
      used.rss / 1024 / 1024,
    )}MB, Heap: ${Math.round(used.heapUsed / 1024 / 1024)}MB`,
  );
}



async function sendBulkWhatsAppMessages() {
  try {
    const io = socket.getIo();
    // 1. Load Excel file
    const workbook = XLSX.readFile("Test1.xlsx");
    const contacts = XLSX.utils.sheet_to_json(
      workbook.Sheets[workbook.SheetNames[0]],
    );

    // 2. Process each contact
    for (const [index, contact] of contacts.entries()) {
      try {
        const payload = {
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: `91${contact.Phone}`, // Assuming 'Phone' column exists
          type: "template",
          template: {
            name: "translate11_languages",
            language: { code: "en_US" },
            components: [
              {
                type: "header",
                parameters: [
                  {
                    type: "image",
                    image: {
                      link: "https://digilateral.com/images/translate_on_us.jpg", // default image URL here
                    },
                  },
                ],
              },
            ],
          },
        };

        // 3. Send message
        const response = await axios.post(
          `https://graph.facebook.com/v22.0/${PHONE_ID}/messages`,
          payload,
          {
            headers: {
              Authorization: `Bearer ${systemToken}`,
              "Content-Type": "application/json",
            },
          },
        );

        console.log("Response", response?.data?.messages[0]);

        const timestamp = Math.floor(Date.now() / 1000).toString();
        const messageId = `local_${Date.now()}`;

        const newMessage = {
          timestamp: timestamp,
          body: "translate11_languages Template",
          msgType:"template",
          id: messageId,
          userType: "Admin",
          statusId: response?.data?.messages[0]?.id,
        };

        console.log("Replay", newMessage);

        // Check if a record already exists for this recipient
        let existingDoc = await Whatsapp.findOne({
          From: `${contact.Phone}`,
        });

        if (existingDoc) {
          existingDoc.lastTimeStamp = timestamp;
          existingDoc.Messages.push(newMessage);
          existingDoc.adminReadLast = true;
          //  existingDoc.msgCount.push(newMessage);
          const data = await existingDoc.save();
          io.emit("UpdateMsg", data);
          io.emit("StatusChange", data);
        } else {
          const data = await Whatsapp.create({
            From: `${contact.Phone}`,
            To: "919820770814",
            Messages: [newMessage],
            lastTimeStamp: timestamp,
            // msgCount: [newMessage]
          });
          io.emit("UpdateMsg", data);
          io.emit("StatusChange", data);
        }

        console.log(
          `Sent to ${contact.Phone} (${index + 1}/${contacts.length})`,
        );

        // 4. Respect rate limits (~50 messages/second)
        if ((index + 1) % 50 === 0) {
          await new Promise((resolve) => setTimeout(resolve, 3000));
        }
      } catch (error) {
        console.error(
          `Failed to send to ${contact.Phone}:`,
          error.response?.data || error.message,
        );
      }
    }
  } catch (error) {
    console.error("Error processing Excel file:", error);
  }
}
const SCREEN_RESPONSES = {
  SIGN_IN: {
    screen: "SIGN_IN",
    data: {
      is_location_enabled: false,
      fields: [
        { name: "mrid", label: "MR ID", required: true, type: "text" },
        {
          name: "password",
          label: "Password",
          required: true,
          type: "password",
        },
      ],
    },
  },
  USER_FORM: {
    screen: "USER_FORM",
    data: {
      is_location_enabled: false,
      fields: [
        { name: "doctorName", label: "Doctor Name", required: true },
        { name: "phone", label: "Phone Number", required: true },
      ],
    },
  },
  DOCTOR_DETAILS: {
    screen: "DOCTOR_DETAILS",
    data: {
      fields: [
        { name: "docName", label: "Doctor Name", required: true },
        { name: "docCode", label: "MCL Code", required: true },
        { name: "docPhone", label: "Phone Number", required: true },
        { name: "docSpec", label: "Speciality", required: true },
        { name: "docCity", label: "City", required: true },
      ],
    },
  },
  HB_VALIDATION_ERROR: {
    screen: "ERROR_SCREEN",
    data: {
      message: "Validation Error",
    },
  },
  COMPLETE: {
    screen: "COMPLETE",
    data: {},
  },
};

// Add scheduled cleanup
setInterval(() => {
  if (global.processedMessages && global.processedMessages.size > 1000) {
    const entries = Array.from(global.processedMessages);
    const toDelete = entries.slice(0, entries.length - 500);
    toDelete.forEach((id) => global.processedMessages.delete(id));
  }

  // Clean temp stores
  const stores = [
    "tempSignInStore",
    "tempDoctorStore",
    "tempAscvdStore",
    "tempCopdStore",
    "tempGerdStore",
    "tempOsdiStore",
    "tempBfiStore",
    "tempIronDefStore",
    "tempLesioStore",
  ];

  stores.forEach((store) => {
    if (global[store] && global[store].length > 50) {
      global[store] = global[store].slice(-30);
    }
  });
}, 3600000); // Every hour

const createiCreateImageCard = async (req, res) => {
  try {
    const mode = req.query.mode === "company" ? "company" : "demo";
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(
      req.body,
      getPrivateKey(mode),
    );
    const { version, action, flow_token } = decryptedBody;

    // Handle ping request
    if (action === "ping") {
      const response = encryptResponse(
        { version, data: { status: "active" } },
        aesKeyBuffer,
        initialVectorBuffer,
      );
      return res.send(response);
    }

    if (flow_token === "iCreateImage") {
      if (action === "INIT") {
        const response = encryptResponse(
          {
            ...SCREEN_RESPONSES.USER_FORM,
            data: {
              ...SCREEN_RESPONSES.USER_FORM.data,
              is_location_enabled: false,
            },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.send(response);
      }

      if (action === "data_exchange") {
        const formData = decryptedBody.data;

        if (!formData?.doctorName || !formData?.phone) {
          const errorResponse = encryptResponse(
            {
              screen: "ERROR_SCREEN",
              data: { message: "All fields are required" },
            },
            aesKeyBuffer,
            initialVectorBuffer,
          );
          return res.status(400).send(errorResponse);
        }

        const newCardEntry = {
          doctorName: formData?.doctorName,
          dateOfCreation: Date.now(),
        };

        const existingEntry = await IcreateModel.findOne({
          phoneNumber: formData?.phone,
        });

        console.log("edi", existingEntry);
        if (existingEntry) {
          existingEntry.data.push(newCardEntry);
          existingEntry.errorIndex = 0;
          existingEntry.isComplete = false;
          existingEntry.Timer = 2000;
          await existingEntry.save();
        } else {
          await IcreateModel.create({
            phoneNumber: formData?.phone,
            data: [newCardEntry],
            Timer: 2000,
          });
        }

        const successResponse = encryptResponse(
          {
            screen: "COMPLETE",
            data: { message: "Image Created Success" },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.send(successResponse);
      }
    }

    // fallback invalid request
    const errorResponse = encryptResponse(
      {
        screen: "ERROR_SCREEN",
        data: { message: "Invalid request" },
      },
      aesKeyBuffer,
      initialVectorBuffer,
    );
    return res.status(400).send(errorResponse);
  } catch (error) {
    console.error("Error in CreateImage:", error);

    let response;
    try {
      response = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: { message: "Internal Server Error" },
        },
        aesKeyBuffer,
        initialVectorBuffer,
      );
    } catch (encryptionError) {
      // fallback if encryption itself fails
      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
        error: encryptionError.message,
      });
    }

    return res.status(500).send(response);
  }
};

const handleCreateFraminghamRiskScore = async (req, res) => {
  try {
    const mode = req.query.mode === "company" ? "company" : "demo";
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(
      req.body,
      getPrivateKey(mode),
    );
    const { version, action, flow_token } = decryptedBody;

    // Handle ping request
    if (action === "ping") {
      const response = encryptResponse(
        { version, data: { status: "active" } },
        aesKeyBuffer,
        initialVectorBuffer,
      );
      return res.send(response);
    }

    // fallback invalid request
    const errorResponse = encryptResponse(
      {
        screen: "ERROR_SCREEN",
        data: { message: "Invalid request" },
      },
      aesKeyBuffer,
      initialVectorBuffer,
    );
    return res.status(400).send(errorResponse);
  } catch (error) {
    console.error("Error in CreateImage:", error);

    let response;
    try {
      response = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: { message: "Internal Server Error" },
        },
        aesKeyBuffer,
        initialVectorBuffer,
      );
    } catch (encryptionError) {
      // fallback if encryption itself fails
      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
        error: encryptionError.message,
      });
    }

    return res.status(500).send(response);
  }
};

const decryptRequest = (body, privatePem) => {
  const { encrypted_aes_key, encrypted_flow_data, initial_vector } = body;

  //console.log("Received encrypted data:", {
  //encrypted_aes_key_length: encrypted_aes_key.length,
  //encrypted_flow_data_length: encrypted_flow_data.length,
  //initial_vector_length: initial_vector.length,
  //});

  const privateKeyObject = crypto.createPrivateKey({
    key: privatePem,
    format: "pem",
    ...(privatePem.includes("ENCRYPTED") ? { passphrase: "digi@100" } : {}),
  });

  const decryptedAesKey = crypto.privateDecrypt(
    {
      key: privateKeyObject,
      padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      oaepHash: "sha256",
    },
    Buffer.from(encrypted_aes_key, "base64"),
  );

  const flowDataBuffer = Buffer.from(encrypted_flow_data, "base64");
  const initialVectorBuffer = Buffer.from(initial_vector, "base64");

  const TAG_LENGTH = 16;
  const encrypted_flow_data_body = flowDataBuffer.subarray(0, -TAG_LENGTH);
  const encrypted_flow_data_tag = flowDataBuffer.subarray(-TAG_LENGTH);

  // console.log("Decryption components:", {
  // iv: initialVectorBuffer.toString("hex"),
  //tag: encrypted_flow_data_tag.toString("hex"),
  //body_length: encrypted_flow_data_body.length,
  //});

  const decipher = crypto.createDecipheriv(
    "aes-128-gcm",
    decryptedAesKey,
    initialVectorBuffer,
  );
  decipher.setAuthTag(encrypted_flow_data_tag);

  const decryptedJSONString = Buffer.concat([
    decipher.update(encrypted_flow_data_body),
    decipher.final(),
  ]).toString("utf-8");

  //console.log("Complete decrypted string:", decryptedJSONString);

  try {
    const decryptedBody = JSON.parse(decryptedJSONString);
    //console.log("Parsed decrypted body:", decryptedBody);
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
    Buffer.from(flipped_iv),
  );
  return Buffer.concat([
    cipher.update(JSON.stringify(response), "utf-8"),
    cipher.final(),
    cipher.getAuthTag(),
  ]).toString("base64");
};

const handleGetIcreateReports = async (req, res) => {
  try {
    const reports = await IcreateModel.find().lean();

    // Flatten according to `data` length
    const expandedReports = reports.flatMap((report) =>
      (report.data || []).map((item) => ({
        phoneNumber: report.phoneNumber,
        ...item,
      })),
    );

    return res.status(200).json({
      success: true,
      message: "Reports Fetch",
      data: expandedReports,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

const getDistinctGroups = async (req, res) => {
  try {
    const dbType = req.query.dbType === "company" ? "company" : "demo";
    const { Whatsapp } = getModels(dbType);
    // const { userId } = req.params;
    const { search } = req.query;

    let matchStage = {};

    // Only filter by userId if your schema actually has it
    // if (userId) {
    //   matchStage.userId = new mongoose.Types.ObjectId(userId);
    // }

    // Add search filter if provided
    if (search) {
      const searchRegex = new RegExp(search, "i");
      matchStage.$or = [
        { profile: searchRegex },
        { From: searchRegex },
        { Name: searchRegex },
        { CompanyName: searchRegex },
        { Designation: searchRegex },
        { PersonalEmail: searchRegex },
        { CompanyEmail: searchRegex },
        { tags: { $elemMatch: { $regex: searchRegex } } },
        { GroupName: { $elemMatch: { $regex: searchRegex } } },
      ];
    }

    const distinctGroups = await Whatsapp.aggregate([
      { $match: matchStage },
      { $unwind: "$GroupName" },
      { $match: { GroupName: { $exists: true, $ne: "" } } },
      { $group: { _id: "$GroupName" } },
      { $sort: { _id: 1 } },
    ]);

    const groups = distinctGroups.map((item) => item._id).filter(Boolean);

    return res.status(200).json({ success: true, data: groups });
  } catch (error) {
    console.error(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error" });
  }
};

const getAllUniqueCompanyNames = async (req, res) => {
  try {
    const dbType = req.query.dbType === "company" ? "company" : "demo";
    const { Whatsapp } = getModels(dbType);
    const { id: userId } = req.params;

    const companies = await Whatsapp.distinct("CompanyName", {
      CompanyName: { $exists: true, $ne: null, $ne: "" },
    });

    return res.status(200).json({
      success: true,
      data: companies.sort(),
      message: "Unique company names fetched successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};
const handleGetAllUniqueTags = async (req, res) => {
  try {
    const dbType = req.query.dbType === "company" ? "company" : "demo";

    const { Whatsapp } = getModels(dbType);

    const tags = await Whatsapp.distinct("tags");

    return res.status(200).json({
      success: true,
      data: tags.filter(Boolean).sort(),
    });
  } catch (error) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

// Get all unique designations
const getAllUniqueDesignations = async (req, res) => {
  try {
    const dbType = req.query.dbType === "company" ? "company" : "demo";
    const { Whatsapp } = getModels(dbType);
    const { id: userId } = req.params;

    const designations = await Whatsapp.distinct("Designation", {
      Designation: { $exists: true, $ne: null, $ne: "" },
    });

    return res.status(200).json({
      success: true,
      data: designations.sort(),
      message: "Unique designations fetched successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const getAllUniqueCampaigns = async (req, res) => {
  try {
    const dbType = req.query.dbType === "company" ? "company" : "demo";
    const { Whatsapp } = getModels(dbType);
    const result = await Whatsapp.aggregate([
      // Only check that CampaignDetails exists & not empty
      {
        $match: {
          CampaignDetails: { $exists: true, $ne: [] },
        },
      },
      // Unwind array
      { $unwind: "$CampaignDetails" },
      // Group to get distinct campaign names
      { $group: { _id: "$CampaignDetails.campaignName" } },
      // Filter out null/empty names
      { $match: { _id: { $nin: [null, ""] } } },
      // Sort alphabetically
      { $sort: { _id: 1 } },
    ]);

    const campaigns = result.map((item) => item._id);

    return res.status(200).json({
      success: true,
      data: campaigns,
      count: campaigns.length,
      message: "Unique campaigns fetched successfully",
    });
  } catch (error) {
    console.error("Error in getAllUniqueCampaigns:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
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

const sendSignInFlow = async (
  recipientPhoneNumber,
  profile,
  creds = {},
  customText = null,
) => {
  const io = socket.getIo();
  const isCompany = creds.mode === "company";
  const FLOW_ID = isCompany ? "2099764604141765" : "1500476707520673";
  const flowToken = "SignIn";
  const PHONE_ID = creds.PHONE_ID || process.env.PHONE_ID;
  const SYSTEMTOKEN = creds.SYSTEMTOKEN || process.env.SYSTEMTOKEN;

  // 🔥 SINGLE SOURCE OF TRUTH - Use customText if provided, otherwise use default
  const FLOW_BODY_TEXT =
    customText ||
    (isCompany
      ? "Welcome to ASCVD 10 year risk calculator.\n Sign in to proceed!"
      : "Welcome to digiLATERAL's Risk Assessments Test.\nSign-in with your User ID & Password to proceed.");
  const BUTTON_TEXT = "Sign in";

  const messagePayload = {
    messaging_product: "whatsapp",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",
      body: {
        text: FLOW_BODY_TEXT,
      },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: FLOW_ID,
          flow_cta: BUTTON_TEXT,
          flow_token: flowToken,
          flow_action: "navigate",
        },
      },
    },
  };

  try {
    console.log(
      "📤 SENDING FLOW PAYLOAD:",
      JSON.stringify(messagePayload, null, 2),
    );

    const response = await axios.post(
      `https://graph.facebook.com/v22.0/${PHONE_ID}/messages`,
      messagePayload,
      {
        headers: {
          Authorization: `Bearer ${SYSTEMTOKEN}`,
          "Content-Type": "application/json",
        },
      },
    );

    console.log("✅ Flow sent successfully:", response.data);

    const whatsappMessageId = response.data.messages[0].id;
    const timestamp = Math.floor(Date.now() / 1000).toString();

    // 🔥 SAME TEXT used for MongoDB storage
    const newMessage = {
      timestamp,
      body: "*Interactive Flow*",
      id: whatsappMessageId,
      statusId: whatsappMessageId,
      status: "sent",
      messageCategory: null,
      conversationOrigin: null,
      isBillable: null,
      conversationId: null,
      pricingModel: null,
      isFreeMessage: null,
      messageCharge: 0,
      pricingUpdated: false,
      userType: "Admin",
      interactiveMsg: {
        type: "flow",
        body: {
          text: FLOW_BODY_TEXT, // ✅ Same text as WhatsApp
        },
        buttons: [{ text: BUTTON_TEXT }],
      },
    };

    let existingDoc = await Whatsapp.findOne({ From: recipientPhoneNumber });
    if (existingDoc) {
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
   const emitDb = isCompany ? "company" : "demo";
io.to(emitDb).emit("UpdateMsg", {
    dbType: emitDb,
    data,
});
io.to(emitDb).emit("StatusChange", {
    dbType: emitDb,
    data,
});
    } else {
      const data = await Whatsapp.create({
        profile,
        From: recipientPhoneNumber,
        lastTimeStamp: timestamp,
        To: recipientPhoneNumber,
        Messages: [newMessage],
        msgCount: [newMessage],
      });
     const emitDb = isCompany ? "company" : "demo";
io.to(emitDb).emit("UpdateMsg", {
    dbType: emitDb,
    data,
});
io.to(emitDb).emit("StatusChange", {
    dbType: emitDb,
    data,
});
    }

    return response.data;
  } catch (error) {
    console.error(
      "❌ Error sending flow:",
      error.response?.data || error.message,
    );
  }
};

//sendSignInFlow("918097795451");
// const createSignIn = async (req, res) => {
//   let aesKeyBuffer, initialVectorBuffer;
//   try {
//     // ─── DB mode detection ───────────────────────────
//     const { getModels } = require("../config/multidb");
//     const mode = req.query.mode === "company" ? "company" : "demo";
//     const { MrModel, WhatsappModel, DoctorConsent } = getModels(mode);
//     console.log("🔍 createSignIn mode:", mode); // verify this logs 'company'
//     // ────────────────────────────────────────────────

//     if (!req.body || typeof req.body !== "object") {
//       return res.status(400).json({
//         success: false,
//         message: "Request body is required",
//       });
//     }
//     const { encrypted_aes_key, encrypted_flow_data, initial_vector } = req.body;
//     if (!encrypted_aes_key || !encrypted_flow_data || !initial_vector) {
//       return res.status(400).json({
//         success: false,
//         message: "Invalid request: missing encrypted payload fields",
//       });
//     }
//     const decrypted = decryptRequest(req.body, getPrivateKey(mode));
//     const { decryptedBody } = decrypted;
//     aesKeyBuffer = decrypted.aesKeyBuffer;
//     initialVectorBuffer = decrypted.initialVectorBuffer;
//     const { version, action, flow_token } = decryptedBody;

//     // Handle ping request
//     if (action === "ping") {
//       const response = encryptResponse(
//         { version, data: { status: "active" } },
//         aesKeyBuffer,
//         initialVectorBuffer,
//       );
//       return res.send(response);
//     }

//     if (flow_token === "SignIn") {
//       if (action === "INIT") {
//         const response = encryptResponse(
//           {
//             ...SCREEN_RESPONSES.SIGN_IN,
//             data: {
//               ...SCREEN_RESPONSES.SIGN_IN.data,
//               is_location_enabled: false,
//             },
//           },
//           aesKeyBuffer,
//           initialVectorBuffer,
//         );
//         return res.send(response);
//       }

//       if (action === "data_exchange") {
//         const formData = decryptedBody.data;

//         // Validation
//         if (!formData?.mrid || !formData?.password) {
//           const errorResponse = encryptResponse(
//             {
//               screen: "ERROR_SCREEN",
//               data: { message: "All fields are required" },
//             },
//             aesKeyBuffer,
//             initialVectorBuffer,
//           );
//           return res.status(400).send(errorResponse);
//         }

//         // Step 1: Check if MRID exists
//         const existingMR = await MrModel.findOne({ MrId: formData.mrid });

//         if (!existingMR) {
//           // 🔥 MARK AS INVALID CREDENTIALS
//           const sessionKey = `signin_invalid_${Date.now()}`;
//           global.tempSignInStore = global.tempSignInStore || [];
//           global.tempSignInStore.push({
//             sessionKey,
//             formData,
//             timestamp: new Date(),
//             status: "invalid_credentials", // 👈 Special status
//             reason: "user_not_found",
//             mrid: formData.mrid,
//           });

//           const errorResponse = encryptResponse(
//             {
//               screen: "ERROR_SCREEN",
//               data: {
//                 message:
//                   "User not found. Please contact your company head office.",
//               },
//             },
//             aesKeyBuffer,
//             initialVectorBuffer,
//           );
//           return res.send(errorResponse);
//         }

//         // Step 2: Check password
//         if (existingMR.Password !== formData.password) {
//           // 🔥 MARK AS INVALID CREDENTIALS
//           const sessionKey = `signin_invalid_${Date.now()}`;
//           global.tempSignInStore = global.tempSignInStore || [];
//           global.tempSignInStore.push({
//             sessionKey,
//             formData,
//             timestamp: new Date(),
//             status: "invalid_credentials", // 👈 Special status
//             reason: "wrong_password",
//             mrid: formData.mrid,
//             mrData: existingMR,
//           });

//           const errorResponse = encryptResponse(
//             {
//               screen: "ERROR_SCREEN",
//               data: { message: "Invalid credentials. Please try again." },
//             },
//             aesKeyBuffer,
//             initialVectorBuffer,
//           );
//           return res.send(errorResponse);
//         }

//         // 🔥 VALID CREDENTIALS - Store success data
//         const sessionKey = `signin_${Date.now()}_${Math.random()
//           .toString(36)
//           .substr(2, 9)}`;

//         console.log("📋 Storing SignIn data:", formData);
//         console.log("🔑 Session key:", sessionKey);

//         try {
//           global.tempSignInStore = global.tempSignInStore || [];
//           global.tempSignInStore.push({
//             sessionKey,
//             formData,
//             timestamp: new Date(),
//             status: "data_submitted", // 👈 Success status
//             mrid: formData.mrid,
//             mrData: existingMR,
//           });

//           // Keep only last 10 entries
//           if (global.tempSignInStore.length > 10) {
//             global.tempSignInStore = global.tempSignInStore.slice(-10);
//           }

//           console.log("✅ SignIn data stored successfully");
//         } catch (error) {
//           console.error("❌ Error storing SignIn data:", error);
//         }

//         // Send success response
//         const successResponse = encryptResponse(
//           {
//             screen: "COMPLETE",
//             data: { message: "You've successfully signed in!" },
//           },
//           aesKeyBuffer,
//           initialVectorBuffer,
//         );
//         return res.send(successResponse);
//       }
//     }

//     // Fallback invalid request
//     const errorResponse = encryptResponse(
//       {
//         screen: "ERROR_SCREEN",
//         data: { message: "Invalid request" },
//       },
//       aesKeyBuffer,
//       initialVectorBuffer,
//     );
//     return res.send(errorResponse);
//   } catch (error) {
//     console.error("Error in SignIn:", error);
//     // If decryption failed, aesKeyBuffer/initialVectorBuffer are never set — return plain JSON
//     const hasEncryptionKeys =
//       typeof aesKeyBuffer !== "undefined" &&
//       typeof initialVectorBuffer !== "undefined";
//     if (!hasEncryptionKeys) {
//       return res.status(500).json({
//         success: false,
//         message: "Internal Server Error",
//         error: error.message,
//       });
//     }
//     let response;
//     try {
//       response = encryptResponse(
//         {
//           screen: "ERROR_SCREEN",
//           data: { message: "Internal Server Error" },
//         },
//         aesKeyBuffer,
//         initialVectorBuffer,
//       );
//     } catch (encryptionError) {
//       return res.status(500).json({
//         success: false,
//         message: "Internal Server Error",
//         error: encryptionError.message,
//       });
//     }
//     return res.status(500).send(response);
//   }
// };

const createSignIn = async (req, res) => {
  let aesKeyBuffer, initialVectorBuffer;

  try {
    const { getModels } = require("../config/multidb");
    const mode = req.query.mode === "company" ? "company" : "demo";
    const { MrModel } = getModels(mode);

    console.log("🔍 createSignIn mode:", mode);

    if (!req.body || typeof req.body !== "object") {
      return res.status(400).json({
        success: false,
        message: "Request body is required",
      });
    }

    let formData;
    let action = "data_exchange";
    let flow_token = "SignIn";
    let encryptedRequest = false;

    // =====================================================
    // LOCAL POSTMAN TESTING
    // =====================================================
    if (req.body.mrid && req.body.password) {
      console.log("🧪 Local Postman SignIn Test");

      formData = {
        mrid: req.body.mrid,
        password: req.body.password,
      };
    }
    // =====================================================
    // WHATSAPP FLOW
    // =====================================================
    else {
      encryptedRequest = true;

      const {
        encrypted_aes_key,
        encrypted_flow_data,
        initial_vector,
      } = req.body;

      if (
        !encrypted_aes_key ||
        !encrypted_flow_data ||
        !initial_vector
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid request: missing encrypted payload fields",
        });
      }

      const decrypted = decryptRequest(req.body, getPrivateKey(mode));

      aesKeyBuffer = decrypted.aesKeyBuffer;
      initialVectorBuffer = decrypted.initialVectorBuffer;

      const decryptedBody = decrypted.decryptedBody;

      action = decryptedBody.action;
      flow_token = decryptedBody.flow_token;

      if (action === "ping") {
        const response = encryptResponse(
          {
            version: decryptedBody.version,
            data: {
              status: "active",
            },
          },
          aesKeyBuffer,
          initialVectorBuffer
        );

        return res.send(response);
      }

      if (flow_token !== "SignIn") {
        const response = encryptResponse(
          {
            screen: "ERROR_SCREEN",
            data: {
              message: "Invalid flow",
            },
          },
          aesKeyBuffer,
          initialVectorBuffer
        );

        return res.send(response);
      }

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

      formData = decryptedBody.data;
    }

    // =====================================================
    // VALIDATION
    // =====================================================
    if (!formData?.mrid || !formData?.password) {
      if (encryptedRequest) {
        const response = encryptResponse(
          {
            screen: "ERROR_SCREEN",
            data: {
              message: "All fields are required",
            },
          },
          aesKeyBuffer,
          initialVectorBuffer
        );

        return res.send(response);
      }

      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    // =====================================================
    // CHECK USER
    // =====================================================
    const existingMR = await MrModel.findOne({
      MrId: formData.mrid,
    });

    if (!existingMR) {
      if (encryptedRequest) {
        const response = encryptResponse(
          {
            screen: "ERROR_SCREEN",
            data: {
              message:
                "User not found. Please contact your company head office.",
            },
          },
          aesKeyBuffer,
          initialVectorBuffer
        );

        return res.send(response);
      }

      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // =====================================================
    // PASSWORD
    // =====================================================
    if (existingMR.Password !== formData.password) {
      if (encryptedRequest) {
        const response = encryptResponse(
          {
            screen: "ERROR_SCREEN",
            data: {
              message: "Invalid credentials",
            },
          },
          aesKeyBuffer,
          initialVectorBuffer
        );

        return res.send(response);
      }

      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    console.log("✅ Login Success:", existingMR.MrId);

    // =====================================================
    // SUCCESS
    // =====================================================
    if (encryptedRequest) {
      const response = encryptResponse(
        {
          screen: "COMPLETE",
          data: {
            message: "You've successfully signed in!",
          },
        },
        aesKeyBuffer,
        initialVectorBuffer
      );

      return res.send(response);
    }

    return res.json({
      success: true,
      message: "Login successful",
      data: {
        MrId: existingMR.MrId,
        Name: existingMR.Name,
      },
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};



const sendAscvdFlow = async (recipientPhoneNumber, profile) => {
  const io = socket.getIo();
  const FLOW_ID = "813011474521191"; // Replace with actual Flow ID
  const flowToken = "ASCVD";

  const messagePayload = {
    messaging_product: "whatsapp",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",

      body: {
        text: "ASCVD Risk Assessment Initiated.",
      },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: FLOW_ID,
          flow_cta: "Fill Participant Details",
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
      },
    );

    console.log("✅ Flow sent successfully:", response.data);

    const whatsappMessageId = response.data.messages[0].id;
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const newMessage = {
      timestamp,
      body: "*Interactive Flow*",
      interactiveMsg: {
        type: "flow",
        body: {
          text: "ASCVD 10 year risk calculator initiated.",
        },
        buttons: [{ text: "Fill Participant Details" }],
      },
      id: whatsappMessageId,
      userType: "Admin",
      statusId: whatsappMessageId,
      status: "sent",
      messageCategory: null,
      conversationOrigin: null,
      isBillable: null,
      conversationId: null,
      pricingModel: null,
      isFreeMessage: null,
      messageCharge: 0,
      pricingUpdated: false,
    };

    let existingDoc = await Whatsapp.findOne({ From: recipientPhoneNumber });
    if (existingDoc) {
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
   const dbType = "demo"; // or determine from context
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    } else {
      const data = await Whatsapp.create({
        profile,
        From: recipientPhoneNumber,
        lastTimeStamp: timestamp,
        To: recipientPhoneNumber,
        Messages: [newMessage],
        msgCount: [newMessage],
      });
     const dbType = "demo"; // or determine from context
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    }

    return response.data;
  } catch (error) {
    console.error(
      "❌ Error sending flow:",
      error.response?.data || error.message,
    );
  }
};

const createAscvdFlow = async (req, res) => {
  try {
    const mode = req.query.mode === "company" ? "company" : "demo";
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(
      req.body,
      getPrivateKey(mode),
    );
    const { version, action, flow_token } = decryptedBody;
    console.log("Decrypted", decryptedBody);

    // Handle ping request
    if (action === "ping") {
      const response = encryptResponse(
        { version, data: { status: "active" } },
        aesKeyBuffer,
        initialVectorBuffer,
      );
      return res.send(response);
    }

    if (flow_token === "ASCVD") {
      if (action === "INIT") {
        const response = encryptResponse(
          {
            ...SCREEN_RESPONSES.USER_FORM,
            data: {
              ...SCREEN_RESPONSES.USER_FORM.data,
              is_location_enabled: false,
            },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.send(response);
      }

      // Replace your createAscvdFlow data storage section with this:
      if (action === "data_exchange") {
        const formData = decryptedBody.data;

        // Validation (keep your existing validation)
        if (
          !formData?.age ||
          !formData?.gender ||
          !formData?.race ||
          !formData?.total_cholesterol ||
          !formData?.hdl_cholesterol ||
          !formData?.systolic_bp ||
          !formData?.bp_treatment ||
          !formData?.smoker ||
          !formData?.diabetic
        ) {
          const errorResponse = encryptResponse(
            {
              screen: "ERROR_SCREEN",
              data: { message: "All fields are required" },
            },
            aesKeyBuffer,
            initialVectorBuffer,
          );
          return res.status(400).send(errorResponse);
        }

        // 🔥 SIMPLIFIED APPROACH: Use timestamp-based storage
        const sessionKey = `ascvd_${Date.now()}_${Math.random()
          .toString(36)
          .substr(2, 9)}`;

        const patientPhoneNo = formData.PhoneNo
          ? formData.PhoneNo.trim()
          : null;

        console.log("📋 Storing ASCVD form data:", formData);
        console.log("🔑 Session key:", sessionKey);

        try {
          // Store in FlowSessionModel with proper fields
          const newSession = new FlowSessionModel({
            phoneNumber: sessionKey, // Unique identifier
            flowId:
              new FlowSessionModel.schema.paths.flowId.instance() === "ObjectID"
                ? new require("mongoose").Types.ObjectId()
                : "temp_flow_id", // Handle ObjectId requirement
            flowToken: "ASCVD",
            currentNodeId: "data_exchange",
            sessionData: new Map([
              ["actualFormData", formData],
              ["submittedAt", new Date().toISOString()],
              ["status", "data_submitted"],
            ]),
            responses: [
              {
                nodeId: "form_submission",
                question: "ASCVD Form Data",
                answer: JSON.stringify(formData),
                respondedAt: new Date(),
              },
            ],
            lastResponse: "form_submitted",
            isActive: true,
            lastActivity: new Date(),
          });

          await newSession.save();
          console.log(
            "✅ ASCVD form data stored with session key:",
            sessionKey,
          );
        } catch (error) {
          console.error("❌ Error storing ASCVD data:", error);

          // Fallback: Use global variable storage
          global.tempAscvdStore = global.tempAscvdStore || [];
          global.tempAscvdStore.push({
            sessionKey,
            formData: {
              ...formData,
              patientPhoneNo: patientPhoneNo, // 🔥 Add patient phone
            },
            timestamp: new Date(),
            status: "data_submitted",
          });

          console.log("📦 Stored in global fallback storage");
        }

        const successResponse = encryptResponse(
          {
            screen: "COMPLETE",
            data: { message: "You've successfully Submitted Form!" },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.status(200).send(successResponse);
      }
    }

    // fallback invalid request
    const errorResponse = encryptResponse(
      {
        screen: "ERROR_SCREEN",
        data: { message: "Invalid request" },
      },
      aesKeyBuffer,
      initialVectorBuffer,
    );
    return res.send(errorResponse);
  } catch (error) {
    console.error("Error in ASCVD:", error);
    let response;
    try {
      response = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: { message: "Internal Server Error" },
        },
        aesKeyBuffer,
        initialVectorBuffer,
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

const createCopdFlow = async (req, res) => {
  console.log(
    "Incoming encryptedddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd body:",
    req.body,
  );
  try {
    const mode = req.query.mode === "company" ? "company" : "demo";
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(
      req.body,
      getPrivateKey(mode),
    );
    const { version, action, flow_token } = decryptedBody;

    // Handle ping request
    if (action === "ping") {
      const response = encryptResponse(
        { version, data: { status: "active" } },
        aesKeyBuffer,
        initialVectorBuffer,
      );
      return res.send(response);
    }

    if (flow_token === "COPD") {
      if (action === "INIT") {
        const response = encryptResponse(
          {
            ...SCREEN_RESPONSES.USER_FORM,
            data: {
              ...SCREEN_RESPONSES.USER_FORM.data,
              is_location_enabled: false,
            },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.send(response);
      }

      if (action === "data_exchange") {
        const formData = decryptedBody.data;

        // Validation
        if (
          !formData?.cough ||
          !formData?.phlegm ||
          !formData?.chest_tightness ||
          !formData?.breathlessness ||
          !formData?.activities ||
          !formData?.confidence ||
          !formData?.sleep ||
          !formData?.energy
        ) {
          const errorResponse = encryptResponse(
            {
              screen: "ERROR_SCREEN",
              data: { message: "All required fields must be completed" },
            },
            aesKeyBuffer,
            initialVectorBuffer,
          );
          return res.status(400).send(errorResponse);
        }

        // Store in global storage
        if (!global.tempCopdStore) {
          global.tempCopdStore = [];
        }

        global.tempCopdStore.push({
          sessionKey: `copd_${Date.now()}_${Math.random()
            .toString(36)
            .substr(2, 9)}`,
          formData: formData,
          status: "data_submitted",
          timestamp: new Date(),
        });

        console.log("📦 COPD form data stored:", formData);

        const successResponse = encryptResponse(
          {
            screen: "COMPLETE",
            data: {
              message: "You've successfully submitted the COPD assessment!",
            },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.status(200).send(successResponse);
      }

      // fallback invalid request
      const errorResponse = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: { message: "Invalid request" },
        },
        aesKeyBuffer,
        initialVectorBuffer,
      );
      return res.send(errorResponse);
    }
  } catch (error) {
    console.error(
      "Decryptionnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnn keys:",
      aesKeyBuffer,
      initialVectorBuffer,
    );
    console.error("Error in COPD flow:", error);

    let response;
    try {
      response = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: { message: "Internal Server Error" },
        },
        aesKeyBuffer,
        initialVectorBuffer,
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

const sendCopdFlow = async (
  recipientPhoneNumber,
  patientName,
  messages,
  statuses,
) => {
  const COPD_FLOW_ID = "1305315813914004";
  try {
    console.log(
      `🔄 Starting COPD assessment for ${patientName} (${recipientPhoneNumber})`,
    );
    console.log("statusesssss", statuses);
    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: recipientPhoneNumber,
        type: "interactive",
        interactive: {
          type: "flow",
          body: {
            text: "COPD Risk Assessment Initiated.",
          },

          action: {
            name: "flow",
            parameters: {
              flow_message_version: "3",
              flow_token: "COPD",
              flow_id: COPD_FLOW_ID, // 🔥 You'll need to add this constant
              flow_cta: "Fill Participant Details",
              flow_action: "navigate",
              flow_action_payload: {
                screen: "USER_FORM", // Based on your SCREEN_RESPONSES.USER_FORM
                data: {
                  patient_name: patientName,
                  phone_number: recipientPhoneNumber.replace(/^91/, ""), // Remove country code
                  timestamp: Date.now(),
                },
              },
            },
          },
        },
      },
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    console.log("✅ COPD flow sent successfully");

    // Log the message send for tracking
    console.log(
      `📋 COPD assessment initiated for: ${patientName} at ${recipientPhoneNumber}`,
    );

    const whatsappMessageId = response.data.messages[0].id;
    console.log(`📤 Flow message sent - ID: ${whatsappMessageId}`);
    const newMessage = {
      timestamp: Math.floor(Date.now() / 1000).toString(),
      body: `*Interactive Flow*`,
      id: whatsappMessageId,
      userType: "Admin",
      statusId: whatsappMessageId,
      status: "sent",
      messageCategory: null,
      conversationOrigin: null,
      isBillable: null,
      conversationId: null,
      pricingModel: null,
      isFreeMessage: null,
      messageCharge: 0,
      pricingUpdated: false,
    };
    await Whatsapp.findOneAndUpdate(
      { From: recipientPhoneNumber },
      {
        $push: { Messages: newMessage, msgCount: newMessage },
        $set: { lastTimeStamp: newMessage.timestamp },
      },
      { upsert: true, new: true },
    );
    console.log(`💾 Flow message saved to database`);

    return response.data;
  } catch (error) {
    console.error(
      "❌ Error sending COPD flow:",
      error.response?.data || error.message,
    );

    // Send error message as fallback
    await sendWhatsAppMessage(
      messages,
      statuses,
      `❌ *COPD Assessment Error*\n\nUnable to start COPD assessment. Please try again later or contact support.`,
    );

    throw error;
  }
};

//start gerd related flows
const createGerdFlow = async (req, res) => {
  try {
    const mode = req.query.mode === "company" ? "company" : "demo";
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(
      req.body,
      getPrivateKey(mode),
    );
    const { version, action, flow_token } = decryptedBody;
    console.log("Decrypted", decryptedBody);

    // Handle ping request
    if (action === "ping") {
      const response = encryptResponse(
        { version, data: { status: "active" } },
        aesKeyBuffer,
        initialVectorBuffer,
      );
      return res.send(response);
    }

    if (flow_token === "GERD") {
      if (action === "INIT") {
        const response = encryptResponse(
          {
            ...SCREEN_RESPONSES.USER_FORM,
            data: {
              ...SCREEN_RESPONSES.USER_FORM.data,
              is_location_enabled: false,
            },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.send(response);
      }

      if (action === "data_exchange") {
        const formData = decryptedBody.data;

        // 🔥 FIXED VALIDATION - Match your actual GERD fields
        if (
          !formData?.age ||
          !formData?.bmi ||
          !formData?.smoking_status ||
          !formData?.alcohol_score ||
          !formData?.diet_score ||
          !formData?.stress_score ||
          !formData?.sleep_score
        ) {
          console.log("❌ GERD validation failed:", formData);

          const errorResponse = encryptResponse(
            {
              screen: "ERROR_SCREEN",
              data: { message: "All required fields must be completed" },
            },
            aesKeyBuffer,
            initialVectorBuffer,
          );
          return res.status(400).send(errorResponse);
        }

        console.log("✅ GERD validation passed:", formData);

        // 🔥 SIMPLIFIED STORAGE - Use global storage like COPD
        if (!global.tempGerdStore) {
          global.tempGerdStore = [];
        }

        global.tempGerdStore.push({
          sessionKey: `gerd_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          formData: formData,
          status: "data_submitted",
          timestamp: new Date(),
        });

        console.log("📦 GERD form data stored:", formData);

        // 🔥 SEND SUCCESS RESPONSE
        const successResponse = encryptResponse(
          {
            screen: "COMPLETE",
            data: {
              message: "You've successfully submitted the GERD assessment!",
            },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.status(200).send(successResponse);
      }

      if (action === "complete") {
        console.log("✅ GERD flow completed successfully");

        const response = encryptResponse(
          {
            screen: "COMPLETE",
            data: { status: "completed" },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.send(response);
      }
    }

    // fallback invalid request
    console.log("❌ Invalid GERD flow request:", { action, flow_token });

    const errorResponse = encryptResponse(
      {
        screen: "ERROR_SCREEN",
        data: { message: "Invalid request" },
      },
      aesKeyBuffer,
      initialVectorBuffer,
    );
    return res.send(errorResponse);
  } catch (error) {
    console.error("Error in GERD flow:", error);

    let response;
    try {
      response = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: { message: "Internal Server Error" },
        },
        aesKeyBuffer,
        initialVectorBuffer,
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

const sendGerdFlow = async (recipientPhoneNumber, profile, creds = {}) => {
  const io = socket.getIo();
  const FLOW_ID = "2301317186968781"; // Replace with actual Flow ID
  const flowToken = "GERD";

  const messagePayload = {
    messaging_product: "whatsapp",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",
      body: {
        text: "GERD Assessment Initiated.\nFill the details below to check your GERD risk!",
      },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: FLOW_ID,
          flow_cta: "Enter Participant Details",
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
      },
    );

    console.log("✅ GERD Flow sent successfully:", response.data);

    const whatsappMessageId = response.data.messages[0].id;
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const newMessage = {
      timestamp,
      body: "*Interactive Flow*",
      id: whatsappMessageId,
      userType: "Admin",
      statusId: whatsappMessageId,
      status: "sent",
      messageCategory: null,
      conversationOrigin: null,
      isBillable: null,
      conversationId: null,
      pricingModel: null,
      isFreeMessage: null,
      messageCharge: 0,
      pricingUpdated: false,
      interactiveMsg: {
        type: "flow",
        body: {
          text: "GERD risk calculator initiated.",
        },
        buttons: [{ text: "Fill participant details" }],
      },
    };

    let existingDoc = await Whatsapp.findOne({ From: recipientPhoneNumber });
    if (existingDoc) {
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
      const dbType = "demo"; // or determine from context
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    } else {
      const data = await Whatsapp.create({
        profile,
        From: recipientPhoneNumber,
        lastTimeStamp: timestamp,
        To: recipientPhoneNumber,
        Messages: [newMessage],
        msgCount: [newMessage],
      });
     const dbType = "demo"; // or determine from context
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    }

    return response.data;
  } catch (error) {
    console.error(
      "❌ Error sending GERD flow:",
      error.response?.data || error.message,
    );
  }
};
//end gerd related flows

//start gerdFssgFlow Function

const createGerdFssgFlow = async (req, res) => {
  try {
    const mode = req.query.mode === "company" ? "company" : "demo";
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(
      req.body,
      getPrivateKey(mode),
    );
    const { version, action, flow_token } = decryptedBody;

    // Handle ping request
    if (action === "ping") {
      const response = encryptResponse(
        { version, data: { status: "active" } },
        aesKeyBuffer,
        initialVectorBuffer,
      );
      return res.send(response);
    }

    if (flow_token === "FSSG") {
      if (action === "INIT") {
        const response = encryptResponse(
          {
            ...SCREEN_RESPONSES.USER_FORM,
            data: {
              ...SCREEN_RESPONSES.USER_FORM.data,
              is_location_enabled: false,
            },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.send(response);
      }

      if (action === "data_exchange") {
        const formData = decryptedBody.data;

        // Validation
        if (
          !formData?.q1_heartburn ||
          !formData?.q2_bloated_stomach ||
          !formData?.q3_heavy_after_meals ||
          !formData?.q4_rub_chest_hand ||
          !formData?.q5_sick_after_meals ||
          !formData?.q6_heartburn_after_meals ||
          !formData?.q7_burning_throat_sensation ||
          !formData?.q8_full_while_eating ||
          !formData?.q9_things_stuck_swallow ||
          !formData?.q10_bitter_liquid_throat ||
          !formData?.q11_burp_a_lot ||
          !formData?.q12_heartburn_lean_over
        ) {
          const errorResponse = encryptResponse(
            {
              screen: "ERROR_SCREEN",
              data: { message: "All required fields must be completed" },
            },
            aesKeyBuffer,
            initialVectorBuffer,
          );
          return res.status(400).send(errorResponse);
        }

        // Store in global storage (like COPD)
        if (!global.tempGerdStore) {
          global.tempGerdStore = [];
        }

        global.tempGerdStore.push({
          sessionKey: `fssg_${Date.now()}_${Math.random()
            .toString(36)
            .substr(2, 9)}`,
          formData: formData,
          status: "data_submitted",
          timestamp: new Date(),
        });

        console.log("📦 GERD-FSSG form data stored:", formData);

        const successResponse = encryptResponse(
          {
            screen: "COMPLETE",
            data: {
              message:
                "You've successfully submitted the GERD-FSSG assessment!",
            },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.status(200).send(successResponse);
      }

      // fallback invalid request
      const errorResponse = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: { message: "Invalid request" },
        },
        aesKeyBuffer,
        initialVectorBuffer,
      );
      return res.send(errorResponse);
    }
  } catch (error) {
    console.error("Error in GERD-FSSG flow:", error);

    let response;
    try {
      response = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: { message: "Internal Server Error" },
        },
        aesKeyBuffer,
        initialVectorBuffer,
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

const sendGerdFssgFlow = async (recipientPhoneNumber, profile, creds = {}) => {
  const io = socket.getIo();

  const PHONE_ID = creds.PHONE_ID || process.env.PHONE_ID;
  const SYSTEMTOKEN = creds.SYSTEMTOKEN || process.env.SYSTEMTOKEN;
  const { getModels } = require("../config/multidb");
  const { Whatsapp } = getModels(creds.mode === "company" ? "company" : "demo");

  const FLOW_ID =
    creds.mode === "company" ? "1400932558457753" : "1323585012500638"; // Replace with actual Flow ID
  const flowToken = "FSSG";

  const messagePayload = {
    messaging_product: "whatsapp",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",
      body: {
        text: "GERD-FSSG Risk Assessment Initiated.",
      },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: FLOW_ID,
          flow_cta: "Fill Participant Details",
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
          Authorization: `Bearer ${SYSTEMTOKEN}`,
          "Content-Type": "application/json",
        },
      },
    );

    console.log("✅ GERD-FSSG Flow sent successfully:", response.data);

    const whatsappMessageId = response.data.messages[0].id;
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const newMessage = {
      timestamp,
      body: "*Interactive Flow*",
      id: whatsappMessageId,
      userType: "Admin",
      statusId: whatsappMessageId,
      status: "sent",
      messageCategory: null,
      conversationOrigin: null,
      isBillable: null,
      conversationId: null,
      pricingModel: null,
      isFreeMessage: null,
      messageCharge: 0,
      pricingUpdated: false,
      interactiveMsg: {
        type: "flow",
        body: {
          text: "GERD-FSSG risk calculator initiated.",
        },
        buttons: [{ text: "Fill participant details" }],
      },
    };

    let existingDoc = await Whatsapp.findOne({ From: recipientPhoneNumber });
    if (existingDoc) {
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
     const dbType = creds.mode === "company" ? "company" : "demo";
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    } else {
      const data = await Whatsapp.create({
        profile,
        From: recipientPhoneNumber,
        lastTimeStamp: timestamp,
        To: recipientPhoneNumber,
        Messages: [newMessage],
        msgCount: [newMessage],
      });
      const dbType = creds.mode === "company" ? "company" : "demo";
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    }

    return response.data;
  } catch (error) {
    console.error(
      "❌ Error sending GERD-FSSG flow:",
      error.response?.data || error.message,
    );
  }
};

//End GerdFssg function

const createOsdiFlow = async (req, res) => {
  try {
    const mode = req.query.mode === "company" ? "company" : "demo";
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(
      req.body,
      getPrivateKey(mode),
    );
    const { version, action, flow_token } = decryptedBody;

    // Handle ping request
    if (action === "ping") {
      const response = encryptResponse(
        { version, data: { status: "active" } },
        aesKeyBuffer,
        initialVectorBuffer,
      );
      return res.send(response);
    }

    if (flow_token === "OSDI") {
      if (action === "INIT") {
        const response = encryptResponse(
          {
            ...SCREEN_RESPONSES.USER_FORM,
            data: {
              ...SCREEN_RESPONSES.USER_FORM.data,
              is_location_enabled: false,
            },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.send(response);
      }

      if (action === "data_exchange") {
        const formData = decryptedBody.data;

        // Validation
        if (
          !formData?.light_sensitivity ||
          !formData?.gritty_eyes ||
          !formData?.painful_eyes ||
          !formData?.blurred_vision ||
          !formData?.poor_vision ||
          !formData?.reading_problems ||
          !formData?.night_driving_problems ||
          !formData?.computer_problems ||
          !formData?.tv_problems ||
          !formData?.windy_conditions ||
          !formData?.low_humidity ||
          !formData?.air_conditioning
        ) {
          const errorResponse = encryptResponse(
            {
              screen: "ERROR_SCREEN",
              data: { message: "All required fields must be completed" },
            },
            aesKeyBuffer,
            initialVectorBuffer,
          );
          return res.status(400).send(errorResponse);
        }

        // Store in global storage (like COPD)
        if (!global.tempOsdiStore) {
          global.tempOsdiStore = [];
        }

        global.tempOsdiStore.push({
          sessionKey: `osdi_${Date.now()}_${Math.random()
            .toString(36)
            .substr(2, 9)}`,
          formData: formData,
          status: "data_submitted",
          timestamp: new Date(),
        });

        console.log("📦 OSDI form data stored:", formData);

        const successResponse = encryptResponse(
          {
            screen: "COMPLETE",
            data: {
              message: "You've successfully submitted the OSDI assessment!",
            },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.status(200).send(successResponse);
      }

      // fallback invalid request
      const errorResponse = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: { message: "Invalid request" },
        },
        aesKeyBuffer,
        initialVectorBuffer,
      );
      return res.send(errorResponse);
    }
  } catch (error) {
    console.error("Error in OSDI flow:", error);

    let response;
    try {
      response = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: { message: "Internal Server Error" },
        },
        aesKeyBuffer,
        initialVectorBuffer,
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

const sendOsdiFlow = async (recipientPhoneNumber, profile) => {
  const io = socket.getIo();
  const FLOW_ID = "1571557380891476"; // Replace with actual Flow ID
  const flowToken = "OSDI";

  const messagePayload = {
    messaging_product: "whatsapp",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",
      body: {
        text: "OSDI Risk Assessment Initiated.",
      },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: FLOW_ID,
          flow_cta: "Fill Participant Details",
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
      },
    );

    console.log("✅ OSDI Flow sent successfully:", response.data);
    const whatsappMessageId = response.data.messages[0].id;
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const newMessage = {
      timestamp,
      body: "*Interactive Flow*",
      id: whatsappMessageId,
      userType: "Admin",
      statusId: whatsappMessageId,
      status: "sent",
      messageCategory: null,
      conversationOrigin: null,
      isBillable: null,
      conversationId: null,
      pricingModel: null,
      isFreeMessage: null,
      messageCharge: 0,
      pricingUpdated: false,
      interactiveMsg: {
        type: "flow",
        body: {
          text: "OSDI risk calculator initiated.",
        },
        buttons: [{ text: "Fill particiapnt details" }],
      },
    };

    let existingDoc = await Whatsapp.findOne({ From: recipientPhoneNumber });
    if (existingDoc) {
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
     const dbType = "demo"; // or determine from context
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    } else {
      const data = await Whatsapp.create({
        profile,
        From: recipientPhoneNumber,
        lastTimeStamp: timestamp,
        To: recipientPhoneNumber,
        Messages: [newMessage],
        msgCount: [newMessage],
      });
 const dbType = "demo"; // or determine from context
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    }

    return response.data;
  } catch (error) {
    console.error(
      "❌ Error sending OSDI flow:",
      error.response?.data || error.message,
    );
  }
};

//start IronDefFlow Function

const createIronDefFlow = async (req, res) => {
  try {
    const mode = req.query.mode === "company" ? "company" : "demo";
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(
      req.body,
      getPrivateKey(mode),
    );
    const { version, action, flow_token } = decryptedBody;

    // Handle ping request
    if (action === "ping") {
      const response = encryptResponse(
        { version, data: { status: "active" } },
        aesKeyBuffer,
        initialVectorBuffer,
      );
      return res.send(response);
    }

    if (flow_token === "IRON") {
      if (action === "INIT") {
        const response = encryptResponse(
          {
            ...SCREEN_RESPONSES.USER_FORM,
            data: {
              ...SCREEN_RESPONSES.USER_FORM.data,
              is_location_enabled: false,
            },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.send(response);
      }

      if (action === "data_exchange") {
        const formData = decryptedBody.data;

        console.log("📋 IRON-DEF form validation started:", formData);

        // Parse hemoglobin values
        const actualHb = parseFloat(formData?.actual_hb);
        const targetHb = parseFloat(formData?.target_hb);
        const weight = parseFloat(formData?.weight);

        // Basic validation
        if (!formData?.weight || !formData?.actual_hb || !formData?.target_hb) {
          const errorResponse = encryptResponse(
            {
              screen: "ERROR_SCREEN",
              data: {
                message:
                  "❌ All fields are required. Please fill in all information.",
              },
            },
            aesKeyBuffer,
            initialVectorBuffer,
          );
          return res.status(400).send(errorResponse);
        }

        // Validate numbers
        if (isNaN(actualHb) || isNaN(targetHb) || isNaN(weight)) {
          const errorResponse = encryptResponse(
            {
              screen: "ERROR_SCREEN",
              data: {
                message: "❌ Please enter valid numbers for all fields.",
              },
            },
            aesKeyBuffer,
            initialVectorBuffer,
          );
          return res.status(400).send(errorResponse);
        }

        // Range validation
        if (actualHb < 1 || actualHb > 25 || targetHb < 1 || targetHb > 25) {
          const errorResponse = encryptResponse(
            {
              screen: "ERROR_SCREEN",
              data: {
                message: "❌ Hemoglobin values must be between 1.0-25.0 g/dL.",
              },
            },
            aesKeyBuffer,
            initialVectorBuffer,
          );
          return res.status(400).send(errorResponse);
        }

        if (weight < 1 || weight > 500) {
          const errorResponse = encryptResponse(
            {
              screen: "ERROR_SCREEN",
              data: {
                message: "❌ Weight must be between 1-500 kg.",
              },
            },
            aesKeyBuffer,
            initialVectorBuffer,
          );
          return res.status(400).send(errorResponse);
        }

        // 🔥 CRITICAL VALIDATION: Target must be higher than actual
        if (targetHb <= actualHb) {
          console.log(
            `❌ Validation failed: Target Hb (${targetHb}) must be > Actual Hb (${actualHb})`,
          );

          const errorResponse = encryptResponse(
            {
              ...SCREEN_RESPONSES.HB_VALIDATION_ERROR,
              data: {
                message: `❌ Target Hemoglobin (${targetHb}) must be HIGHER than Actual Hemoglobin (${actualHb}). Please correct and try again.`,
              },
            },
            aesKeyBuffer,
            initialVectorBuffer,
          );
          return res.status(400).send(errorResponse);
        }

        // 🔥 IF VALIDATION PASSES: Continue with success
        console.log(
          `✅ IRON-DEF validation passed - Actual: ${actualHb}, Target: ${targetHb}, Weight: ${weight}`,
        );

        // Store in global storage
        if (!global.tempIronDefStore) {
          global.tempIronDefStore = [];
        }

        global.tempIronDefStore.push({
          sessionKey: `iron_def_${Date.now()}_${Math.random()
            .toString(36)
            .substr(2, 9)}`,
          formData: formData,
          status: "data_submitted",
          timestamp: new Date(),
        });

        console.log("📦 IRON-DEF form data stored:", formData);

        const successResponse = encryptResponse(
          {
            screen: "COMPLETE",
            data: {
              message: "You've successfully submitted the IRON-DEF assessment!",
            },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.status(200).send(successResponse);
      }

      // fallback invalid request
      const errorResponse = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: {
            message: "Invalid request",
          },
        },
        aesKeyBuffer,
        initialVectorBuffer,
      );
      return res.send(errorResponse);
    }
  } catch (error) {
    console.error("Error in IRON-DEF flow:", error);

    let response;
    try {
      response = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: {
            message: "Internal Server Error",
          },
        },
        aesKeyBuffer,
        initialVectorBuffer,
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

const sendIronDefFlow = async (recipientPhoneNumber, profile) => {
  const io = socket.getIo();
  const FLOW_ID = "778649011890166"; // Replace with actual Flow ID
  const flowToken = "IRON";

  const messagePayload = {
    messaging_product: "whatsapp",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",
      body: {
        text: "Iron Deficiency Risk Assessment Initiated.",
      },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: FLOW_ID,
          flow_cta: "Fill Participant Details",
          flow_token: flowToken,
          flow_action: "navigate",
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
      },
    );

    console.log("✅ IRON-DEF Flow sent successfully:", response.data);

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const newMessage = {
      timestamp,
      body: "*Interactive Flow*",
      status: "",
      userType: "Admin",
      interactiveMsg: {
        type: "flow",
        body: {
          text: "Welcome to Iron Deficiency risk calculator.\n Fill the form to assess your risk!",
        },
        buttons: [{ text: "Start Assessment" }],
      },
    };

    let existingDoc = await Whatsapp.findOne({ From: recipientPhoneNumber });
    if (existingDoc) {
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
     const dbType = "demo"; // or determine from context
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    } else {
      const data = await Whatsapp.create({
        profile,
        From: recipientPhoneNumber,
        lastTimeStamp: timestamp,
        To: recipientPhoneNumber,
        Messages: [newMessage],
        msgCount: [newMessage],
      });
    const dbType = "demo"; // or determine from context
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    }

    const mode = req.query.mode === "company" ? "company" : "demo";
    return response.data;
  } catch (error) {
    console.error(
      "❌ Error sending Iron Deficiency flow:",
      error.response?.data || error.message,
    );
  }
};

//End IronDef function

//start BfiFlow Function

const createBfiFlow = async (req, res) => {
  try {
    const mode = req.query.mode === "company" ? "company" : "demo";
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(
      req.body,
      getPrivateKey(mode),
    );
    const { version, action, flow_token } = decryptedBody;

    // Handle ping request
    if (action === "ping") {
      const response = encryptResponse(
        { version, data: { status: "active" } },
        aesKeyBuffer,
        initialVectorBuffer,
      );
      return res.send(response);
    }

    if (flow_token === "BFI") {
      if (action === "INIT") {
        const response = encryptResponse(
          {
            ...SCREEN_RESPONSES.USER_FORM,
            data: {
              ...SCREEN_RESPONSES.USER_FORM.data,
              is_location_enabled: false,
            },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.send(response);
      }

      if (action === "data_exchange") {
        const formData = decryptedBody.data;

        // Validation
        if (!formData?.ageRange || !formData?.bmdCategory) {
          const errorResponse = encryptResponse(
            {
              screen: "ERROR_SCREEN",
              data: { message: "All required fields must be completed" },
            },
            aesKeyBuffer,
            initialVectorBuffer,
          );
          return res.status(400).send(errorResponse);
        }

        // Store in global storage (like COPD)
        if (!global.tempBfiStore) {
          global.tempBfiStore = [];
        }

        global.tempBfiStore.push({
          sessionKey: `bfi_${Date.now()}_${Math.random()
            .toString(36)
            .substr(2, 9)}`,
          formData: formData,
          status: "data_submitted",
          timestamp: new Date(),
        });

        console.log("📦 Body Fracture Index form data stored:", formData);

        const successResponse = encryptResponse(
          {
            screen: "COMPLETE",
            data: {
              message:
                "You've successfully submitted the Body Fracture Index assessment!",
            },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.status(200).send(successResponse);
      }

      // fallback invalid request
      const errorResponse = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: { message: "Invalid request" },
        },
        aesKeyBuffer,
        initialVectorBuffer,
      );
      return res.send(errorResponse);
    }
  } catch (error) {
    console.error("Error in BFI flow:", error);

    let response;
    try {
      response = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: { message: "Internal Server Error" },
        },
        aesKeyBuffer,
        initialVectorBuffer,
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

const sendBfiFlow = async (recipientPhoneNumber, profile) => {
  const io = socket.getIo();
  const FLOW_ID = "812786597871713"; // Replace with actual Flow ID
  const flowToken = "BFI";

  const messagePayload = {
    messaging_product: "whatsapp",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",
      body: {
        text: "BFI Risk Assessment Initiated.",
      },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: FLOW_ID,
          flow_cta: "Fill Participant Details",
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
      },
    );

    console.log("✅ BFI Flow sent successfully:", response.data);

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const newMessage = {
      timestamp,
      body: "*Interactive Flow*",
      status: "",
      userType: "Admin",
      interactiveMsg: {
        type: "flow",
        body: {
          text: "Welcome to Body Fracture Index risk calculator.\n Sign in to proceed!",
        },
        buttons: [{ text: "Sign in" }],
      },
    };

    let existingDoc = await Whatsapp.findOne({ From: recipientPhoneNumber });
    if (existingDoc) {
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      const data = await existingDoc.save();
      const dbType = "demo"; // or determine from context
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    } else {
      const data = await Whatsapp.create({
        profile,
        From: recipientPhoneNumber,
        lastTimeStamp: timestamp,
        To: recipientPhoneNumber,
        Messages: [newMessage],
        msgCount: [newMessage],
      });
  const dbType = "demo"; // or determine from context
io.to(dbType).emit("UpdateMsg", {
    dbType,
    data,
});
io.to(dbType).emit("StatusChange", {
    dbType,
    data,
});
    }

    return response.data;
  } catch (error) {
    console.error(
      "❌ Error sending Body Fracture Index flow:",
      error.response?.data || error.message,
    );
  }
};

//End BfiFlow function

const addDoctorDetails = async (req, res) => {
  console.log("Incoming encrypted body:", req.body);
  const { getModels } = require("../config/multidb");
  const mode = req.query.mode === "company" ? "company" : "demo";
  const { MrModel, WhatsappModel, DoctorConsent } = getModels(mode);
  try {
    const mode = req.query.mode === "company" ? "company" : "demo";
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(
      req.body,
      getPrivateKey(mode),
    );
    const { version, action, flow_token } = decryptedBody;

    // Handle ping
    if (action === "ping") {
      const response = encryptResponse(
        { version, data: { status: "active" } },
        aesKeyBuffer,
        initialVectorBuffer,
      );
      return res.send(response);
    }

    if (flow_token === "DoctorDetails") {
      if (action === "INIT") {
        const response = encryptResponse(
          {
            ...SCREEN_RESPONSES.DOCTOR_DETAILS,
            data: {
              ...SCREEN_RESPONSES.DOCTOR_DETAILS.data,
              is_location_enabled: false,
            },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.send(response);
      }

      // In addDoctorDetails function, replace storage section with:
      if (action === "data_exchange") {
        const formData = decryptedBody.data;

        // Validate doctor details (keep existing validation)
        if (
          !formData?.docName ||
          !formData?.docCode ||
          !formData?.docPhone ||
          !formData?.docSpec ||
          !formData?.docCity
        ) {
          const errorResponse = encryptResponse(
            {
              screen: "ERROR_SCREEN",
              data: { message: "All fields are required" },
            },
            aesKeyBuffer,
            initialVectorBuffer,
          );
          return res.send(errorResponse);
        }

        // 🔥 SIMPLIFIED STORAGE: Use global variable
        const sessionKey = `doctor_${Date.now()}_${Math.random()
          .toString(36)
          .substr(2, 9)}`;

        console.log("📋 Storing Doctor details:", formData);

        // Store in global variable
        global.tempDoctorStore = global.tempDoctorStore || [];
        global.tempDoctorStore.push({
          sessionKey,
          formData,
          timestamp: new Date(),
          status: "data_submitted",
        });

        // Keep only last 10 entries
        if (global.tempDoctorStore.length > 10) {
          global.tempDoctorStore = global.tempDoctorStore.slice(-10);
        }

        console.log("✅ Doctor details stored successfully");

        // Return success response
        const successResponse = encryptResponse(
          {
            screen: "COMPLETE",
            data: { message: "Doctor details saved successfully!" },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.send(successResponse);
      }
    }

    // fallback invalid
    const errorResponse = encryptResponse(
      {
        screen: "ERROR_SCREEN",
        data: { message: "Invalid request" },
      },
      aesKeyBuffer,
      initialVectorBuffer,
    );
    return res.send(errorResponse);
  } catch (error) {
    console.error("Decryption keys:", aesKeyBuffer, initialVectorBuffer);
    console.error("Error in DoctorDetails:", error);

    let response;
    try {
      response = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: { message: "Internal Server Error" },
        },
        aesKeyBuffer,
        initialVectorBuffer,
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
const sendDoctorDetailsFlow = async (
  recipientPhoneNumber,
  profile,
  creds = {},
) => {
  const { getModels } = require("../config/multidb");
  const isCompany = creds.mode === "company";

  const FLOW_ID = isCompany ? "4260300024228310" : "2026166641470679";
  const flowToken = "DoctorDetails";
  const PHONE_ID = creds.PHONE_ID || process.env.PHONE_ID;
  const SYSTEMTOKEN = creds.SYSTEMTOKEN || process.env.SYSTEMTOKEN;
  const { Whatsapp } = getModels(isCompany ? "company" : "demo");

  const messagePayload = {
    messaging_product: "whatsapp",
    to: recipientPhoneNumber,
    type: "interactive",
    interactive: {
      type: "flow",
      header: {
        type: "text",
        text: `Welcome ${profile}`,
      },
      body: { text: "Please fill doctor details to continue." },
      action: {
        name: "flow",
        parameters: {
          flow_message_version: "3",
          flow_id: FLOW_ID,
          flow_cta: "Fill Doctor Details",
          flow_token: flowToken,
          flow_action: "navigate",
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
          Authorization: `Bearer ${SYSTEMTOKEN}`,
          "Content-Type": "application/json",
        },
      },
    );

    console.log("✅ Flow sent successfully:", response.data);

    const whatsappMessageId = response.data.messages[0].id;
    console.log(`📤 Flow message sent - ID: ${whatsappMessageId}`);

    // 🔥 FIXED: Save the COMPLETE interactive message structure
    const newMessage = {
      timestamp: Math.floor(Date.now() / 1000).toString(),
      body: "*Interactive Flow*", // ✅ Fixed
      id: whatsappMessageId,
      userType: "Admin",
      statusId: whatsappMessageId,
      status: "sent",
      messageCategory: null,
      conversationOrigin: null,
      isBillable: null,
      conversationId: null,
      pricingModel: null,
      isFreeMessage: null,
      messageCharge: 0,
      pricingUpdated: false,
      // ✅ ADD THIS - The interactiveMsg object!
      interactiveMsg: {
        type: "flow",
        body: {
          text: `Welcome ${profile}\nPlease fill doctor details to continue.`, // ✅ Correct text
        },
        buttons: [{ text: "Fill Doctor Details" }], // ✅ Correct button
      },
    };

    await Whatsapp.findOneAndUpdate(
      { From: recipientPhoneNumber },
      {
        $push: { Messages: newMessage, msgCount: newMessage },
        $set: { lastTimeStamp: newMessage.timestamp },
      },
      { upsert: true, new: true },
    );

    console.log(`💾 Doctor Details flow message saved to database correctly`);

    return response.data;
  } catch (error) {
    console.error(
      "❌ Error sending doctor details flow:",
      error.response?.data || error.message,
    );
  }
};

const calculateAndSendAscvdPdf = async (
  actualFormData,
  mrUser,
  messages,
  from,
  patientPhoneNo = null,
) => {
  try {
    console.log("🧮 Starting ASCVD calculation and PDF generation...");

    // Prepare data for API call
    const calculationData = {
      phone_number: from.slice(2, 12), // Remove country code (91)
      patient_name: mrUser.MrName, // Use MR name from database
      age: Number(actualFormData.age),
      gender: actualFormData.gender === "1" ? "Male" : "Female",
      race: getRaceString(actualFormData.race),
      total_cholesterol: Number(actualFormData.total_cholesterol),
      hdl_cholesterol: Number(actualFormData.hdl_cholesterol),
      systolic_bp: Number(actualFormData.systolic_bp),
      bp_treated: actualFormData.bp_treatment === "1" ? true : false,
      smoker: getSmokerString(actualFormData.smoker),
      diabetic: actualFormData.diabetic === "1" ? true : false,
    };

    console.log("📊 Sending calculation data:", calculationData);

    // Step 1: Calculate ASCVD Risk
    const calculationResponse = await axios.post(
      "https://risk.assessment1.digilateral.com/api/ASCVD/calculate-ascvd",
      calculationData,
      {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 15000, // 15 seconds timeout
      },
    );

    if (calculationResponse.status === 201 && calculationResponse.data.id) {
      console.log(
        "✅ ASCVD calculation successful, ID:",
        calculationResponse.data.id,
      );
      console.log("Getting Risk Score", calculationResponse);

      const riskScore = calculationResponse.data.risk_percent || 0;
      const riskCategory = getRiskCategory(riskScore);
      const patientId = getPatientId(calculationResponse, null, patientPhoneNo);

      const activeDoctor = getActiveDoctor(mrUser);

      console.log(`📊 Risk Score: ${riskScore}% (${riskCategory})`);
      console.log(`👤 Patient ID: ${patientId}`);

      // Step 2: Generate Patient PDF (Always)
      console.log("📄 Generating patient PDF report...");

      const pdfResponse = await axios.get(
        `https://risk.assessment1.digilateral.com/api/ASCVD/generatePdf?id=${calculationResponse.data.id}`,
        {
          timeout: 20000, // 20 seconds for PDF generation
        },
      );

      if (pdfResponse.data && pdfResponse.data.fileName) {
        console.log(
          "✅ Patient PDF generated successfully:",
          pdfResponse.data.fileName,
        );

        const patientPdfUrl = `https://risk.assessment1.digilateral.com/pdfs/${pdfResponse.data.fileName}`;

        // Send patient PDF to MR
        await sendWhatsAppDocument(
          from,
          patientPdfUrl,
          pdfResponse.data.fileName,
          messages,
        );

        // Send patient PDF to patient (if phone provided)
        if (patientPhoneNo && patientPhoneNo.length >= 10) {
          console.log(`📞 Sending PDF to patient: ${patientPhoneNo}`);

          const patientSuccess = await sendTransactionalPdfToPatient(
            patientPhoneNo,
            patientPdfUrl,
            pdfResponse.data.fileName,
            patientId,
          );

          if (patientSuccess.success) {
            await sendWhatsAppMessage(
              messages,
              null,
              `👤 *Participant ${patientId} Notified*\n\nPDF report sent to mobile number: ${patientPhoneNo}`,
            );
          }
        } else {
          console.log(
            "📞 No patient phone provided, skipping patient notification",
          );
        }

        // Step 3: Generate Doctor PDF (Only for High Risk)
        if (isHighRisk(riskScore)) {
          if (activeDoctor && activeDoctor.doctorPhoneNo) {
            console.log(`🚨 HIGH RISK DETECTED - Generating doctor PDF...`);

            try {
              // 🔥 GENERATE SEPARATE DOCTOR PDF
              const doctorPdfResponse = await axios.get(
                `https://risk.assessment1.digilateral.com/api/ASCVD/generateDocPdf?id=${calculationResponse.data.id}`,
                {
                  timeout: 20000, // 20 seconds for doctor PDF generation
                },
              );

              if (doctorPdfResponse.data && doctorPdfResponse.data.fileName) {
                console.log(
                  "✅ Doctor PDF generated successfully:",
                  doctorPdfResponse.data.fileName,
                );

                const doctorPdfUrl = `https://risk.assessment1.digilateral.com/pdfs/${doctorPdfResponse.data.fileName}`;

                // Send doctor PDF via template
                console.log(
                  `🚨 Sending doctor PDF to: ${activeDoctor.doctorPhoneNo}`,
                );

                const doctorSuccess = await sendTransactionalPdfToDoctor(
                  activeDoctor.doctorPhoneNo,
                  doctorPdfUrl,
                  doctorPdfResponse.data.fileName,
                  patientId,
                );

                if (doctorSuccess.success) {
                  await sendWhatsAppMessage(
                    messages,
                    null,
                    `🚨 *Doctor Notified*\n\nASCVD Participant ${patientId} identified as HIGH RISK.\nPDF sent to Dr. ${activeDoctor.doctorName} (${activeDoctor.doctorPhoneNo})`,
                  );
                } else {
                  console.error("❌ Failed to send doctor PDF");
                }
              } else {
                console.error("❌ Doctor PDF generation failed");
              }
            } catch (doctorPdfError) {
              console.error(
                "❌ Error generating doctor PDF:",
                doctorPdfError.message,
              );

              // Fallback: Send patient PDF to doctor if doctor PDF fails
              console.log("🔄 Fallback: Sending patient PDF to doctor...");

              const doctorFallbackSuccess = await sendTransactionalPdfToDoctor(
                activeDoctor.doctorPhoneNo,
                patientPdfUrl,
                pdfResponse.data.fileName,
                patientId,
              );

              if (doctorFallbackSuccess.success) {
                /*await sendWhatsAppMessage(
                  messages,
                  null,
                  `🚨 *Doctor Notified (Fallback)*\n\nParticipant ${patientId} identified at HIGH RISK.\nPatient PDF sent to Dr. ${activeDoctor.doctorName}\n\n⚠️ Note: Doctor-specific PDF generation failed, sent patient PDF instead.`
                );*/
              }
            }
          } else {
            console.log("⚠️ No active doctor found for high risk alert");
          }
        } else {
          console.log(
            `✅ Normal risk level (${riskScore}%) - no doctor PDF needed`,
          );
        }

        // Step 4: Update database with calculation results
        await MrModel.findOneAndUpdate(
          {
            PhoneNo: from,
            "ascvdData.timestamp": messages.timestamp,
          },
          {
            $set: {
              "ascvdData.$.calculationId": calculationResponse.data.id,
              "ascvdData.$.riskScore": riskScore,
              "ascvdData.$.riskCategory": riskCategory,
              "ascvdData.$.patientId": patientId,
              "ascvdData.$.pdfFileName": pdfResponse.data.fileName,
              "ascvdData.$.pdfUrl": patientPdfUrl,
              "ascvdData.$.calculatedAt": new Date(),
              "ascvdData.$.status": "completed",
            },
          },
        );

        console.log("✅ ASCVD process completed successfully");

        return {
          success: true,
          calculationId: calculationResponse.data.id,
          patientId: patientId,
          riskScore: riskScore,
          riskCategory: riskCategory,
          pdfFileName: pdfResponse.data.fileName,
          pdfUrl: patientPdfUrl,
          patientNotified: !!patientPhoneNo,
          doctorNotified: isHighRisk(riskScore) && !!activeDoctor,
        };
      } else {
        throw new Error("Patient PDF generation failed - no filename returned");
      }
    } else {
      throw new Error(
        `Calculation failed with status: ${calculationResponse.status}`,
      );
    }
  } catch (error) {
    console.error("❌ ASCVD calculation/PDF error:", error.message);

    // Send error message to user
    await sendWhatsAppMessage(
      messages,
      null,
      `❌ *Error*\n\nUnknown error identified.\n Please try again later.`,
    );

    // Update database with error status
    await MrModel.findOneAndUpdate(
      {
        PhoneNo: from,
        "ascvdData.timestamp": messages.timestamp,
      },
      {
        $set: {
          "ascvdData.$.status": "error",
          "ascvdData.$.error": error.message,
          "ascvdData.$.errorAt": new Date(),
        },
      },
    );

    return {
      success: false,
      error: error.message,
      patientId: patientPhoneNo ? `#${patientPhoneNo.slice(-4)}` : "#001",
    };
  }
};

// Helper functions
const getRaceString = (raceCode) => {
  switch (raceCode) {
    case "1":
      return "White";
    case "2":
      return "Black";
    case "3":
      return "Other";
    default:
      return "Other";
  }
};

const getSmokerString = (smokerCode) => {
  switch (smokerCode) {
    case "1":
      return "Never";
    case "2":
      return "Current";
    case "3":
      return "Former";
    default:
      return "Never";
  }
};

// Function to send WhatsApp document
const sendWhatsAppDocument = async (
  recipientPhoneNumber,
  documentUrl,
  fileName,
  messages,
  creds = {},
) => {
  const _phoneId = creds.PHONE_ID || process.env.PHONE_ID;
  const _token = creds.SYSTEMTOKEN || process.env.SYSTEMTOKEN;

  // ✅ also pick correct DB model
  const { getModels } = require("../config/multidb");
  const { Whatsapp } = getModels(creds.mode === "company" ? "company" : "demo");

  try {
    const response = await axios({
      url: `https://graph.facebook.com/v23.0/${_phoneId}/messages`,
      method: "post",
      headers: {
        Authorization: `Bearer ${_token}`,
        "Content-Type": "application/json",
      },
      data: {
        messaging_product: "whatsapp",
        to: recipientPhoneNumber,
        type: "document",
        document: {
          link: documentUrl,
          filename: fileName,
        },
      },
    });

    console.log("✅ PDF document sent successfully");

    const whatsappMessageId = response.data.messages[0].id;
    console.log(`📤 WhatsappDocument message sent - ID: ${whatsappMessageId}`);
    const newMessage = {
  timestamp: Math.floor(Date.now() / 1000).toString(),
  body: fileName || "Whatsapp Document",
  msgType: "document",
  mediaUrl: documentUrl,
  id: whatsappMessageId,
  userType: "Admin",
  statusId: whatsappMessageId,
  status: "sent",
  document: {
    link: documentUrl,
    filename: fileName,
  },
  messageCategory: "document",
  conversationOrigin: null,
  isBillable: null,
  conversationId: null,
  pricingModel: null,
  isFreeMessage: null,
  messageCharge: 0,
  pricingUpdated: false,
};
    await Whatsapp.findOneAndUpdate(
      { From: recipientPhoneNumber },
      {
        $push: { Messages: newMessage, msgCount: newMessage },
        $set: { lastTimeStamp: newMessage.timestamp },
      },
      { upsert: true, new: true },
    );
    console.log(`💾 Whatsapp Document message saved to database`);

    return response.data;
  } catch (error) {
    console.error("❌ Error sending PDF document:", error.message);
    throw error;
  }
};

//for regional language in LESIO
const sendLanguageSelectionList = async (
  recipientPhoneNumber,
  profile,
  messages,
) => {
  const bodyText = `Please select your preferred language:`;

  const sections = [
    {
      title: "🌐 Language Options",
      rows: [
        {
          id: "lang_en",
          title: "English",
          description: "Continue in English",
        },
        {
          id: "lang_hi",
          title: "हिंदी",
          description: "हिंदी में जारी रखें",
        },
      ],
    },
  ];

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: recipientPhoneNumber,
        type: "interactive",
        interactive: {
          type: "list",
          body: { text: bodyText },
          action: {
            button: "Select Language",
            sections: sections,
          },
        },
      },
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    const whatsappMessageId = response.data.messages[0].id;
    const timestamp = Math.floor(Date.now() / 1000).toString();

    console.log(`📤 Language selection list sent - ID: ${whatsappMessageId}`);

    const newMessage = {
      timestamp,
      body: bodyText,
      id: whatsappMessageId,
      userType: "Admin",
      statusId: whatsappMessageId,
      status: "sent",
      messageCategory: null,
      conversationOrigin: null,
      isBillable: null,
      conversationId: null,
      pricingModel: null,
      isFreeMessage: null,
      messageCharge: 0,
      pricingUpdated: false,
      interactiveMsg: {
        type: "list",
        body: {
          text: bodyText,
        },
        action: {
          button: "Select Language",
          sections: sections.map((section) => ({
            title: section.title,
            rows: section.rows.map((row) => ({
              id: row.id,
              title: row.title,
              description: row.description,
            })),
          })),
        },
      },
    };

    await Whatsapp.findOneAndUpdate(
      { From: recipientPhoneNumber },
      {
        $push: { Messages: newMessage, msgCount: newMessage },
        $set: { lastTimeStamp: timestamp },
      },
      { upsert: true, new: true },
    );

    console.log("✅ Language selection menu sent successfully");
    return response.data;
  } catch (error) {
    console.error("❌ WhatsApp API Error (Language Menu):");
    console.error("Status:", error.response?.status);
    console.error("Error:", JSON.stringify(error.response?.data, null, 2));
    throw error;
  }
};

const sendAssessmentMenuList = async (
  recipientPhoneNumber,
  profile,
  messages,
) => {
  const bodyText = `Hey *${profile}*\n\nSelect Risk Assessment Test:`;

  const sections = [
    /*{
      title: "🫀 Cardiology",
      rows: [
        {
          id: "ascvd",
          title: "ASCVD Risk Calculator",
          description: "10-year cardiovascular disease risk",
        },
      ],
    },*/
    {
      title: "🫁 Respiratory",
      rows: [
        {
          id: "copd_assessment",
          title: "COPD Assessment",
          description: "Pulmonary disease evaluation",
        },
      ],
    },
    {
      title: "🫀 Gastroenterology",
      rows: [
        {
          id: "gerd-fssg",
          title: "GERD FSSG",
          description: "Gastroesophageal reflux disease risk",
        },
      ],
    },
    {
      title: "👁️ Ophthalmology",
      rows: [
        {
          id: "osdi",
          title: "OSDI",
          description: "Ocular Surface Disease Index",
        },
      ],
    },
    /*{
      title: "Gynaecology",
      rows: [
        {
          id: "iron",
          title: "Iron Deficiency",
          description: "Iron Deficiency Calculator",
        },
      ],
    },*/
    {
      title: "🦴 Ortho/Osteo",
      rows: [
        {
          id: "bfi",
          title: "BFI",
          description: "Bone Fracture Index with Bone Mineral Density",
        },
      ],
    },
  ];

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: recipientPhoneNumber,
        type: "interactive",
        interactive: {
          type: "list",
          body: { text: bodyText },
          action: {
            button: "Select Assessment",
            sections: sections,
          },
        },
      },
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    const whatsappMessageId = response.data.messages[0].id;
    const timestamp = Math.floor(Date.now() / 1000).toString();

    console.log(`📤 Assessment menu list sent - ID: ${whatsappMessageId}`);

    // ✅ Store actual message content with list details
    const newMessage = {
      timestamp,
      body: bodyText, // ✅ Store the actual body text
      id: whatsappMessageId,
      userType: "Admin",
      statusId: whatsappMessageId,
      status: "sent",
      messageCategory: null,
      conversationOrigin: null,
      isBillable: null,
      conversationId: null,
      pricingModel: null,
      isFreeMessage: null,
      messageCharge: 0,
      pricingUpdated: false,
      interactiveMsg: {
        type: "list",
        body: {
          text: bodyText,
        },
        action: {
          button: "Select Assessment",
          sections: sections.map((section) => ({
            title: section.title,
            rows: section.rows.map((row) => ({
              id: row.id,
              title: row.title,
              description: row.description,
            })),
          })),
        },
      },
    };

    await Whatsapp.findOneAndUpdate(
      { From: recipientPhoneNumber },
      {
        $push: { Messages: newMessage, msgCount: newMessage },
        $set: { lastTimeStamp: timestamp },
      },
      { upsert: true, new: true },
    );

    console.log("✅ Assessment menu sent successfully");
    return response.data;
  } catch (error) {
    console.error("❌ WhatsApp API Error Details:");
    console.error("Status:", error.response?.status);
    console.error("Error:", JSON.stringify(error.response?.data, null, 2));
    throw error;
  }
};

// Helper function to save the hierarchical list message
const saveHierarchicalListMessage = async (
  recipientPhoneNumber,
  profile,
  bodyText,
  statusId,
) => {
  try {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const newMessage = {
      timestamp,
      body: "*Interactive Assessment Menu*",
      status: "",
      userType: "Admin",
      statusId: statusId || "",
      interactiveMsg: {
        type: "list",
        body: { text: bodyText },
        listType: "assessment_menu",
      },
    };

    let existingDoc = await Whatsapp.findOne({ From: recipientPhoneNumber });
    if (existingDoc) {
      existingDoc.Messages.push(newMessage);
      existingDoc.msgCount.push(newMessage);
      existingDoc.profile = profile;
      const data = await existingDoc.save();
      socket.getIo().emit("UpdateMsg", data);
      socket.getIo().emit("StatusChange", data);
    } else {
      const data = await Whatsapp.create({
        profile,
        From: recipientPhoneNumber,
        lastTimeStamp: timestamp,
        To: recipientPhoneNumber,
        Messages: [newMessage],
        msgCount: [newMessage],
      });
      socket.getIo().emit("UpdateMsg", data);
      socket.getIo().emit("StatusChange", data);
    }
  } catch (error) {
    console.error("Error saving hierarchical list message:", error);
  }
};

const sendAssessmentCompletionButtons = async (
  recipientPhoneNumber,
  assessmentType,
  messages,
  statuses,
  patientId,
  creds = {},
) => {
  const bodyText = patientId
    ? `✅ *Participant ${patientId} Assessment Complete*\n\nWhat would you like to do next?`
    : `✅ *${assessmentType} Assessment Complete*\n\nWhat would you like to do next?`;

  const buttons = [
    {
      type: "reply",
      reply: {
        id: `next_patient_${assessmentType.toLowerCase()}`,
        title: "Next Patient",
      },
    },
    {
      type: "reply",
      reply: {
        id: "stop_camp",
        title: "Stop Camp",
      },
    },
    // ✅ Only add for demo
    ...(creds.mode !== "company"
      ? [
          {
            type: "reply",
            reply: {
              id: "select_assessment",
              title: "Select Assessment",
            },
          },
        ]
      : []),
  ];

  try {
    const statusId = await sendWhatsAppButtons(
      recipientPhoneNumber,
      bodyText,
      buttons,
      messages,
      statuses,
      creds, // ✅ pass creds so it uses company phone
    );

    console.log(`✅ Assessment completion buttons sent for ${assessmentType}`);
    return statusId;
  } catch (error) {
    console.error("❌ Error sending assessment completion buttons:", error);
  }
};

const sendStopCampConfirmationButtons = async (
  recipientPhoneNumber,
  messages,
  statuses,
  creds = {},
) => {
  try {
    const { getModels } = require("../config/multidb");
    const { MrModel } = getModels(
      creds.mode === "company" ? "company" : "demo",
    );

    // 🔥 GET MR USER AND CALCULATE SESSION STATS
    const mrUser = await MrModel.findOne({ PhoneNo: recipientPhoneNumber });

    if (!mrUser) {
      await sendWhatsAppMessage(
        messages,
        statuses,
        `❌ *Error*\n\nUser not found. Please send #ASCVD to start again.`,
        creds,
      );
      return;
    }

    // Find active doctor and calculate session stats
    let activeDoctor = null;
    let sessionStats = { screened: 0, atRisk: 0 };

    if (Array.isArray(mrUser.DoctorDetails)) {
      for (let i = 0; i < mrUser.DoctorDetails.length; i++) {
        if (mrUser.DoctorDetails[i].active === true) {
          activeDoctor = mrUser.DoctorDetails[i];

          // 🔥 CALCULATE SESSION STATISTICS
          sessionStats.screened = activeDoctor.data
            ? activeDoctor.data.length
            : 0;
          sessionStats.atRisk = activeDoctor.data
            ? activeDoctor.data.filter((assessment) => {
                // Check if risk score is high (≥20% or riskCategory is HIGH)
                return (
                  assessment.riskScore >= 20 ||
                  assessment.riskCategory === "HIGH" ||
                  assessment.severity === "HIGH" || // For other assessment types
                  assessment.severity === "High"
                );
              }).length
            : 0;

          // 🔥 SET SESSION END TIME
          //  mrUser.DoctorDetails[i].active = false;
          //  mrUser.DoctorDetails[i].sessionEndTime = new Date();

          break;
        }
      }
    }

    if (!activeDoctor) {
      await sendWhatsAppMessage(
        messages,
        statuses,
        `⚠️ *No Active Doctor*\n\nNo active doctor session found.`,
        creds,
      );
      return;
    }

    // 🔥 CALCULATE SESSION DURATION AND FORMAT TIMES
    const startTime =
      activeDoctor.data[0].submittedAt || activeDoctor.addedAt || new Date();
    const endTime = new Date();
    const sessionDate = startTime.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
    });
    const sessionStartTimeFormatted = startTime.toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
    const sessionEndTimeFormatted = endTime.toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    console.log(
      `📋 Session ended for doctor: ${activeDoctor.docName || activeDoctor.doctorName}`,
    );
    console.log(
      `📊 Session stats - Screened: ${sessionStats.screened}, At Risk: ${sessionStats.atRisk}`,
    );

    // Save the session end
    await mrUser.save();

    // 🔥 SEND DETAILED SESSION SUMMARY FIRST
    await sendWhatsAppMessage(
      messages,
      statuses,
      `👨🏻‍⚕️ *Doctor Session Ended*\n\n📋 *Doctor Details:*\n• Name: ${activeDoctor.docName || activeDoctor.doctorName}\n• Speciality: ${
        (activeDoctor.docSpec || activeDoctor.doctorSpeciality)
          ?.replace(/_/g, " ")
          .split(" ")
          .map(
            (word) =>
              word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
          )
          .join(" ") || "Not Specified"
      }\n• Mobile: ${activeDoctor.docPhoneNo || activeDoctor.doctorPhoneNo}\n• Code: ${activeDoctor.docCode || activeDoctor.doctorCode}\n\n📅 *Session Details:*\n• Date: ${sessionDate}\n• Start Time: ${sessionStartTimeFormatted}\n• End Time: ${sessionEndTimeFormatted}\n\n📊 *Assessment Summary:*\n• Total Screened: ${sessionStats.screened}\n• At Risk Patients: ${sessionStats.atRisk}`,
      creds,
    );

    // 🔥 WAIT A MOMENT THEN SEND BUTTONS
    setTimeout(async () => {
      const bodyText = `🛑 *Session Complete*\n\nWhat would you like to do next?`;

      const buttons = [
        {
          type: "reply",
          reply: {
            id: "continue_next_patient",
            title: "Next Patient",
          },
        },
        {
          type: "reply",
          reply: {
            id: "new_doctor",
            title: "New Doctor",
          },
        },
        {
          type: "reply",
          reply: {
            id: "logout_session", // 🔥 NEW LOGOUT BUTTON
            title: "Sign Out",
          },
        },
      ];

      const statusId = await sendWhatsAppButtons(
        recipientPhoneNumber,
        bodyText,
        buttons,
        messages,
        statuses,
        creds,
      );

      console.log(
        `✅ Stop camp confirmation buttons sent with session summary`,
      );
      return statusId;
    }, 2000); // 2-second delay
  } catch (error) {
    console.error(
      "❌ Error sending stop camp confirmation with session summary:",
      error,
    );

    // 🔥 FALLBACK: Send simple buttons if session summary fails
    try {
      const bodyText = `🛑 *Stop Camp*\n\nWhat would you like to do next?`;

      const buttons = [
        {
          type: "reply",
          reply: {
            id: "continue_next_patient",
            title: "Next Patient",
          },
        },
        {
          type: "reply",
          reply: {
            id: "new_doctor",
            title: "New Doctor",
          },
        },
      ];

      const statusId = await sendWhatsAppButtons(
        recipientPhoneNumber,
        bodyText,
        buttons,
        messages,
        statuses,
        creds,
      );

      console.log(`✅ Fallback stop camp buttons sent`);
      return statusId;
    } catch (fallbackError) {
      console.error("❌ Error sending fallback buttons:", fallbackError);
    }
  }
};

const handleLogout = async (phoneNumber, messages, statuses, creds = {}) => {
  try {
    const { getModels } = require("../config/multidb");
    const { MrModel, DoctorConsent } = getModels(
      creds.mode === "company" ? "company" : "demo",
    );
    console.log(`🚪 Logout requested for: ${phoneNumber}`);

    // Find MR user
    const mrUser = await MrModel.findOne({ PhoneNo: phoneNumber });

    if (!mrUser) {
      await sendWhatsAppMessage(
        messages,
        statuses,
        `❌ *Error*\n\nUser not found.`,
      );
      return;
    }

    // 🔥 DEACTIVATE SESSION
    if (mrUser.sessionData) {
      mrUser.sessionData.isActive = false;
      mrUser.sessionData.logoutTime = new Date(); // Optional: Track logout time
    }

    // Deactivate any active doctors (safety measure)
    if (Array.isArray(mrUser.DoctorDetails)) {
      mrUser.DoctorDetails.forEach((doctor) => {
        if (doctor.active === true) {
          doctor.active = false;
          doctor.sessionEndTime = new Date();
        }
      });
    }

    // 🔥 DEACTIVATE ALL DOCTOR CONSENTS FOR THIS MR
    try {
      const consentUpdateResult = await DoctorConsent.updateMany(
        {
          mrPhoneNumber: phoneNumber,
          isActive: true,
          consentStatus: "approved",
        },
        {
          isActive: false,
          deactivatedAt: new Date(),
          deactivatedReason: "MR logout",
        },
      );

      console.log(
        `🔒 Deactivated ${consentUpdateResult.modifiedCount} doctor consents for MR: ${phoneNumber}`,
      );

      if (consentUpdateResult.modifiedCount > 0) {
        console.log(`📋 Doctor consents deactivated due to MR logout`);
      }
    } catch (consentError) {
      console.error(`❌ Error deactivating doctor consents:`, consentError);
      // Don't fail the logout process, just log the error
    }

    // Save changes
    await mrUser.save();

    console.log(`✅ User ${phoneNumber} logged out successfully`);

    // 🔥 SEND LOGOUT CONFIRMATION WITH GREY TEXT STYLE
    await sendWhatsAppMessage(
      messages,
      statuses,
      `👋 *Signed Out Successfully*\n\nYou have been signed out of your session.\n\n_If you want to login again, send_ *wazzupgerd*`,
      creds,
    );

    // Clear any flow states
    updateFlowState(phoneNumber, "LOGGED_OUT");
  } catch (error) {
    console.error(`❌ Error handling logout for ${phoneNumber}:`, error);

    await sendWhatsAppMessage(
      messages,
      statuses,
      `❌ *Logout Error*\n\nThere was an error logging you out. Please try again.`,
    );
  }
};

const handleNewDoctorWorkflow = async (
  phoneNumber,
  messages,
  value,
  creds = {},
) => {
  try {
    console.log(`🔄 Processing new doctor workflow for ${phoneNumber}`);
    const { getModels } = require("../config/multidb");
    const { MrModel, DoctorConsent } = getModels(
      creds.mode === "company" ? "company" : "demo",
    );
    const mrUser = await MrModel.findOne({ PhoneNo: phoneNumber });

    if (!mrUser) {
      await sendWhatsAppMessage(
        messages,
        value,
        `❌ *Error*\n\nUser not found. Please send #ASCVD to start again.`,
        creds,
      );
      return;
    }

    // Find active doctor and calculate session stats
    let activeDoctor = null;
    let sessionStats = { screened: 0, atRisk: 0 };

    if (Array.isArray(mrUser.DoctorDetails)) {
      for (let i = 0; i < mrUser.DoctorDetails.length; i++) {
        if (mrUser.DoctorDetails[i].active === true) {
          activeDoctor = mrUser.DoctorDetails[i];

          // 🔥 CALCULATE SESSION STATISTICS
          sessionStats.screened = activeDoctor.data
            ? activeDoctor.data.length
            : 0;
          sessionStats.atRisk = activeDoctor.data
            ? activeDoctor.data.filter((assessment) => {
                // Check if risk score is high (≥20% or riskCategory is HIGH)
                return (
                  assessment.riskScore >= 20 ||
                  assessment.riskCategory === "HIGH"
                );
              }).length
            : 0;

          // 🔥 SET SESSION END TIME
          mrUser.DoctorDetails[i].active = false;
          mrUser.DoctorDetails[i].sessionEndTime = new Date();

          break;
        }
      }
    }

    if (!activeDoctor) {
      await sendWhatsAppMessage(
        messages,
        value,
        `⚠️ *No Active Doctor*\n\nNo active doctor session found.`,
        creds,
      );
      return;
    }

    // 🔥 CALCULATE SESSION DURATION AND FORMAT TIMES
    const startTime =
      activeDoctor.submittedAt || activeDoctor.addedAt || new Date();
    const endTime = new Date();
    const sessionDate = startTime.toLocaleDateString("en-IN");
    const sessionStartTimeFormatted = startTime.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const sessionEndTimeFormatted = endTime.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });

    console.log(`📋 Session ended for doctor: ${activeDoctor.doctorName}`);
    console.log(
      `📊 Session stats - Screened: ${sessionStats.screened}, At Risk: ${sessionStats.atRisk}`,
    );

    // Save the session end
    await mrUser.save();

    try {
      const consentUpdateResult = await DoctorConsent.updateMany(
        { mrPhoneNumber: phoneNumber, isActive: true },
        {
          isActive: false,
          deactivatedAt: new Date(),
          deactivatedReason: "New doctor added",
        },
      );
      console.log(
        `🔒 Deactivated ${consentUpdateResult.modifiedCount} doctor consents for MR: ${phoneNumber}`,
      );
    } catch (consentError) {
      console.error(`❌ Error deactivating doctor consents:`, consentError);
    }

    // 🔥 SEND DETAILED SESSION SUMMARY

    /*
await sendWhatsAppMessage(
  messages,
  value,
  `👨🏻‍⚕️ *Doctor Session Ended*\n\n📋 *Doctor Details:*\n• Name: ${activeDoctor.doctorName}\n• Speciality: ${activeDoctor.doctorSpeciality?.replace(/_/g, ' ').split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ')}\n• Mobile: ${activeDoctor.doctorPhoneNo}\n• Code: ${activeDoctor.doctorCode}\n\n 🗓️ *Session Details:*\n• Date: ${new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}\n• Start Time: ${new Date(activeDoctor.submittedAt).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour12: true })}\n• End Time: ${new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour12: true })}\n\n📊 *Assessment Summary:*\n• Screened: ${sessionStats.screened}\n• At Risk: ${sessionStats.atRisk}`,
creds
);*/
    // Continue with new doctor flow
    setTimeout(async () => {
      await sendDoctorDetailsFlow(phoneNumber, mrUser.MrName, creds);
    }, 3000);
  } catch (error) {
    console.error("❌ Error in new doctor workflow:", error);

    await sendWhatsAppMessage(
      messages,
      value,
      `❌ *Error*\n\nSomething went wrong while ending doctor session. Please try again.`,
    );
  }
};

// 🔥 TRANSACTIONAL MESSAGES ONLY - No promotional content
// 🔥 FUNCTION TO SEND PATIENT PDF USING YOUR APPROVED TEMPLATE
const sendTransactionalPdfToPatient = async (
  patientPhone,
  pdfUrl,
  fileName,
  participantName = "001",
) => {
  // Clean phone number - ensure proper format
  let cleanPhone = patientPhone.replace(/[^\d]/g, "");
  if (cleanPhone.length === 10) {
    cleanPhone = "91" + cleanPhone;
  } else if (!cleanPhone.startsWith("91")) {
    cleanPhone = "91" + cleanPhone;
  }

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: cleanPhone,
        type: "template",
        template: {
          name: "patient_medical_report", // 🔥 Your approved template name
          language: {
            code: "en_US",
          },
          components: [
            {
              type: "header",
              parameters: [
                {
                  type: "document",
                  document: {
                    link: pdfUrl,
                    filename: fileName,
                  },
                },
              ],
            },
            {
              type: "body",
              parameters: [
                {
                  type: "text",
                  text: participantName, // 🔥 This replaces {{1}} in your template
                },
              ],
            },
          ],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    const whatsappMessageId = response.data.messages[0].id;
    console.log(`📤 Flow message sent - ID: ${whatsappMessageId}`);
    const newMessage = {
      timestamp: Math.floor(Date.now() / 1000).toString(),
      body: `AscvdPatientPdf`,
      id: whatsappMessageId,
      userType: "Admin",
      statusId: whatsappMessageId,
      status: "sent",
      messageCategory: null,
      conversationOrigin: null,
      isBillable: null,
      conversationId: null,
      pricingModel: null,
      isFreeMessage: null,
      messageCharge: 0,
      pricingUpdated: false,
    };
    await Whatsapp.findOneAndUpdate(
      { From: cleanPhone },
      {
        $push: { Messages: newMessage, msgCount: newMessage },
        $set: { lastTimeStamp: newMessage.timestamp },
      },
      { upsert: true, new: true },
    );
    console.log(`💾 ascvd pt pdf message saved to database`);
    console.log(`✅ Template message sent to patient: ${cleanPhone}`);
    return { success: true, messageId: response.data.messages[0].id };
  } catch (error) {
    console.error(
      `❌ Error sending template to patient ${cleanPhone}:`,
      error.response?.data || error.message,
    );
    return { success: false, error: error.message };
  }
};

// 🔥 SEND DOCTOR HIGH RISK ALERT VIA TEMPLATE
const sendTransactionalPdfToDoctor = async (
  doctorPhone,
  pdfUrl,
  fileName,
  patientName = "001",
) => {
  // Clean phone number - ensure proper format
  let cleanPhone = doctorPhone.replace(/[^\d]/g, "");
  if (cleanPhone.length === 10) {
    cleanPhone = "91" + cleanPhone;
  } else if (!cleanPhone.startsWith("91")) {
    cleanPhone = "91" + cleanPhone;
  }

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: cleanPhone,
        type: "template",
        template: {
          name: "doctor_high_risk_alert", // 🔥 Your approved template name
          language: {
            code: "en_US", // Same as patient template
          },
          components: [
            {
              type: "header",
              parameters: [
                {
                  type: "document",
                  document: {
                    link: pdfUrl,
                    filename: fileName,
                  },
                },
              ],
            },
            {
              type: "body",
              parameters: [
                {
                  type: "text",
                  text: patientName, // 🔥 This replaces {{1}} in your doctor template
                },
              ],
            },
          ],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
      },
    );
    const whatsappMessageId = response.data.messages[0].id;
    console.log(`📤 Flow message sent - ID: ${whatsappMessageId}`);
    const newMessage = {
      timestamp: Math.floor(Date.now() / 1000).toString(),
      body: `AscvdDoctorPdf`,
      id: whatsappMessageId,
      userType: "Admin",
      statusId: whatsappMessageId,
      status: "sent",
      messageCategory: null,
      conversationOrigin: null,
      isBillable: null,
      conversationId: null,
      pricingModel: null,
      isFreeMessage: null,
      messageCharge: 0,
      pricingUpdated: false,
    };
    await Whatsapp.findOneAndUpdate(
      { From: cleanPhone },
      {
        $push: { Messages: newMessage, msgCount: newMessage },
        $set: { lastTimeStamp: newMessage.timestamp },
      },
      { upsert: true, new: true },
    );
    console.log(`💾 ascvd doc pdf message saved to database`);
    console.log(`✅ Doctor high risk alert sent to: ${cleanPhone}`);
    return { success: true, messageId: response.data.messages[0].id };
  } catch (error) {
    console.error(
      `❌ Error sending doctor alert to ${cleanPhone}:`,
      error.response?.data || error.message,
    );
    return { success: false, error: error.message };
  }
};

// Helper function to determine if risk is high
const isHighRisk = (riskScore) => {
  return riskScore >= 20; // High risk threshold
};

// Helper function to get risk category
const getRiskCategory = (riskScore) => {
  if (riskScore < 5) return "LOW";
  if (riskScore < 7.5) return "BORDERLINE";
  if (riskScore < 20) return "INTERMEDIATE";
  return "HIGH";
};

const getActiveDoctor = (mrUser) => {
  if (!mrUser.DoctorDetails) return null;

  if (Array.isArray(mrUser.DoctorDetails)) {
    return mrUser.DoctorDetails.find((doctor) => doctor.active === true);
  } else {
    return mrUser.DoctorDetails.active === true ? mrUser.DoctorDetails : null;
  }
};
const extractPatientIdFromPdfName = (fileName) => {
  // Example: "ASCVD_Patient_#12345_2024.pdf" -> "#12345"
  const match = fileName.match(/#\d+/);
  return match ? match[0] : null;
};
// Function to get patient ID from multiple sources
const getPatientId = (
  calculationResponse,
  pdfResponse,
  patientPhoneNo = null,
) => {
  // Priority 1: From calculation response
  if (calculationResponse?.data?.participant_id) {
    console.log(
      `👤 Using Patient ID from calculation: ${calculationResponse.data.participant_id}`,
    );
    return calculationResponse.data.participant_id;
  }

  // Priority 2: From PDF filename
  if (pdfResponse?.data?.fileName) {
    const extractedId = extractPatientIdFromPdfName(pdfResponse.data.fileName);
    if (extractedId && extractedId !== "#001") {
      console.log(`👤 Using Patient ID from PDF name: ${extractedId}`);
      return extractedId;
    }
  }

  // Priority 3: From phone number
  if (patientPhoneNo && patientPhoneNo.length >= 10) {
    const phoneBasedId = `#${patientPhoneNo.slice(-4)}`;
    console.log(`👤 Using Patient ID from phone: ${phoneBasedId}`);
    return phoneBasedId;
  }

  // Priority 4: Fallback
  console.log(`👤 Using fallback Patient ID: #001`);
  return "#001";
};

// Add this at the top of your file with other global variables
const storeAssessmentContext = (phoneNumber, assessmentType) => {
  if (!global.assessmentContext) {
    global.assessmentContext = new Map();
  }
  global.assessmentContext.set(phoneNumber, {
    type: assessmentType,
    timestamp: new Date(),
  });
  console.log(
    `📝 Stored assessment context: ${phoneNumber} -> ${assessmentType}`,
  );
};

const getAssessmentContext = (phoneNumber) => {
  if (!global.assessmentContext) {
    return null;
  }
  const context = global.assessmentContext.get(phoneNumber);
  console.log(
    `📖 Retrieved assessment context: ${phoneNumber} -> ${context?.type || "none"}`,
  );
  return context?.type || null;
};

// Session management functions
const createSession = async (phoneNumber, mode) => {
  const { getModels } = require("../config/multidb");
  const { MrModel } = getModels(mode === "company" ? "company" : "demo");

  const loginTime = new Date();
  const expiryTime = new Date(loginTime.getTime() + 24 * 60 * 60 * 1000);

  try {
    // 🔥 FIND FIRST, THEN UPDATE
    const mrUser = await MrModel.findOne({ PhoneNo: phoneNumber });

    if (!mrUser) {
      console.log(`❌ User not found: ${phoneNumber}`);
      return null;
    }

    // 🔥 UPDATE THE OBJECT DIRECTLY
    if (!mrUser.sessionData) {
      mrUser.sessionData = {};
    }

    mrUser.sessionData.loginTime = loginTime;
    mrUser.sessionData.expiryTime = expiryTime;
    mrUser.sessionData.isActive = true;

    // 🔥 SAVE THE DOCUMENT
    const savedUser = await mrUser.save();

    console.log(`✅ Session created for ${phoneNumber}`);
    console.log(`📅 New Login Time: ${loginTime}`);
    console.log(`⏰ New Expiry Time: ${expiryTime}`);
    console.log(`🔄 Saved Session Data:`, savedUser.sessionData);

    return { loginTime, expiryTime };
  } catch (error) {
    console.error("❌ Error creating session:", error);
    return null;
  }
};

const isSessionValid = async (phoneNumber, mode) => {
  const { getModels } = require("../config/multidb");
  const { MrModel } = getModels(mode === "company" ? "company" : "demo");

  const mrUser = await MrModel.findOne({ PhoneNo: phoneNumber });

  if (!mrUser || !mrUser.sessionData || !mrUser.sessionData.isActive) {
    return false;
  }

  const now = new Date();
  const expiryTime = new Date(mrUser.sessionData.expiryTime);

  if (now > expiryTime) {
    // Session expired - deactivate
    await expireSession(phoneNumber);
    return false;
  }

  return true;
};

const expireSession = async (phoneNumber, mode) => {
  const { getModels } = require("../config/multidb");
  const { MrModel } = getModels(mode === "company" ? "company" : "demo");
  const mrUser = await MrModel.findOne({ PhoneNo: phoneNumber });

  if (mrUser) {
    // Deactivate session
    mrUser.sessionData.isActive = false;

    // Deactivate all doctors
    mrUser.DoctorDetails.forEach((doctor) => {
      if (doctor.active === true) {
        doctor.active = false;
      }
    });

    await mrUser.save();
    console.log(
      `❌ Session expired for ${phoneNumber} - All doctors deactivated`,
    );
  }
};

const checkAllExpiredSessions = async (mode) => {
  const { getModels } = require("../config/multidb");
  const { MrModel } = getModels(mode === "company" ? "company" : "demo");
  const now = new Date();

  const expiredUsers = await MrModel.find({
    "sessionData.isActive": true,
    "sessionData.expiryTime": { $lt: now },
  });

  for (const user of expiredUsers) {
    await expireSession(user.PhoneNo, mode);
  }

  console.log(
    `🔄 Checked sessions - Found ${expiredUsers.length} expired sessions`,
  );
};

const requireActiveSession = async (
  phoneNumber,
  messages,
  value,
  creds = {},
) => {
  const sessionValid = await isSessionValid(phoneNumber, creds.mode);

  if (!sessionValid) {
    await sendWhatsAppMessage(
      messages,
      value,
      `⚠️ *Session Expired*\n\nYour session has expired. Please sign in again to continue.`,
    );

    // Send sign-in flow after 2 seconds
    setTimeout(async () => {
      await sendSignInFlow(phoneNumber, "User");
    }, 2000);

    return false;
  }

  return true;
};

//================================COPD Calculations and PDF START ===========================================

const calculateAndSendCopdPdf = async (
  actualFormData,
  mrUser,
  messages,
  from,
  patientPhoneNo = null,
) => {
  try {
    console.log("🫁 Starting COPD calculation and PDF generation...");

    // Prepare data for API call (adapt based on your COPD form fields)
    const calculationData = {
      phone_number: from.slice(2, 12), // Remove country code (91)
      patient_name: mrUser.MrName, // Use MR name from database
      // 🔥 MAP COPD FORM FIELDS TO API FIELDS
      cough: actualFormData.cough,
      phlegm: actualFormData.phlegm,
      chest_tightness: actualFormData.chest_tightness,
      breathlessness: actualFormData.breathlessness,
      activities: actualFormData.activities,
      confidence: actualFormData.confidence,
      sleep: actualFormData.sleep,
      energy: actualFormData.energy,
    };

    console.log("📊 Sending COPD calculation data:", calculationData);

    // Step 1: Calculate COPD Risk
    const calculationResponse = await axios.post(
      "https://risk.assessment2.digilateral.com/api/COPD/calculate",
      calculationData,
      {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 30000, // 30 seconds timeout
      },
    );

    if (calculationResponse.status === 201 && calculationResponse.data.id) {
      console.log(
        "✅ COPD calculation successful, ID:",
        calculationResponse.data.id,
      );
      console.log("Getting COPD Risk Score", calculationResponse.data);

      const riskScore = calculationResponse.data.copd_total_score;
      const riskCategory = getCopdRiskCategory(riskScore); // You'll need this helper function
      const patientId = getPatientId(calculationResponse, null, patientPhoneNo);
      const activeDoctor = getActiveDoctor(mrUser);

      console.log(`📊 COPD Risk Score: ${riskScore} (${riskCategory})`);
      console.log(`👤 Patient ID: ${patientId}`);

      // Step 2: Generate Patient PDF (Always)
      console.log("📄 Generating patient COPD PDF report...");

      const pdfResponse = await axios.get(
        `https://risk.assessment2.digilateral.com/api/COPD/generatePdf?id=${calculationResponse.data.id}&logo=false`,
        {
          timeout: 30000, // 30 seconds for PDF generation
        },
      );

      if (pdfResponse.data && pdfResponse.data.fileName) {
        console.log(
          "✅ Patient COPD PDF generated successfully:",
          pdfResponse.data.fileName,
        );

        const patientPdfUrl = `https://risk.assessment2.digilateral.com/pdfs/${pdfResponse.data.fileName}`;

        // Send patient PDF to MR
        await sendWhatsAppDocument(
          from,
          patientPdfUrl,
          pdfResponse.data.fileName,
          messages,
        );

        // Send patient PDF to patient (if phone provided)
        if (patientPhoneNo && patientPhoneNo.length >= 10) {
          console.log(`📞 Sending COPD PDF to patient: ${patientPhoneNo}`);

          const patientSuccess = await sendTransactionalCopdPdfToPatient(
            // You'll need this function
            patientPhoneNo,
            patientPdfUrl,
            pdfResponse.data.fileName,
            patientId,
          );

          if (patientSuccess.success) {
            await sendWhatsAppMessage(
              messages,
              null,
              `👤 *COPD Participant ${patientId} Notified*\n\nPDF report sent to mobile number: ${patientPhoneNo}`,
            );
          }
        } else {
          console.log(
            "📞 No patient phone provided, skipping COPD patient notification",
          );
        }

        // Step 3: Generate Doctor PDF (Only for High Risk)
        if (isCopdHighRisk(riskScore)) {
          // You'll need this helper function
          if (activeDoctor && activeDoctor.doctorPhoneNo) {
            console.log(
              `🚨 HIGH COPD RISK DETECTED - Generating doctor PDF...`,
            );

            try {
              // 🔥 GENERATE SEPARATE DOCTOR PDF WITH LOGO
              const doctorPdfResponse = await axios.get(
                `https://risk.assessment2.digilateral.com/api/COPD/generatePdf?id=${calculationResponse.data.id}&logo=true`,
                {
                  timeout: 30000, // 30 seconds for doctor PDF generation
                },
              );

              if (doctorPdfResponse.data && doctorPdfResponse.data.fileName) {
                console.log(
                  "✅ Doctor COPD PDF generated successfully:",
                  doctorPdfResponse.data.fileName,
                );

                const doctorPdfUrl = `https://risk.assessment2.digilateral.com/pdfs/${doctorPdfResponse.data.fileName}`;

                // Send doctor PDF via template
                console.log(
                  `🚨 Sending doctor COPD PDF to: ${activeDoctor.doctorPhoneNo}`,
                );

                const doctorSuccess = await sendDoctorCopdHighRiskAlert(
                  // You'll need this function
                  activeDoctor.doctorPhoneNo,
                  doctorPdfUrl,
                  doctorPdfResponse.data.fileName,
                  patientId,
                );

                if (doctorSuccess.success) {
                  await sendWhatsAppMessage(
                    messages,
                    null,
                    `🚨 *Doctor Notified*\n\nCOPD Participant ${patientId} identified at HIGH RISK.\nDoctor PDF sent to Dr. ${activeDoctor.doctorName} on ${activeDoctor.doctorPhoneNo}\n\n`,
                  );
                } else {
                  console.error("❌ Failed to send COPD doctor PDF");
                }
              } else {
                console.error("❌ COPD Doctor PDF generation failed");
              }
            } catch (doctorPdfError) {
              console.error(
                "❌ Error generating COPD doctor PDF:",
                doctorPdfError.message,
              );

              // Fallback: Send patient PDF to doctor if doctor PDF fails
              console.log("🔄 Fallback: Sending patient COPD PDF to doctor...");

              const doctorFallbackSuccess = await sendDoctorCopdHighRiskAlert(
                activeDoctor.doctorPhoneNo,
                patientPdfUrl,
                pdfResponse.data.fileName,
                patientId,
              );

              if (doctorFallbackSuccess.success) {
                /*await sendWhatsAppMessage(
                  messages,
                  null,
                  `🚨 **Doctor Notified (Fallback)**\n\nCOPD Participant ${patientId} identified at HIGH RISK.\nPatient PDF sent to Dr. ${activeDoctor.doctorName}\n\n⚠️ Note: Doctor-specific PDF generation failed, sent patient PDF instead.`
                );*/
              }
            }
          } else {
            console.log("⚠️ No active doctor found for COPD high risk alert");
          }
        } else {
          console.log(
            `✅ Normal COPD risk level (${riskScore}) - no doctor PDF needed`,
          );
        }

        console.log("✅ COPD process completed successfully");

        return {
          success: true,
          calculationId: calculationResponse.data.id,
          patientId: patientId,
          riskScore: riskScore,
          riskCategory: riskCategory,
          pdfFileName: pdfResponse.data.fileName,
          pdfUrl: patientPdfUrl,
          patientNotified: !!patientPhoneNo,
          doctorNotified: isCopdHighRisk(riskScore) && !!activeDoctor,
        };
      } else {
        throw new Error(
          "COPD Patient PDF generation failed - no filename returned",
        );
      }
    } else {
      throw new Error(
        `COPD Calculation failed with status: ${calculationResponse.status}`,
      );
    }
  } catch (error) {
    console.error("❌ COPD calculation/PDF error:", error.message);

    // Send error message to user
    await sendWhatsAppMessage(
      messages,
      null,
      `❌ *COPD Assessment Error*\n\nUnknown error identified.\n Please try again later.`,
    );

    return {
      success: false,
      error: error.message,
      patientId: patientPhoneNo ? `#${patientPhoneNo.slice(-4)}` : "#001",
    };
  }
};

const COPD_IMPACT_TABLE = [
  {
    max: 10,
    category: "low",
    recommendation:
      "Smoking cessation, preventive care, reduced exposure to exacerbation risk factors, LAMA, LABA, and rescue inhalers. ICS can be considered in Group E patients with elevated blood eosinophils.",
  },
  {
    max: 20,
    category: "medium",
    recommendation:
      "Smoking cessation, preventive care, reduced exposure to exacerbation risk factors, LAMA, LABA, and rescue inhalers. ICS can be considered in Group E patients with elevated blood eosinophils. Consider referrals for pulmonary rehab and possible lung transplant evaluation.",
  },
  {
    max: 30,
    category: "high",
    recommendation:
      "Smoking cessation, preventive care, reduced exposure to exacerbation risk factors, LABA, LAMA, and rescue inhalers. ICS can be considered in Group E patients with elevated blood eosinophils. O2 supplementation if appropriate. Consider referrals for pulmonary rehab and possible lung transplant evaluation.",
  },
  {
    max: 40,
    category: "very high",
    recommendation:
      "Smoking cessation, preventive care, reduced exposure to exacerbation risk factors, LABA, LAMA, and rescue inhalers. ICS can be considered in Group E patients with elevated blood eosinophils. O2 supplementation if appropriate. Consider referrals for pulmonary rehab and possible lung transplant evaluation.",
  },
];

const getCopdRiskCategory = (riskScore) => {
  for (const impact of COPD_IMPACT_TABLE) {
    if (riskScore <= impact.max) {
      return impact.category.toUpperCase();
    }
  }
  return "VERY HIGH"; // Fallback for scores > 40
};

const isCopdHighRisk = (riskScore) => {
  const category = getCopdRiskCategory(riskScore);
  return category !== "LOW"; // 🔥 ONLY LOW RISK DOESN'T GO TO DOCTOR
};

const sendTransactionalCopdPdfToPatient = async (
  patientPhone,
  pdfUrl,
  fileName,
  participantName = "#001",
) => {
  // Clean phone number
  let cleanPhone = patientPhone.replace(/[^\d]/g, "");
  if (cleanPhone.length === 10) {
    cleanPhone = "91" + cleanPhone;
  } else if (!cleanPhone.startsWith("91")) {
    cleanPhone = "91" + cleanPhone;
  }

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: cleanPhone,
        type: "template",
        template: {
          name: "copd_assessment_report", // 🔥 You'll need to create this template
          language: {
            code: "en_US",
          },
          components: [
            {
              type: "header",
              parameters: [
                {
                  type: "document",
                  document: {
                    link: pdfUrl,
                    filename: fileName,
                  },
                },
              ],
            },
            {
              type: "body",
              parameters: [
                {
                  type: "text",
                  text: participantName,
                },
              ],
            },
          ],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    const whatsappMessageId = response.data.messages[0].id;
    console.log(`📤 template message sent - ID: ${whatsappMessageId}`);
    const newMessage = {
      timestamp: Math.floor(Date.now() / 1000).toString(),
      body: `Template: Copd_patient_pdf`,
      id: whatsappMessageId,
      userType: "Admin",
      statusId: whatsappMessageId,
      status: "sent",
      messageCategory: null,
      conversationOrigin: null,
      isBillable: null,
      conversationId: null,
      pricingModel: null,
      isFreeMessage: null,
      messageCharge: 0,
      pricingUpdated: false,
    };
    await Whatsapp.findOneAndUpdate(
      { From: cleanPhone },
      {
        $push: { Messages: newMessage, msgCount: newMessage },
        $set: { lastTimeStamp: newMessage.timestamp },
      },
      { upsert: true, new: true },
    );
    console.log(`💾 copd patient pdf template message saved to database`);
    console.log(`✅ COPD template message sent to patient: ${cleanPhone}`);
    return { success: true, messageId: response.data.messages[0].id };
  } catch (error) {
    console.error(
      `❌ Error sending COPD template to patient ${cleanPhone}:`,
      error.response?.data || error.message,
    );
    return { success: false, error: error.message };
  }
};

const sendDoctorCopdHighRiskAlert = async (
  doctorPhone,
  pdfUrl,
  fileName,
  patientName = "#001",
) => {
  // Clean phone number
  let cleanPhone = doctorPhone.replace(/[^\d]/g, "");
  if (cleanPhone.length === 10) {
    cleanPhone = "91" + cleanPhone;
  } else if (!cleanPhone.startsWith("91")) {
    cleanPhone = "91" + cleanPhone;
  }

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: cleanPhone,
        type: "template",
        template: {
          name: "doctor_copd_risk_alert", // 🔥 You'll need to create this template
          language: {
            code: "en_US",
          },
          components: [
            {
              type: "header",
              parameters: [
                {
                  type: "document",
                  document: {
                    link: pdfUrl,
                    filename: fileName,
                  },
                },
              ],
            },
            {
              type: "body",
              parameters: [
                {
                  type: "text",
                  text: patientName,
                },
              ],
            },
          ],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    const whatsappMessageId = response.data.messages[0].id;
    console.log(`📤 template message sent - ID: ${whatsappMessageId}`);
    const newMessage = {
      timestamp: Math.floor(Date.now() / 1000).toString(),
      body: `Template: Copd_doctor_pdf`,
      id: whatsappMessageId,
      userType: "Admin",
      statusId: whatsappMessageId,
      status: "sent",
      messageCategory: null,
      conversationOrigin: null,
      isBillable: null,
      conversationId: null,
      pricingModel: null,
      isFreeMessage: null,
      messageCharge: 0,
      pricingUpdated: false,
    };
    await Whatsapp.findOneAndUpdate(
      { From: cleanPhone },
      {
        $push: { Messages: newMessage, msgCount: newMessage },
        $set: { lastTimeStamp: newMessage.timestamp },
      },
      { upsert: true, new: true },
    );
    console.log(`💾 copd doctor pdf template message saved to database`);

    console.log(`✅ COPD doctor alert sent to: ${cleanPhone}`);
    return { success: true, messageId: response.data.messages[0].id };
  } catch (error) {
    console.error(
      `❌ Error sending COPD doctor alert to ${cleanPhone}:`,
      error.response?.data || error.message,
    );
    return { success: false, error: error.message };
  }
};

//==============================================COPD CALCULATIONS AND PDF END=========================================

//================================GERD Calculations and PDF START ===========================================

const sendTransactionalGerdPdfToPatient = async (
  patientPhone,
  pdfUrl,
  fileName,
  participantName = "001",
  creds = {},
) => {
  const PHONE_ID =
    creds.PHONE_ID || process.env.COMPANY_PHONE_ID || process.env.PHONE_ID;
  const SYSTEMTOKEN =
    creds.SYSTEMTOKEN ||
    process.env.COMPANY_SYSTEMTOKEN ||
    process.env.SYSTEMTOKEN;
  const { getModels } = require("../config/multidb");
  const { Whatsapp } = getModels(creds.mode === "company" ? "company" : "demo");

  // ✅ Template name based on mode
  const templateName =
    creds.mode === "company"
      ? "gerd_assessment_report" // your company template name
      : "gerd_assessment_report";

  // Clean phone number - ensure proper format
  let cleanPhone = patientPhone.replace(/[^\d]/g, "");
  if (cleanPhone.length === 10) {
    cleanPhone = "91" + cleanPhone;
  } else if (!cleanPhone.startsWith("91")) {
    cleanPhone = "91" + cleanPhone;
  }

  console.log(`💾 in patient pdf`);

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: cleanPhone,
        type: "template",
        template: {
          name: templateName, // 🔥 Your approved template name
          language: {
            code: "en_US",
          },
          components: [
            {
              type: "header",
              parameters: [
                {
                  type: "document",
                  document: {
                    link: pdfUrl,
                    filename: fileName,
                  },
                },
              ],
            },
            {
              type: "body",
              parameters: [
                {
                  type: "text",
                  text: participantName, // 🔥 This replaces {{1}} in your template
                },
              ],
            },
          ],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${SYSTEMTOKEN}`,
          "Content-Type": "application/json",
        },
      },
    );

    const whatsappMessageId = response.data.messages[0].id;
    console.log(`📤 template message sent - ID: ${whatsappMessageId}`);
    const newMessage = {
      timestamp: Math.floor(Date.now() / 1000).toString(),
      body: `Template: gerd_fssg_patient_pdf`,
      id: whatsappMessageId,
      userType: "Admin",
      statusId: whatsappMessageId,
      status: "sent",
      messageCategory: null,
      conversationOrigin: null,
      isBillable: null,
      conversationId: null,
      pricingModel: null,
      isFreeMessage: null,
      messageCharge: 0,
      pricingUpdated: false,
    };
    await Whatsapp.findOneAndUpdate(
      { From: cleanPhone },
      {
        $push: { Messages: newMessage, msgCount: newMessage },
        $set: { lastTimeStamp: newMessage.timestamp },
      },
      { upsert: true, new: true },
    );
    console.log(`💾 gerdfssg doctor pdf template message saved to database`);

    console.log(`✅ (GERD)Template message sent to patient: ${cleanPhone}`);
    return { success: true, messageId: response.data.messages[0].id };
  } catch (error) {
    console.error(
      `❌ Error sending template(GERD) to patient ${cleanPhone}:`,
      error.response?.data || error.message,
    );
    return { success: false, error: error.message };
  }
};

const sendTransactionalGerdPdfToDoctor = async (
  doctorPhone,
  pdfUrl,
  fileName,
  patientName = "001",
  creds = {},
) => {
  const PHONE_ID =
    creds.PHONE_ID || process.env.COMPANY_PHONE_ID || process.env.PHONE_ID;
  const SYSTEMTOKEN =
    creds.SYSTEMTOKEN ||
    process.env.COMPANY_SYSTEMTOKEN ||
    process.env.SYSTEMTOKEN;
  const { getModels } = require("../config/multidb");
  const { Whatsapp } = getModels(creds.mode === "company" ? "company" : "demo");

  // ✅ Template name based on mode
  const templateName =
    creds.mode === "company"
      ? "doctor_gerd_risk_assessment" // your company template name
      : "doctor_gerd_high_risk_assessment";

  // Clean phone number - ensure proper format
  let cleanPhone = doctorPhone.replace(/[^\d]/g, "");
  if (cleanPhone.length === 10) {
    cleanPhone = "91" + cleanPhone;
  } else if (!cleanPhone.startsWith("91")) {
    cleanPhone = "91" + cleanPhone;
  }

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: cleanPhone,
        type: "template",
        template: {
          name: templateName, // 🔥 Your approved template name
          language: {
            code: "en_US", // Same as patient template
          },
          components: [
            {
              type: "header",
              parameters: [
                {
                  type: "document",
                  document: {
                    link: pdfUrl,
                    filename: fileName,
                  },
                },
              ],
            },
            {
              type: "body",
              parameters: [
                {
                  type: "text",
                  text: patientName, // 🔥 This replaces {{1}} in your doctor template
                },

                {
                  type: "text",
                  text: "Aristo Pharmaceuticals Pvt Ltd", // {{2}}
                },
              ],
            },
          ],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${SYSTEMTOKEN}`,
          "Content-Type": "application/json",
        },
      },
    );

    const whatsappMessageId = response.data.messages[0].id;
    console.log(`📤 template message sent - ID: ${whatsappMessageId}`);
    const newMessage = {
      timestamp: Math.floor(Date.now() / 1000).toString(),
      body: `Template: gerd_fssg_doctor_pdf`,
      id: whatsappMessageId,
      userType: "Admin",
      statusId: whatsappMessageId,
      status: "sent",
      messageCategory: null,
      conversationOrigin: null,
      isBillable: null,
      conversationId: null,
      pricingModel: null,
      isFreeMessage: null,
      messageCharge: 0,
      pricingUpdated: false,
    };
    await Whatsapp.findOneAndUpdate(
      { From: cleanPhone },
      {
        $push: { Messages: newMessage, msgCount: newMessage },
        $set: { lastTimeStamp: newMessage.timestamp },
      },
      { upsert: true, new: true },
    );
    console.log(`💾 gerdfssg doctor pdf template message saved to database`);

    console.log(`✅ Doctor high risk alert(GERD) sent to: ${cleanPhone}`);
    return { success: true, messageId: response.data.messages[0].id };
  } catch (error) {
    console.error(
      `❌ Error sending doctor alert(GERD) to ${cleanPhone}:`,
      error.response?.data || error.message,
    );
    return { success: false, error: error.message };
  }
};

const calculateAndSendGerdPdf = async (
  actualFormData,
  mrUser,
  messages,
  from,
  patientPhoneNo = null,
  creds = {},
) => {
  try {
    console.log("🧮 Starting GERD calculation and PDF generation...");

    // Prepare data for API call (map GERD form fields)
    const calculationData = {
      phone_number: from.slice(2, 12), // remove +91
      patient_name: mrUser.MrName,
      age: Number(actualFormData.age),
      bmi: Number(actualFormData.bmi),
      smoking_status: actualFormData.smoking_status,
      alcohol_score: Number(actualFormData.alcohol_score),
      diet_score: Number(actualFormData.diet_score),
      stress_score: Number(actualFormData.stress_score),
      sleep_score: Number(actualFormData.sleep_score),
    };

    console.log("📊 Sending GERD calculation data:", calculationData);

    // Step 1: Call GERD Calculation API
    const calculationResponse = await axios.post(
      "https://risk.assessment2.digilateral.com/api/GERDRiskAssessment/calculate",
      calculationData,
      {
        headers: { "Content-Type": "application/json" },
        timeout: 30000,
      },
    );

    if (calculationResponse.status === 201 && calculationResponse.data.id) {
      console.log(
        "✅ GERD calculation successful, ID:",
        calculationResponse.data.id,
      );

      const gerdPercent = Number(calculationResponse.data.gerd_risk_percent);
      const gerdCategory = getGerdRiskCategory(gerdPercent);
      const patientId = getPatientId(calculationResponse, null, patientPhoneNo);
      const activeDoctor = getActiveDoctor(mrUser);

      console.log(`📊 GERD Risk: ${gerdPercent}% (${gerdCategory})`);
      console.log(`👤 Patient ID: ${patientId}`);

      // Step 2: Generate Patient PDF (Always)
      console.log("📄 Generating GERD patient PDF report...");
      const pdfResponse = await axios.get(
        `https://risk.assessment2.digilateral.com/api/GERDRiskAssessment/generatePdf?id=${calculationResponse.data.id}&logo=false`,
        { timeout: 30000 },
      );

      if (pdfResponse.data && pdfResponse.data.fileName) {
        console.log(
          "✅ GERD patient PDF generated:",
          pdfResponse.data.fileName,
        );

        const patientPdfUrl = `https://risk.assessment2.digilateral.com/pdfs/${pdfResponse.data.fileName}`;

        // Send patient PDF to MR
        await sendWhatsAppDocument(
          from,
          patientPdfUrl,
          pdfResponse.data.fileName,
          messages,
        );

        // Send patient PDF to patient (if number available)
        if (patientPhoneNo && patientPhoneNo.length >= 10) {
          console.log(`📞 Sending GERD PDF to patient: ${patientPhoneNo}`);

          const patientSuccess = await sendTransactionalGerdPdfToPatient(
            patientPhoneNo,
            patientPdfUrl,
            pdfResponse.data.fileName,
            patientId,
            creds,
          );

          if (patientSuccess.success) {
            await sendWhatsAppMessage(
              messages,
              null,
              `📤 *GERD Participant ${patientId} Notified*\n\nReport sent to: ${patientPhoneNo}`,
              creds,
            );
          }
        } else {
          console.log(
            "📞 No patient phone provided, skipping GERD patient notification",
          );
        }

        // Step 3: Generate Doctor PDF (Only for High Risk ≥ 50%)
        if (gerdPercent >= 50) {
          if (activeDoctor && activeDoctor.doctorPhoneNo) {
            console.log(
              `🚨 HIGH GERD RISK DETECTED - Generating doctor PDF...`,
            );

            try {
              const doctorPdfResponse = await axios.get(
                `https://risk.assessment2.digilateral.com/api/GERDRiskAssessment/generatePdf?id=${calculationResponse.data.id}&logo=true`,
                { timeout: 30000 },
              );

              if (doctorPdfResponse.data && doctorPdfResponse.data.fileName) {
                console.log(
                  "✅ GERD doctor PDF generated:",
                  doctorPdfResponse.data.fileName,
                );

                const doctorPdfUrl = `https://risk.assessment2.digilateral.com/pdfs/${doctorPdfResponse.data.fileName}`;

                const doctorSuccess = await sendTransactionalGerdPdfToDoctor(
                  activeDoctor.doctorPhoneNo,
                  doctorPdfUrl,
                  doctorPdfResponse.data.fileName,
                  patientId,
                  creds,
                );

                if (doctorSuccess.success) {
                  await sendWhatsAppMessage(
                    messages,
                    null,
                    `🚨 *Doctor Notified*\n\nGERD Participant ${patientId} identified as HIGH RISK.\nDoctor PDF sent to Dr. ${activeDoctor.doctorName} (${activeDoctor.doctorPhoneNo})`,
                    creds,
                  );
                }
              } else {
                throw new Error("GERD doctor PDF generation failed");
              }
            } catch (err) {
              console.error(
                "❌ Error generating GERD doctor PDF:",
                err.message,
              );

              // Fallback: Send patient PDF to doctor
              if (activeDoctor && activeDoctor.doctorPhoneNo) {
                console.log(
                  "🔄 Fallback: Sending GERD patient PDF to doctor...",
                );

                await sendTransactionalGerdPdfToDoctor(
                  activeDoctor.doctorPhoneNo,
                  patientPdfUrl,
                  pdfResponse.data.fileName,
                  patientId,
                  creds,
                );

                /*await sendWhatsAppMessage(
                  messages,
                  null,
                  `🚨 **Doctor Notified (Fallback)**\n\nGERD Participant ${patientId} identified at HIGH RISK.\n⚠️ Doctor-specific PDF failed, sent patient PDF instead.`
                );*/
              }
            }
          } else {
            console.log("⚠️ No active doctor found for GERD high risk alert");
          }
        } else {
          console.log(
            `✅ GERD risk normal (${gerdPercent}%) - no doctor PDF needed`,
          );
        }

        console.log("✅ GERD process completed successfully");
        return {
          success: true,
          calculationId: calculationResponse.data.id,
          patientId: patientId,
          riskScore: gerdPercent,
          riskCategory: gerdCategory,
          pdfFileName: pdfResponse.data.fileName,
          pdfUrl: patientPdfUrl,
          patientNotified: !!patientPhoneNo,
          doctorNotified: gerdPercent >= 50 && !!activeDoctor,
        };
      } else {
        throw new Error("GERD PDF generation failed - no filename returned");
      }
    } else {
      throw new Error(
        `GERD calculation failed, status: ${calculationResponse.status}`,
      );
    }
  } catch (error) {
    console.error("❌ GERD calculation/PDF error:", error.message);

    await sendWhatsAppMessage(
      messages,
      null,
      `❌ **GERD Assessment Error**\n\nPlease try again later.`,
    );

    return {
      success: false,
      error: error.message,
      patientId: patientPhoneNo ? `#${patientPhoneNo.slice(-4)}` : "#001",
    };
  }
};

// GERD Risk Category Helper
function getGerdRiskCategory(percent) {
  if (percent < 20) return "Low";
  if (percent < 50) return "Medium";
  return "High";
}

//==============================================GERD CALCULATIONS AND PDF END=========================================

//==============================================GERD FSSG CALCULATIONS AND PDF START ==================================

const calculateAndSendGerdFssgPdf = async (
  actualFormData,
  mrUser,
  messages,
  from,
  patientPhoneNo = null,
  creds = {},
) => {
  try {
    console.log("🧮 Starting GERD-FSSG calculation and PDF generation...");

    // Step 1️⃣ Prepare request data
    const calculationData = {
      phone_number: from.slice(2, 12),
      q1_heartburn: Number(actualFormData.q1_heartburn),
      q2_bloated_stomach: Number(actualFormData.q2_bloated_stomach),
      q3_heavy_after_meals: Number(actualFormData.q3_heavy_after_meals),
      q4_rub_chest_hand: Number(actualFormData.q4_rub_chest_hand),
      q5_sick_after_meals: Number(actualFormData.q5_sick_after_meals),
      q6_heartburn_after_meals: Number(actualFormData.q6_heartburn_after_meals),
      q7_burning_throat_sensation: Number(
        actualFormData.q7_burning_throat_sensation,
      ),
      q8_full_while_eating: Number(actualFormData.q8_full_while_eating),
      q9_things_stuck_swallow: Number(actualFormData.q9_things_stuck_swallow),
      q10_bitter_liquid_throat: Number(actualFormData.q10_bitter_liquid_throat),
      q11_burp_a_lot: Number(actualFormData.q11_burp_a_lot),
      q12_heartburn_lean_over: Number(actualFormData.q12_heartburn_lean_over),
    };

    console.log("📊 Sending FSSG calculation data:", calculationData);

    // Step 2️⃣ Call FSSG Calculation API
    const calculationResponse = await axios.post(
      "https://risk.assessment1.digilateral.com/api/gerd-fssg/calculate-gerd-fssg",
      calculationData,
      {
        headers: { "Content-Type": "application/json" },
        timeout: 30000,
      },
    );

    if (calculationResponse.status === 200 && calculationResponse.data.ok) {
      console.log("✅ FSSG calculation successful:", calculationResponse.data);

      const { id, participant_id, scores } = calculationResponse.data;
      const { total_score, reflux_score, dysmotility_score, risk_status } =
        scores;

      const patientId =
        participant_id || getPatientId(null, null, patientPhoneNo);
      const activeDoctor = getActiveDoctor(mrUser);

      console.log(`📊 FSSG Total Score: ${total_score}`);
      console.log(`🩺 Risk Status: ${risk_status}`);
      console.log(`👤 Participant ID: ${patientId}`);

      // Step 3️⃣ Generate Patient PDF (Always)
      console.log("📄 Generating FSSG patient PDF report...");
      const pdfResponse = await axios.get(
        `https://risk.assessment1.digilateral.com/api/gerd-fssg/generatePdf?id=${id}&doctorName=${encodeURIComponent(activeDoctor?.doctorName || "")}&doctorSpecialty=${encodeURIComponent(activeDoctor?.doctorSpeciality || "")}`,
        { timeout: 30000 },
      );

      if (pdfResponse.data && pdfResponse.data.fileName) {
        console.log(
          "✅ FSSG patient PDF generated:",
          pdfResponse.data.fileName,
        );

        const patientPdfUrl = `https://risk.assessment1.digilateral.com/pdfs/${pdfResponse.data.fileName}`;

        // Send patient PDF to MR
        await sendWhatsAppDocument(
          from,
          patientPdfUrl,
          pdfResponse.data.fileName,
          messages,
          creds,
        );

        // Send patient PDF to patient (if available)
        if (patientPhoneNo && patientPhoneNo.length >= 10) {
          console.log(`📞 Sending FSSG PDF to patient: ${patientPhoneNo}`);

          const patientSuccess = await sendTransactionalGerdPdfToPatient(
            patientPhoneNo,
            patientPdfUrl,
            pdfResponse.data.fileName,
            patientId,
            creds,
          );

          if (patientSuccess.success) {
            await sendWhatsAppMessage(
              messages,
              null,
              `👤 *FSSG Participant ${patientId} Notified*\n\nReport sent to: ${patientPhoneNo}`,
              creds,
            );
          }
        } else {
          console.log("📞 No patient phone provided, skipping notification");
        }

        // Step 4️⃣ Generate Doctor PDF if Positive (risk_status = positive_for_gerd)
        if (risk_status === "positive_for_gerd") {
          if (activeDoctor && activeDoctor.doctorPhoneNo) {
            console.log(`🚨 Positive FSSG detected - Generating doctor PDF...`);

            try {
              const doctorPdfResponse = await axios.get(
                `https://risk.assessment1.digilateral.com/api/gerd-fssg/generateDocPdf?id=${id}&doctorName=${encodeURIComponent(activeDoctor?.doctorName || "")}&doctorSpecialty=${encodeURIComponent(activeDoctor?.doctorSpeciality || "")}`,
                { timeout: 30000 },
              );

              if (doctorPdfResponse.data && doctorPdfResponse.data.fileName) {
                console.log(
                  "✅ FSSG doctor PDF generated:",
                  doctorPdfResponse.data.fileName,
                );

                const doctorPdfUrl = `https://risk.assessment1.digilateral.com/pdfs/${doctorPdfResponse.data.fileName}`;

                const doctorSuccess = await sendTransactionalGerdPdfToDoctor(
                  activeDoctor.doctorPhoneNo,
                  doctorPdfUrl,
                  doctorPdfResponse.data.fileName,
                  patientId,
                  creds,
                );

                if (doctorSuccess.success) {
                  await sendWhatsAppMessage(
                    messages,
                    null,
                    `🚨 *Doctor Notified*\n\nFSSG Participant ${patientId} identified as POSITIVE.\nDoctor PDF sent to Dr. ${activeDoctor.doctorName} (${activeDoctor.doctorPhoneNo})`,
                    creds,
                  );
                }
              } else {
                throw new Error("FSSG doctor PDF generation failed");
              }
            } catch (err) {
              console.error(
                "❌ Error generating FSSG doctor PDF:",
                err.message,
              );

              // Fallback: Send patient PDF to doctor
              console.log("🔄 Fallback: Sending FSSG patient PDF to doctor...");
              await sendTransactionalGerdPdfToDoctor(
                activeDoctor.doctorPhoneNo,
                patientPdfUrl,
                pdfResponse.data.fileName,
                patientId,
                creds,
              );

              /*await sendWhatsAppMessage(
                messages,
                null,
                `🚨 *Doctor Notified (Fallback)*\n\nFSSG Participant ${patientId} identified as POSITIVE.\n⚠️ Doctor-specific PDF failed, sent patient PDF instead.`
              );*/
            }
          } else {
            console.log("⚠️ No active doctor found for positive FSSG alert");
          }
        } else {
          console.log(`✅ FSSG normal result - no doctor PDF needed`);
        }

        console.log("✅ FSSG process completed successfully");
        return {
          success: true,
          id,
          patientId,
          risk_status,
          total_score,
          reflux_score,
          dysmotility_score,
          pdfFileName: pdfResponse.data.fileName,
          pdfUrl: patientPdfUrl,
          patientNotified: !!patientPhoneNo,
          doctorNotified: risk_status === "positive_for_gerd" && !!activeDoctor,
        };
      } else {
        throw new Error("FSSG PDF generation failed - no filename returned");
      }
    } else {
      throw new Error(
        `FSSG calculation failed, status: ${calculationResponse.status}`,
      );
    }
  } catch (error) {
    console.error("❌ FSSG calculation/PDF error:", error.message);

    await sendWhatsAppMessage(
      messages,
      null,
      `❌ **FSSG Assessment Error**\n\nPlease try again later.`,
    );

    return {
      success: false,
      error: error.message,
      patientId: patientPhoneNo ? `#${patientPhoneNo.slice(-4)}` : "#001",
    };
  }
};

//==============================================GERD FSSG CALCULATIONS AND PDF END ====================================

//==============================================OSDI CALCULATIONS AND PDF START ==================================

const sendTransactionalOsdiPdfToPatient = async (
  patientPhone,
  pdfUrl,
  fileName,
  participantName = "001",
) => {
  // Clean phone number - ensure proper format
  let cleanPhone = patientPhone.replace(/[^\d]/g, "");
  if (cleanPhone.length === 10) {
    cleanPhone = "91" + cleanPhone;
  } else if (!cleanPhone.startsWith("91")) {
    cleanPhone = "91" + cleanPhone;
  }

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: cleanPhone,
        type: "template",
        template: {
          name: "osdi_assessment_report ", // 🔥 Your approved template name
          language: {
            code: "en_US",
          },
          components: [
            {
              type: "header",
              parameters: [
                {
                  type: "document",
                  document: {
                    link: pdfUrl,
                    filename: fileName,
                  },
                },
              ],
            },
            {
              type: "body",
              parameters: [
                {
                  type: "text",
                  text: participantName, // 🔥 This replaces {{1}} in your template
                },
              ],
            },
          ],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    console.log(`✅ Template message sent to patient: ${cleanPhone}`);
    return { success: true, messageId: response.data.messages[0].id };
  } catch (error) {
    console.error(
      `❌ Error sending template to patient ${cleanPhone}:`,
      error.response?.data || error.message,
    );
    return { success: false, error: error.message };
  }
};

// 🔥 SEND DOCTOR HIGH RISK ALERT VIA TEMPLATE
const sendDoctorOsdiHighSeverityAlert = async (
  doctorPhone,
  pdfUrl,
  fileName,
  patientName = "001",
) => {
  // Clean phone number - ensure proper format
  let cleanPhone = doctorPhone.replace(/[^\d]/g, "");
  if (cleanPhone.length === 10) {
    cleanPhone = "91" + cleanPhone;
  } else if (!cleanPhone.startsWith("91")) {
    cleanPhone = "91" + cleanPhone;
  }

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: cleanPhone,
        type: "template",
        template: {
          name: "doctor_osdi_high_risk_alert", // 🔥 Your approved template name
          language: {
            code: "en_US", // Same as patient template
          },
          components: [
            {
              type: "header",
              parameters: [
                {
                  type: "document",
                  document: {
                    link: pdfUrl,
                    filename: fileName,
                  },
                },
              ],
            },
            {
              type: "body",
              parameters: [
                {
                  type: "text",
                  text: patientName, // 🔥 This replaces {{1}} in your doctor template
                },
              ],
            },
          ],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    console.log(`✅ Doctor high risk alert sent to: ${cleanPhone}`);
    return { success: true, messageId: response.data.messages[0].id };
  } catch (error) {
    console.error(
      `❌ Error sending doctor alert to ${cleanPhone}:`,
      error.response?.data || error.message,
    );
    return { success: false, error: error.message };
  }
};

const calculateAndSendOsdiPdf = async (
  actualFormData,
  mrUser,
  messages,
  from,
  patientPhoneNo = null,
) => {
  try {
    console.log("👁️ Starting OSDI calculation and PDF generation...");

    // Prepare data for API call
    const calculationData = {
      phone_number: from.slice(2, 12), // Remove country code (91)
      // Individual OSDI scores (0-4)
      light_sensitivity: Number(
        actualFormData.light_sensitivity || actualFormData.q1_light_sensitivity,
      ),
      gritty_eyes: Number(
        actualFormData.gritty_eyes || actualFormData.q2_gritty_eyes,
      ),
      painful_eyes: Number(
        actualFormData.painful_eyes || actualFormData.q3_painful_eyes,
      ),
      blurred_vision: Number(
        actualFormData.blurred_vision || actualFormData.q4_blurred_vision,
      ),
      poor_vision: Number(
        actualFormData.poor_vision || actualFormData.q5_poor_vision,
      ),
      reading_problems: Number(
        actualFormData.reading_problems || actualFormData.q6_reading,
      ),
      night_driving_problems: Number(
        actualFormData.night_driving_problems ||
          actualFormData.q7_driving_night,
      ),
      computer_problems: Number(
        actualFormData.computer_problems || actualFormData.q8_computer,
      ),
      tv_problems: Number(
        actualFormData.tv_problems || actualFormData.q9_watching_tv,
      ),
      windy_conditions: Number(
        actualFormData.windy_conditions || actualFormData.q10_windy,
      ),
      low_humidity: Number(
        actualFormData.low_humidity || actualFormData.q11_low_humidity,
      ),
      air_conditioning: Number(
        actualFormData.air_conditioning || actualFormData.q12_air_conditioned,
      ),
    };

    console.log("📊 Sending OSDI calculation data:", calculationData);

    // Step 1: Calculate OSDI Score
    const calculationResponse = await axios.post(
      "https://risk.assessment2.digilateral.com/api/OSDI/calculate",
      calculationData,
      {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 30000, // 30 seconds timeout
      },
    );

    console.log("OSDI CALCULATION RESPONSEEE", calculationResponse);
    if (calculationResponse.status === 201 && calculationResponse.data.id) {
      console.log(
        "✅ OSDI calculation successful, ID:",
        calculationResponse.data.id,
      );
      console.log("Getting OSDI Score", calculationResponse.data);

      const osdiScore = calculationResponse.data.osdi_overall_score;
      const osdiCategory = getOsdiSeverityCategory(osdiScore);
      const patientId = getPatientId(calculationResponse, null, patientPhoneNo);
      const activeDoctor = getActiveDoctor(mrUser);

      console.log(`📊 OSDI Score: ${osdiScore} (${osdiCategory})`);
      console.log(`👤 Patient ID: ${patientId}`);

      // Step 2: Generate Patient PDF (Always)
      console.log("📄 Generating patient OSDI PDF report...");

      const pdfResponse = await axios.get(
        `https://risk.assessment2.digilateral.com/api/OSDI/generatePdf?id=${calculationResponse.data.id}`,
        {
          timeout: 30000, // 30 seconds for PDF generation
        },
      );

      if (pdfResponse.data && pdfResponse.data.fileName) {
        console.log(
          "✅ Patient OSDI PDF generated successfully:",
          pdfResponse.data.fileName,
        );

        const patientPdfUrl = `https://risk.assessment2.digilateral.com/pdfs/${pdfResponse.data.fileName}`;

        // Send patient PDF to MR
        await sendWhatsAppDocument(
          from,
          patientPdfUrl,
          pdfResponse.data.fileName,
          messages,
        );

        // Send patient PDF to patient (if phone provided)
        if (patientPhoneNo && patientPhoneNo.length >= 10) {
          console.log(`📞 Sending OSDI PDF to patient: ${patientPhoneNo}`);

          const patientSuccess = await sendTransactionalOsdiPdfToPatient(
            patientPhoneNo,
            patientPdfUrl,
            pdfResponse.data.fileName,
            patientId,
          );

          if (patientSuccess.success) {
            await sendWhatsAppMessage(
              messages,
              null,
              `👤 *OSDI Participant ${patientId} Notified*\n\nPDF report sent to mobile number: ${patientPhoneNo}`,
            );
          }
        } else {
          console.log(
            "📞 No patient phone provided, skipping OSDI patient notification",
          );
        }

        // Step 3: Generate Doctor PDF (Only for Moderate to Severe Dry Eye)
        if (isOsdiHighSeverity(osdiScore)) {
          if (activeDoctor && activeDoctor.doctorPhoneNo) {
            console.log(
              `🚨 HIGH OSDI SEVERITY DETECTED - Generating doctor PDF...`,
            );

            try {
              // 🔥 GENERATE SEPARATE DOCTOR PDF WITH LOGO
              const doctorPdfResponse = await axios.get(
                `https://risk.assessment2.digilateral.com/api/OSDI/generateDocPdf?id=${calculationResponse.data.id}`,
                {
                  timeout: 30000, // 30 seconds for doctor PDF generation
                },
              );

              if (doctorPdfResponse.data && doctorPdfResponse.data.fileName) {
                console.log(
                  "✅ Doctor OSDI PDF generated successfully:",
                  doctorPdfResponse.data.fileName,
                );

                const doctorPdfUrl = `https://risk.assessment2.digilateral.com/pdfs/${doctorPdfResponse.data.fileName}`;

                // Send doctor PDF via template
                console.log(
                  `🚨 Sending doctor OSDI PDF to: ${activeDoctor.doctorPhoneNo}`,
                );

                const doctorSuccess = await sendDoctorOsdiHighSeverityAlert(
                  activeDoctor.doctorPhoneNo,
                  doctorPdfUrl,
                  doctorPdfResponse.data.fileName,
                  patientId,
                );

                if (doctorSuccess.success) {
                  /*await sendWhatsAppMessage(
                    messages,
                    null,
                    `🚨 **Doctor Notified**\n\nOSDI Participant ${patientId} identified with HIGH SEVERITY.\nDoctor PDF sent to Dr. ${activeDoctor.doctorName} on ${activeDoctor.doctorPhoneNo}\n\n📋 Patient PDF: ${pdfResponse.data.fileName}\n📋 Doctor PDF: ${doctorPdfResponse.data.fileName}`
                  );*/
                } else {
                  console.error("❌ Failed to send OSDI doctor PDF");
                }
              } else {
                console.error("❌ OSDI Doctor PDF generation failed");
              }
            } catch (doctorPdfError) {
              console.error(
                "❌ Error generating OSDI doctor PDF:",
                doctorPdfError.message,
              );

              // Fallback: Send patient PDF to doctor if doctor PDF fails
              console.log("🔄 Fallback: Sending patient OSDI PDF to doctor...");

              const doctorFallbackSuccess =
                await sendDoctorOsdiHighSeverityAlert(
                  activeDoctor.doctorPhoneNo,
                  patientPdfUrl,
                  pdfResponse.data.fileName,
                  patientId,
                );

              if (doctorFallbackSuccess.success) {
                /*await sendWhatsAppMessage(
                  messages,
                  null,
                  `🚨 **Doctor Notified (Fallback)**\n\nOSDI Participant ${patientId} identified with HIGH SEVERITY.\nPatient PDF sent to Dr. ${activeDoctor.doctorName}\n\n⚠️ Note: Doctor-specific PDF generation failed, sent patient PDF instead.`
                );*/
              }
            }
          } else {
            console.log(
              "⚠️ No active doctor found for OSDI high severity alert",
            );
          }
        } else {
          console.log(
            `✅ Normal OSDI severity level (${osdiScore}) - no doctor PDF needed`,
          );
        }

        console.log("✅ OSDI process completed successfully");

        return {
          success: true,
          calculationId: calculationResponse.data.id,
          patientId: patientId,
          osdiScore: osdiScore,
          osdiCategory: osdiCategory,
          pdfFileName: pdfResponse.data.fileName,
          pdfUrl: patientPdfUrl,
          patientNotified: !!patientPhoneNo,
          doctorNotified: isOsdiHighSeverity(osdiScore) && !!activeDoctor,
        };
      } else {
        throw new Error(
          "OSDI Patient PDF generation failed - no filename returned",
        );
      }
    } else {
      throw new Error(
        `OSDI Calculation failed with status: ${calculationResponse.status}`,
      );
    }
  } catch (error) {
    console.error("❌ OSDI calculation/PDF error:", error.message);

    // Send error message to user
    await sendWhatsAppMessage(
      messages,
      null,
      `❌ **OSDI Assessment Error**\n\nUnknown error identified.\n Please try again later.`,
    );

    return {
      success: false,
      error: error.message,
      patientId: patientPhoneNo ? `#${patientPhoneNo.slice(-4)}` : "#001",
    };
  }
};

// OSDI Severity Categories
const OSDI_SEVERITY_TABLE = [
  {
    min: 0,
    max: 12,
    category: "normal",
    description: "Normal ocular surface",
  },
  {
    min: 13,
    max: 22,
    category: "mild",
    description: "Mild dry eye disease",
  },
  {
    min: 23,
    max: 32,
    category: "moderate",
    description: "Moderate dry eye disease",
  },
  {
    min: 33,
    max: 100,
    category: "severe",
    description: "Severe dry eye disease",
  },
];

const getOsdiSeverityCategory = (osdiScore) => {
  for (const severity of OSDI_SEVERITY_TABLE) {
    if (osdiScore >= severity.min && osdiScore <= severity.max) {
      return severity.category.toUpperCase();
    }
  }
  return "UNKNOWN"; // Fallback for scores outside range
};

const isOsdiHighSeverity = (osdiScore) => {
  const category = getOsdiSeverityCategory(osdiScore);
  return category === "MODERATE" || category === "SEVERE"; // 🔥 MODERATE AND SEVERE GO TO DOCTOR
};

//==============================================OSDI CALCULATIONS AND PDF END ====================================

//==============================================BFI CALCULATIONS AND PDF START ==================================

const sendTransactionalBfiPdfToPatient = async (
  patientPhone,
  pdfUrl,
  fileName,
  participantName = "001",
) => {
  // Clean phone number - ensure proper format
  let cleanPhone = patientPhone.replace(/[^\d]/g, "");
  if (cleanPhone.length === 10) {
    cleanPhone = "91" + cleanPhone;
  } else if (!cleanPhone.startsWith("91")) {
    cleanPhone = "91" + cleanPhone;
  }

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: cleanPhone,
        type: "template",
        template: {
          name: "bfi_assessment_report", // 🔥 Your approved template name
          language: {
            code: "en_US",
          },
          components: [
            {
              type: "header",
              parameters: [
                {
                  type: "document",
                  document: {
                    link: pdfUrl,
                    filename: fileName,
                  },
                },
              ],
            },
            {
              type: "body",
              parameters: [
                {
                  type: "text",
                  text: participantName, // 🔥 This replaces {{1}} in your template
                },
              ],
            },
          ],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    console.log(`✅ Template message sent to patient: ${cleanPhone}`);
    return { success: true, messageId: response.data.messages[0].id };
  } catch (error) {
    console.error(
      `❌ Error sending template to patient ${cleanPhone}:`,
      error.response?.data || error.message,
    );
    return { success: false, error: error.message };
  }
};

// 🔥 SEND DOCTOR HIGH RISK ALERT VIA TEMPLATE
const sendDoctorBfiHighSeverityAlert = async (
  doctorPhone,
  pdfUrl,
  fileName,
  patientName = "001",
) => {
  // Clean phone number - ensure proper format
  let cleanPhone = doctorPhone.replace(/[^\d]/g, "");
  if (cleanPhone.length === 10) {
    cleanPhone = "91" + cleanPhone;
  } else if (!cleanPhone.startsWith("91")) {
    cleanPhone = "91" + cleanPhone;
  }

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: cleanPhone,
        type: "template",
        template: {
          name: "doctor_bfi_high_risk_alert", // 🔥 Your approved template name
          language: {
            code: "en_US", // Same as patient template
          },
          components: [
            {
              type: "header",
              parameters: [
                {
                  type: "document",
                  document: {
                    link: pdfUrl,
                    filename: fileName,
                  },
                },
              ],
            },
            {
              type: "body",
              parameters: [
                {
                  type: "text",
                  text: patientName, // 🔥 This replaces {{1}} in your doctor template
                },
              ],
            },
          ],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    console.log(`✅ Doctor high risk alert sent to: ${cleanPhone}`);
    return { success: true, messageId: response.data.messages[0].id };
  } catch (error) {
    console.error(
      `❌ Error sending doctor alert to ${cleanPhone}:`,
      error.response?.data || error.message,
    );
    return { success: false, error: error.message };
  }
};

// 🔹 Helper: determine if high/moderate risk
const isBfiHighSeverity = (riskMessage) =>
  ["High", "Moderate"].includes(riskMessage);

const calculateAndSendBfiPdf = async (
  actualFormData,
  mrUser,
  messages,
  from,
  patientPhoneNo = null,
) => {
  try {
    console.log("🦴 Starting BFI calculation and PDF generation...");

    // --- Prepare data for API call ---
    const calculationData = {
      phone_number: from.slice(2, 12), // remove 91
      ageRange: actualFormData.ageRange || actualFormData.q1_ageRange || "<65",
      bmdCategory:
        actualFormData.bmdCategory || actualFormData.q2_bmdCategory || ">=-1",
      riskFactors:
        actualFormData.riskFactors || actualFormData.q3_riskFactors || [],
    };

    console.log("📊 Sending BFI calculation data:", calculationData);

    // --- Step 1: Calculate BFI ---
    const calculationResponse = await axios.post(
      "https://risk.assessment1.digilateral.com/api/bfi/calculate-bfi",
      calculationData,
      { headers: { "Content-Type": "application/json" }, timeout: 30000 },
    );
    console.log("CAAAALLLLCULAAAATEEEEE", calculationResponse);
    if (calculationResponse.status === 200 && calculationResponse.data.ok) {
      console.log("✅ BFI calculation successful");
      const { id, participant_id, scores } = calculationResponse.data;

      const {
        total_bfi,
        fracture_nonvertebral,
        fracture_hip,
        fracture_vertebral,
      } = scores;
      console.log("CALCRESPONSEE", calculationResponse.data);
      const bfiRiskMessage =
        calculationResponse.data?.scores?.bfi_risk_message ||
        calculationResponse.data?.bfi_risk_message ||
        "Low";
      const patientId = getPatientId(calculationResponse, null, patientPhoneNo);
      const activeDoctor = getActiveDoctor(mrUser);

      console.log(
        `🧮 Total BFI: ${total_bfi} (${bfiRiskMessage}) | Participant: ${participant_id}`,
      );

      // --- Step 2: Generate Patient PDF ---
      console.log("📄 Generating BFI PDF report for patient...");

      const pdfResponse = await axios.get(
        `https://risk.assessment1.digilateral.com/api/bfi/generatePdf?id=${id}`,
        { timeout: 30000 },
      );
      console.log("FILENAMEE", pdfResponse.data);
      if (pdfResponse.data && pdfResponse.data.pdfFileName) {
        const patientPdfUrl = `https://risk.assessment1.digilateral.com/pdfs/${pdfResponse.data.pdfFileName}`;

        console.log(
          "✅ BFI PDF generated successfully:",
          pdfResponse.data.fileName,
        );

        // --- Send patient PDF to MR ---
        await sendWhatsAppDocument(
          from,
          patientPdfUrl,
          pdfResponse.data.pdfFileName,
          messages,
        );

        // --- Send patient PDF to participant ---
        if (patientPhoneNo && patientPhoneNo.length >= 10) {
          console.log(`📞 Sending BFI PDF to patient: ${patientPhoneNo}`);

          const patientSuccess = await sendTransactionalBfiPdfToPatient(
            patientPhoneNo,
            patientPdfUrl,
            pdfResponse.data.pdfFileName,
            patientId,
          );

          if (patientSuccess.success) {
            await sendWhatsAppMessage(
              messages,
              null,
              `👤 *BFI Participant ${participant_id} Notified*\n\nPDF report sent to mobile number: ${patientPhoneNo}`,
            );
          }
        } else {
          console.log(
            "📞 No patient phone number provided, skipping BFI patient notification.",
          );
        }

        // --- Step 3: Notify Doctor (Moderate or High Risk Only) ---
        if (isBfiHighSeverity(bfiRiskMessage)) {
          if (activeDoctor && activeDoctor.doctorPhoneNo) {
            console.log(
              `🚨 High/Moderate BFI detected - Generating doctor PDF...`,
            );

            try {
              // 🔥 GENERATE SEPARATE DOCTOR PDF WITH LOGO
              const doctorPdfResponse = await axios.get(
                `https://risk.assessment1.digilateral.com/api/bfi/generateDocPdf?id=${calculationResponse.data.id}`,
                {
                  timeout: 30000, // 30 seconds for doctor PDF generation
                },
              );

              if (
                doctorPdfResponse.data &&
                doctorPdfResponse.data.pdfFileName
              ) {
                console.log(
                  "✅ Doctor BFI PDF generated successfully:",
                  doctorPdfResponse.data.pdfFileName,
                );

                const doctorPdfUrl = `https://risk.assessment1.digilateral.com/pdfs/${doctorPdfResponse.data.pdfFileName}`;

                // Send doctor PDF via template
                console.log(
                  `🚨 Sending doctor BFI PDF to: ${activeDoctor.doctorPhoneNo}`,
                );

                const doctorSuccess = await sendDoctorBfiHighSeverityAlert(
                  activeDoctor.doctorPhoneNo,
                  doctorPdfUrl,
                  doctorPdfResponse.data.pdfFileName,
                  patientId,
                );

                if (doctorSuccess.success) {
                  /*await sendWhatsAppMessage(
                    messages,
                    null,
                    `🚨 **Doctor Notified**\n\nOSDI Participant ${patientId} identified with HIGH SEVERITY.\nDoctor PDF sent to Dr. ${activeDoctor.doctorName} on ${activeDoctor.doctorPhoneNo}\n\n📋 Patient PDF: ${pdfResponse.data.fileName}\n📋 Doctor PDF: ${doctorPdfResponse.data.fileName}`
                  );*/
                } else {
                  console.error("❌ Failed to send bfi doctor PDF");
                }
              } else {
                console.error("❌ bfi Doctor PDF generation failed");
              }
            } catch (doctorPdfError) {
              console.error(
                "❌ Error generating bfi doctor PDF:",
                doctorPdfError.message,
              );

              // Fallback: Send patient PDF to doctor if doctor PDF fails
              console.log("🔄 Fallback: Sending patient bfi PDF to doctor...");

              const doctorFallbackSuccess =
                await sendDoctorBfiHighSeverityAlert(
                  activeDoctor.doctorPhoneNo,
                  patientPdfUrl,
                  pdfResponse.data.pdfFileName,
                  patientId,
                );

              if (doctorFallbackSuccess.success) {
                /*await sendWhatsAppMessage(
                  messages,
                  null,
                  `🚨 **Doctor Notified (Fallback)**\n\nOSDI Participant ${patientId} identified with HIGH SEVERITY.\nPatient PDF sent to Dr. ${activeDoctor.doctorName}\n\n⚠️ Note: Doctor-specific PDF generation failed, sent patient PDF instead.`
                );*/
              }
            }
          } else {
            console.log(
              "⚠️ No active doctor found for BFI high severity alert",
            );
          }
        } else {
          console.log(`✅ Normal BFI severity level - no doctor PDF needed`);
        }

        console.log("✅ BFI process completed successfully");

        return {
          success: true,
          calculationId: calculationResponse.data.id,
          patientId: patientId,
          bfiRiskMessage: calculationResponse.data.bfi_risk_message,
          bfiScore: calculationResponse.data.scores.total_bfi,
          pdfFileName: pdfResponse.data.pdfFileName,
          pdfUrl: patientPdfUrl,
          patientNotified: !!patientPhoneNo,
          doctorNotified: isBfiHighSeverity(bfiRiskMessage) && !!activeDoctor,
        };
      } else {
        throw new Error(
          "BFI Patient PDF generation failed - no filename returned",
        );
      }
    } else {
      throw new Error(
        `BFI Calculation failed with status: ${calculationResponse.status}`,
      );
    }
  } catch (error) {
    console.error("❌ BFI calculation/PDF error:", error.message);

    // Send error message to user
    await sendWhatsAppMessage(
      messages,
      null,
      `❌ **BFI Assessment Error**\n\nUnknown error identified.\n Please try again later.`,
    );

    return {
      success: false,
      error: error.message,
      patientId: patientPhoneNo ? `#${patientPhoneNo.slice(-4)}` : "#001",
    };
  }
};

//==============================================BFI CALCULATIONS AND PDF END ==================================

//==============================================IRON DEFICIENCY CALCULATIONS AND PDF START ==================================

const sendTransactionalIronPdfToPatient = async (
  patientPhone,
  pdfUrl,
  fileName,
  participantName = "001",
) => {
  let cleanPhone = patientPhone.replace(/[^\d]/g, "");
  if (cleanPhone.length === 10) cleanPhone = "91" + cleanPhone;
  else if (!cleanPhone.startsWith("91")) cleanPhone = "91" + cleanPhone;

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: cleanPhone,
        type: "template",
        template: {
          name: "iron_def_assessment_report", // 🔥 your approved patient template
          language: { code: "en_US" },
          components: [
            {
              type: "header",
              parameters: [
                {
                  type: "document",
                  document: { link: pdfUrl, filename: fileName },
                },
              ],
            },
            {
              type: "body",
              parameters: [{ type: "text", text: participantName }],
            },
          ],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    console.log(`✅ Iron deficiency report sent to patient: ${cleanPhone}`);
    return { success: true, messageId: response.data.messages[0].id };
  } catch (error) {
    console.error(
      `❌ Error sending Iron Deficiency template to ${cleanPhone}:`,
      error.response?.data || error.message,
    );
    return { success: false, error: error.message };
  }
};

// 🔥 SEND DOCTOR ALERT VIA TEMPLATE
const sendDoctorIronHighSeverityAlert = async (
  doctorPhone,
  pdfUrl,
  fileName,
  patientName = "001",
) => {
  let cleanPhone = doctorPhone.replace(/[^\d]/g, "");
  if (cleanPhone.length === 10) cleanPhone = "91" + cleanPhone;
  else if (!cleanPhone.startsWith("91")) cleanPhone = "91" + cleanPhone;

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: cleanPhone,
        type: "template",
        template: {
          name: "doctor_iron_def_high_risk_alert", // 🔥 your approved doctor alert template
          language: { code: "en_US" },
          components: [
            {
              type: "header",
              parameters: [
                {
                  type: "document",
                  document: { link: pdfUrl, filename: fileName },
                },
              ],
            },
            {
              type: "body",
              parameters: [{ type: "text", text: patientName }],
            },
          ],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    console.log(`✅ Iron high-risk alert sent to doctor: ${cleanPhone}`);
    return { success: true, messageId: response.data.messages[0].id };
  } catch (error) {
    console.error(
      `❌ Error sending doctor iron alert to ${cleanPhone}:`,
      error.response?.data || error.message,
    );
    return { success: false, error: error.message };
  }
};

// Helper: determine high/moderate risk
const isIronHighSeverity = (severity) =>
  ["Severe", "Moderate"].includes(severity);

const calculateAndSendIronPdf = async (
  actualFormData,
  mrUser,
  messages,
  from,
  patientPhoneNo = null,
) => {
  try {
    console.log(
      "🩸 Starting Iron Deficiency calculation and PDF generation...",
    );

    // --- Prepare Data for API ---
    const risk_category = actualFormData.actual_hb; // default 12 g/dL

    const calculationData = {
      phone_number: from.slice(2, 12),
      weight: Number(actualFormData.weight),
      actual_hb: Number(actualFormData.actual_hb),
      target_hb: Number(actualFormData.target_hb),
      iron_stores: actualFormData.iron_stores
        ? Number(actualFormData.iron_stores)
        : 500,
    };

    console.log(
      "📊 Sending Iron Deficiency calculation data:",
      calculationData,
    );

    // --- Step 1: Calculate Iron Deficiency ---
    const calculationResponse = await axios.post(
      "https://risk.assessment1.digilateral.com/api/preg-iron-def/calculate-preg-iron-def",
      calculationData,
      { headers: { "Content-Type": "application/json" }, timeout: 30000 },
    );
    console.log(
      "ironcalccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
      calculationResponse,
    );
    if (calculationResponse.status === 200 && calculationResponse.data.ok) {
      console.log("✅ Iron Deficiency calculation successful");

      const { id, participant_id, scores } = calculationResponse.data;

      // --- Step 1b: Determine Severity (gender-independent) ---
      let severity = "No anemia";
      if (risk_category < 7) severity = "Severe";
      else if (risk_category < 10) severity = "Moderate";
      else if (risk_category < 12) severity = "Mild";

      console.log(
        `🧮 Iron Hbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb: ${risk_category} g/dL | Severity: ${severity} | Participant: ${participant_id}`,
      );

      const patientId = getPatientId(calculationResponse, null, patientPhoneNo);
      const activeDoctor = getActiveDoctor(mrUser);

      // --- Step 2: Generate Patient PDF ---
      const pdfResponse = await axios.get(
        `https://risk.assessment1.digilateral.com/api/preg-iron-def/generatePdf?id=${id}`,
        { timeout: 30000 },
      );

      if (pdfResponse.data && pdfResponse.data.pdfFileName) {
        const patientPdfUrl = `https://risk.assessment1.digilateral.com/pdfs/${pdfResponse.data.pdfFileName}`;
        console.log("✅ Iron PDF generated:", pdfResponse.data.pdfFileName);

        // Send to MR
        await sendWhatsAppDocument(
          from,
          patientPdfUrl,
          pdfResponse.data.pdfFileName,
          messages,
        );

        // Send to patient
        if (patientPhoneNo && patientPhoneNo.length >= 10) {
          const patientSuccess = await sendTransactionalIronPdfToPatient(
            patientPhoneNo,
            patientPdfUrl,
            pdfResponse.data.pdfFileName,
            patientId,
          );

          if (patientSuccess.success) {
            await sendWhatsAppMessage(
              messages,
              null,
              `👤 *Iron Assessment Participant ${participant_id} Notified*\n\nPDF sent to: ${patientPhoneNo}`,
            );
          }
        } else {
          console.log("📞 No patient phone number provided.");
        }

        // --- Step 3: Notify Doctor if Moderate/Severe ---
        if (isIronHighSeverity(severity)) {
          if (activeDoctor && activeDoctor.doctorPhoneNo) {
            try {
              const doctorPdfResponse = await axios.get(
                `https://risk.assessment1.digilateral.com/api/preg-iron-def/generateDocPdf?id=${id}`,
                { timeout: 30000 },
              );

              const doctorPdfUrl = doctorPdfResponse?.data?.pdfFileName
                ? `https://risk.assessment1.digilateral.com/pdfs/${doctorPdfResponse.data.pdfFileName}`
                : patientPdfUrl;

              console.log("✅ Doctor Iron PDF generated.");
              await sendDoctorIronHighSeverityAlert(
                activeDoctor.doctorPhoneNo,
                doctorPdfUrl,
                doctorPdfResponse?.data?.pdfFileName ||
                  pdfResponse.data.pdfFileName,
                patientId,
              );
            } catch (err) {
              console.error(
                "❌ Error in doctor iron PDF generation:",
                err.message,
              );
            }
          } else {
            console.log("⚠️ No active doctor found for Iron risk alert.");
          }
        } else {
          console.log("✅ Iron severity is Low — no doctor alert required.");
        }

        console.log("✅ Iron Deficiency process completed successfully.");
        return {
          success: true,
          calculationId: id,
          patientId,
          severity,
          pdfFileName: pdfResponse.data.pdfFileName,
          pdfUrl: patientPdfUrl,
          patientNotified: !!patientPhoneNo,
          doctorNotified: isIronHighSeverity(severity) && !!activeDoctor,
        };
      } else {
        throw new Error(
          "Iron Patient PDF generation failed - no filename returned",
        );
      }
    } else {
      throw new Error(
        `Iron Calculation failed with status: ${calculationResponse.status}`,
      );
    }
  } catch (error) {
    console.error("❌ Iron calculation/PDF error:", error.message);

    await sendWhatsAppMessage(
      messages,
      null,
      `❌ **Iron Deficiency Assessment Error**\n\nUnknown error occurred. Please try again later.`,
    );

    return {
      success: false,
      error: error.message,
      patientId: patientPhoneNo ? `#${patientPhoneNo.slice(-4)}` : "#001",
    };
  }
};

//==============================================IRON DEFICIENCY CALCULATIONS AND PDF END ==================================

//================================LESIO CALCULATIONS AND PDF START (lesiometer - 2026-01-22) ==================================

const sendTransactionalLesioPdfToPatient = async (
  patientPhone,
  pdfUrl,
  fileName,
  participantName = "001",
) => {
  // Clean phone number - ensure proper format
  let cleanPhone = patientPhone.replace(/[^\d]/g, "");
  if (cleanPhone.length === 10) {
    cleanPhone = "91" + cleanPhone;
  } else if (!cleanPhone.startsWith("91")) {
    cleanPhone = "91" + cleanPhone;
  }

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: cleanPhone,
        type: "template",
        template: {
          name: "lesio_eng_pdf", // 🔥 Your approved template name
          language: {
            code: "en_US",
          },
          components: [
            {
              type: "header",
              parameters: [
                {
                  type: "document",
                  document: {
                    link: pdfUrl,
                    filename: fileName,
                  },
                },
              ],
            },
            {
              type: "body",
              parameters: [
                {
                  type: "text",
                  text: participantName, // 🔥 This replaces {{1}} in your template
                },
              ],
            },
          ],
        },
      },
      {
        headers: {
          Authorization: `Bearer ${systemToken}`,
          "Content-Type": "application/json",
        },
      },
    );

    const whatsappMessageId = response.data.messages[0].id;
    console.log(`📤 Flow message sent - ID: ${whatsappMessageId}`);
    const newMessage = {
      timestamp: Math.floor(Date.now() / 1000).toString(),
      body: `LesioPatientPdf`,
      id: whatsappMessageId,
      userType: "Admin",
      statusId: whatsappMessageId,
      status: "sent",
      messageCategory: null,
      conversationOrigin: null,
      isBillable: null,
      conversationId: null,
      pricingModel: null,
      isFreeMessage: null,
      messageCharge: 0,
      pricingUpdated: false,
    };
    await Whatsapp.findOneAndUpdate(
      { From: cleanPhone },
      {
        $push: { Messages: newMessage, msgCount: newMessage },
        $set: { lastTimeStamp: newMessage.timestamp },
      },
      { upsert: true, new: true },
    );
    console.log(`💾 lesio pt pdf message saved to database`);
    console.log(`✅ Template message sent to patient: ${cleanPhone}`);
    return { success: true, messageId: response.data.messages[0].id };
  } catch (error) {
    console.error(
      `❌ Error sending template to patient ${cleanPhone}:`,
      error.response?.data || error.message,
    );
    return { success: false, error: error.message };
  }
};

const LESIO_SUCCESS_TEXT =
  "Thank you, please connect with your doctor for more info on your health.";

const LESIO_ERROR_TEXT = "Something went wrong, please try again.";

const calculateAndSendLesioPdf = async (actualFormData, messages, from) => {
  try {
    console.log(
      "🦷 Starting LESIO calculation and PDF generation (lesiometer - 2026-01-22)...",
    );

    // Prepare data for API call - map form fields to API expected format
    const calculationData = {
      pt_phone_number: from.slice(2, 12), // Remove country code (91)
      dryness: actualFormData.dryness,
      pain: actualFormData.pain,
      ulcers: actualFormData.ulcers,
      ulcer_size: actualFormData.ulcer_size,
      burning: actualFormData.burning,
      mouth_opening: actualFormData.mouth_opening,
      patches: actualFormData.patches,
      smoking: actualFormData.smoking,
      tobacco_years: actualFormData.tobacco_years,
      betel_nut: actualFormData.betel_nut,
      alcohol: actualFormData.alcohol,
      report_lang: actualFormData.report_lang || "en",
    };

    console.log(
      "📊 Sending LESIO calculation data (lesiometer - 2026-01-22):",
      calculationData,
    );

    // Step 1: Calculate LESIO Risk
    const calculationResponse = await axios.post(
      "https://risk.assessment1.digilateral.com/api/lesio/calculate-lesio",
      calculationData,
      {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 30000, // 30 seconds timeout
      },
    );

    if (calculationResponse.status === 201 && calculationResponse.data.id) {
      console.log(
        "✅ LESIO calculation successful (lesiometer - 2026-01-22), ID:",
        calculationResponse.data.id,
      );

      const calculationId = calculationResponse.data.id;

      // Step 2: Generate PDF
      console.log(
        "📄 Generating LESIO PDF report (lesiometer - 2026-01-22)...",
      );

      const pdfResponse = await axios.get(
        `https://risk.assessment1.digilateral.com/api/lesio/generatePdf?id=${calculationId}`,
        {
          timeout: 30000, // 30 seconds for PDF generation
        },
      );

      if (pdfResponse.data && pdfResponse.data.fileName) {
        console.log(
          "✅ LESIO PDF generated successfully (lesiometer - 2026-01-22):",
          pdfResponse.data.fileName,
        );

        const pdfUrl = `https://risk.assessment1.digilateral.com/pdfs/${pdfResponse.data.fileName}`;

        // Send PDF to the user who completed the form
        //await sendWhatsAppDocument(
        //from,
        //pdfUrl,
        //pdfResponse.data.fileName,
        //messages
        //);

        // Send patient PDF to patient (if phone provided)
        if (from && from.length >= 10) {
          console.log(`📞 Sending PDF to patient: ${from}`);

          const patientSuccess = await sendTransactionalLesioPdfToPatient(
            from,
            pdfUrl,
            pdfResponse.data.fileName,
            //messages
            calculationResponse.data.participant_id,
          );

          await sendWhatsAppMessage(messages, null, LESIO_SUCCESS_TEXT);

          // if (patientSuccess.success) {
          //   await sendWhatsAppMessage(
          //     messages,
          //     null,
          //     `👤 *Participant ${patientId} Notified*\n\nPDF report sent to mobile number: ${from}`
          //   );
          // }
        } else {
          console.log(
            "📞 No patient phone provided, skipping patient notification",
          );
        }

        return {
          success: true,
          calculationId: calculationId,
          // patientId: patientId,
          // riskScore: riskScore,
          // riskCategory: riskCategory,
          pdfFileName: pdfResponse.data.fileName,
          // patientNotified: !!patientPhoneNo,
          pdfUrl: pdfUrl,
        };
      } else {
        console.error(
          "❌ PDF generation failed - no fileName in response (lesiometer - 2026-01-22)",
        );
        await sendWhatsAppMessage(
          messages,
          null,
          "Something went wrong, please try again",
        );

        return {
          success: false,
          error: "PDF generation failed - no fileName in response",
        };
      }
    } else {
      console.error(
        "❌ LESIO calculation failed (lesiometer - 2026-01-22):",
        calculationResponse.data,
      );
      await sendWhatsAppMessage(
        messages,
        null,
        "Something went wrong, please try again",
      );

      return {
        success: false,
        error: calculationResponse.data?.message || "Calculation failed",
      };
    }
  } catch (error) {
    console.error(
      "❌ Error in LESIO calculation (lesiometer - 2026-01-22):",
      error.message,
    );
    if (error.response) {
      console.error("Response data:", error.response.data);
      console.error("Response status:", error.response.status);
    }
    await sendWhatsAppMessage(
      messages,
      null,
      "Something went wrong, please try again",
    );

    return {
      success: false,
      error: error.message,
    };
  }
};

//================================LESIO CALCULATIONS AND PDF END (lesiometer - 2026-01-22) ==================================

///////////////////////////////////FLOW DEMO VIDEO START //////////////////////////////////////

// Updated IP normalization function
const getRealClientIP = (req) => {
  // Check proxy headers in order of preference
  const forwardedFor = req.headers["x-forwarded-for"];
  const realIP = req.headers["x-real-ip"];
  const cfConnectingIP = req.headers["cf-connecting-ip"]; // Cloudflare
  const originalIP = req.headers["x-original-forwarded-for"];

  // x-forwarded-for can contain multiple IPs (client, proxy1, proxy2)
  // The first one is usually the real client IP
  if (forwardedFor) {
    const ips = forwardedFor.split(",").map((ip) => ip.trim());
    console.log("🔍 X-Forwarded-For IPs:", ips);
    return normalizeIP(ips[0]); // First IP is usually the client
  }

  // Check other proxy headers
  if (realIP) {
    console.log("🔍 X-Real-IP:", realIP);
    return normalizeIP(realIP);
  }

  if (cfConnectingIP) {
    console.log("🔍 CF-Connecting-IP:", cfConnectingIP);
    return normalizeIP(cfConnectingIP);
  }

  if (originalIP) {
    console.log("🔍 X-Original-Forwarded-For:", originalIP);
    return normalizeIP(originalIP);
  }

  // Fallback to req.ip or connection IP
  const fallbackIP = req.ip || req.connection.remoteAddress || "unknown";
  console.log("🔍 Fallback IP:", fallbackIP);
  return normalizeIP(fallbackIP);
};

const normalizeIP = (ip) => {
  if (!ip || ip === "unknown") return "unknown";

  // Convert IPv4-mapped IPv6 addresses to IPv4
  if (ip.startsWith("::ffff:")) {
    return ip.substring(7);
  }

  // Convert IPv6 localhost to IPv4 localhost
  if (ip === "::1") {
    return "127.0.0.1";
  }

  return ip;
};

const generateDemoVideoLink = async (req, res) => {
  try {
    const { phoneNumber } = req.body;
    const clientIP = getRealClientIP(req);

    console.log(`🌐 Real Client IP: ${clientIP}`);

    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        message: "Phone number is required",
      });
    }

    // Generate unique tokens
    const uniqueToken = crypto.randomBytes(32).toString("hex");
    const deviceSessionToken = crypto.randomBytes(32).toString("hex"); // Session token

    // Check if user already has an active video access
    const existingAccess = await VideoAccess.findOne({
      phoneNumber: phoneNumber,
      isActive: true,
      expiresAt: { $gt: new Date() },
    });

    if (existingAccess) {
      // Return existing link with session token
      const videoUrl = `https://febutazchampions.digilateral.com/api/admin/demo/${existingAccess.uniqueToken}?session=${existingAccess.deviceSessionToken}`;

      return res.json({
        success: true,
        message: "Demo video link generated",
        videoUrl: videoUrl,
        remainingViews: existingAccess.maxViews - existingAccess.viewCount,
        expiresAt: existingAccess.expiresAt,
      });
    }

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    // Create new video access record
    const videoAccess = new VideoAccess({
      phoneNumber: phoneNumber,
      ipAddress: clientIP,
      uniqueToken: uniqueToken,
      deviceSessionToken: deviceSessionToken,
      viewCount: 0,
      maxViews: 5,
      isActive: true,
      firstAccessTime: null, // Will be set on first video access
    });

    await videoAccess.save();

    const savedRecord = await VideoAccess.findOne({ uniqueToken: uniqueToken });
    console.log(`🔍 Verification - Record saved successfully:`, !!savedRecord);
    if (savedRecord) {
      console.log(`   Saved uniqueToken: ${savedRecord.uniqueToken}`);
      console.log(
        `   Saved deviceSessionToken: ${savedRecord.deviceSessionToken}`,
      );
      console.log(`   Saved isActive: ${savedRecord.isActive}`);
      console.log(`   Saved expiresAt: ${savedRecord.expiresAt}`);
    }

    // Generate secure video URL with session token
    const videoUrl = `https://febutazchampions.digilateral.com/api/admin/demo/${uniqueToken}?session=${deviceSessionToken}`;

    console.log(`✅ Demo video link generated for ${phoneNumber}: ${videoUrl}`);

    res.json({
      success: true,
      message: "Demo video link generated successfully",
      videoUrl: videoUrl,
      remainingViews: 5,
      expiresAt: videoAccess.expiresAt,
    });
  } catch (error) {
    console.error("❌ Error generating demo video link:", error);
    res.status(500).json({
      success: false,
      message: "Failed to generate video link",
      error: error.message,
    });
  }
};

const serveDemoVideo = async (req, res) => {
  try {
    const { token } = req.params;
    const sessionToken = req.query.session;
    const clientIP = getRealClientIP(req);
    const userAgent = req.get("User-Agent") || "unknown";

    console.log(
      `🔍 Video stream request - Token: ${token}, Session: ${sessionToken}, IP: ${clientIP}`,
    );

    if (!sessionToken) {
      return res.status(403).send("Unauthorized: Missing session token");
    }

    // Find video access record with BOTH token and session
    const videoAccess = await VideoAccess.findOne({
      uniqueToken: token,
      deviceSessionToken: sessionToken, // Must match session token
      isActive: true,
      expiresAt: { $gt: new Date() },
    });

    if (!videoAccess) {
      console.log(`❌ Access denied - Invalid token or session`);
      return res.status(403).send(`
        <html>
          <body style="font-family: Arial; text-align: center; padding: 50px;">
            <h2>🚫 Access Denied</h2>
            <p>This video can only be viewed from the original device that generated the link.</p>
            <p style="font-size: 12px; color: #999; margin-top: 20px;">
              Security: Session validation failed
            </p>
          </body>
        </html>
      `);
    }

    // Check view limit
    if (videoAccess.viewCount >= videoAccess.maxViews) {
      return res.status(403).send(`
        <html>
          <body style="font-family: Arial; text-align: center; padding: 50px;">
            <h2>⏰ View Limit Exceeded</h2>
            <p>You have reached the maximum number of views for this video.</p>
          </body>
        </html>
      `);
    }

    const videoPath = path.join(__dirname, "../uploads/demo-video.mp4");

    if (!fs.existsSync(videoPath)) {
      return res.status(404).send("Video file not found");
    }

    // Set first access time if this is the first view
    if (!videoAccess.firstAccessTime) {
      videoAccess.firstAccessTime = new Date();
    }

    // Increment view count
    videoAccess.viewCount += 1;
    videoAccess.viewHistory.push({
      viewedAt: new Date(),
      ipAddress: clientIP,
      userAgent: userAgent,
    });

    await videoAccess.save();

    console.log(
      `✅ Video served: ${videoAccess.phoneNumber} (View ${videoAccess.viewCount}/${videoAccess.maxViews})`,
    );
    console.log(`   IP: ${clientIP}`);

    // Stream video with range support
    const stat = fs.statSync(videoPath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = end - start + 1;
      const file = fs.createReadStream(videoPath, { start, end });
      const head = {
        "Content-Range": `bytes ${start}-${end}/${fileSize}`,
        "Accept-Ranges": "bytes",
        "Content-Length": chunksize,
        "Content-Type": "video/mp4",
        "Cache-Control": "no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        Expires: "0",
        "X-Content-Type-Options": "nosniff",
      };
      res.writeHead(206, head);
      file.pipe(res);
    } else {
      const head = {
        "Content-Length": fileSize,
        "Content-Type": "video/mp4",
        "Cache-Control": "no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        Expires: "0",
        "X-Content-Type-Options": "nosniff",
      };
      res.writeHead(200, head);
      fs.createReadStream(videoPath).pipe(res);
    }
  } catch (error) {
    console.error("❌ Error serving demo video:", error);
    res.status(500).send("Server error");
  }
};

const serveDemoVideoPage = async (req, res) => {
  try {
    const { token } = req.params;
    const sessionToken = req.query.session;

    console.log(`🔍 Page access - Token: ${token}, Session: ${sessionToken}`);

    if (!sessionToken) {
      console.log(`❌ Missing session token`);
      return res.status(403).send(`
        <html>
          <head><title>Invalid Link</title></head>
          <body style="font-family: Arial; text-align: center; padding: 50px;">
            <h2>❌ Invalid Link</h2>
            <p>This link is incomplete or corrupted.</p>
          </body>
        </html>
      `);
    }

    console.log(`🔍 Searching for video access with:`);
    console.log(`   uniqueToken: ${token}`);
    console.log(`   deviceSessionToken: ${sessionToken}`);
    console.log(`   isActive: true`);
    console.log(`   expiresAt: > ${new Date()}`);

    // 🔥 ADD DETAILED DATABASE SEARCH
    const videoAccess = await VideoAccess.findOne({
      uniqueToken: token,
      deviceSessionToken: sessionToken,
      isActive: true,
      expiresAt: { $gt: new Date() },
    });

    console.log(
      `🔍 Database search result:`,
      videoAccess ? "FOUND" : "NOT FOUND",
    );

    if (videoAccess) {
      console.log(`✅ Found video access record:`);
      console.log(`   phoneNumber: ${videoAccess.phoneNumber}`);
      console.log(`   uniqueToken: ${videoAccess.uniqueToken}`);
      console.log(`   deviceSessionToken: ${videoAccess.deviceSessionToken}`);
      console.log(`   isActive: ${videoAccess.isActive}`);
      console.log(`   expiresAt: ${videoAccess.expiresAt}`);
      console.log(
        `   viewCount: ${videoAccess.viewCount}/${videoAccess.maxViews}`,
      );
    } else {
      console.log(
        `❌ No matching record found. Checking all records for this token...`,
      );

      // 🔥 DEBUG: Find any record with this token (ignore other conditions)
      const anyRecord = await VideoAccess.findOne({ uniqueToken: token });

      if (anyRecord) {
        console.log(`🔍 Found record with token but other conditions failed:`);
        console.log(`   uniqueToken: ${anyRecord.uniqueToken}`);
        console.log(
          `   deviceSessionToken: ${anyRecord.deviceSessionToken} (expected: ${sessionToken})`,
        );
        console.log(`   isActive: ${anyRecord.isActive} (expected: true)`);
        console.log(
          `   expiresAt: ${anyRecord.expiresAt} (current: ${new Date()})`,
        );
        console.log(`   Token match: ${anyRecord.uniqueToken === token}`);
        console.log(
          `   Session match: ${anyRecord.deviceSessionToken === sessionToken}`,
        );
        console.log(`   Active: ${anyRecord.isActive === true}`);
        console.log(`   Not expired: ${anyRecord.expiresAt > new Date()}`);
      } else {
        console.log(`❌ No record found with this token at all`);

        // 🔥 DEBUG: Count total records
        const totalRecords = await VideoAccess.countDocuments();
        console.log(
          `📊 Total VideoAccess records in database: ${totalRecords}`,
        );

        // Show recent records
        const recentRecords = await VideoAccess.find()
          .sort({ createdAt: -1 })
          .limit(3);
        console.log(
          `🔍 Recent records:`,
          recentRecords.map((r) => ({
            phone: r.phoneNumber,
            token: r.uniqueToken.substring(0, 10) + "...",
            session: r.deviceSessionToken?.substring(0, 10) + "...",
            active: r.isActive,
            expires: r.expiresAt,
          })),
        );
      }
    }

    if (!videoAccess) {
      return res.status(403).send(`
        <html>
          <head><title>Access Denied</title></head>
          <body style="font-family: Arial; text-align: center; padding: 50px;">
            <h2>🚫 Access Denied</h2>
            <p>This video link is invalid, expired, or can only be viewed from the original device.</p>
            <p style="font-size: 12px; color: #999; margin-top: 20px;">
              Debug: Record not found in database
            </p>
          </body>
        </html>
      `);
    }

    // Rest of your existing code...
    if (videoAccess.viewCount >= videoAccess.maxViews) {
      return res.status(403).send(`
        <html>
          <head><title>View Limit Reached</title></head>
          <body style="font-family: Arial; text-align: center; padding: 50px;">
            <h2>⏰ View Limit Reached</h2>
            <p>You have reached the maximum number of views (${videoAccess.maxViews}) for this video.</p>
          </body>
        </html>
      `);
    }

    const remainingViews = videoAccess.maxViews - videoAccess.viewCount;
    const videoStreamUrl = `/api/admin/demo/${token}/stream?session=${sessionToken}`;

    const htmlPage = `
<!DOCTYPE html>
<html>
<head>
  <title>Demo Video</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: Arial, sans-serif;
      background: #f5f5f5;
      padding: 20px;
    }
    .container {
      max-width: 800px;
      margin: 0 auto;
      background: white;
      padding: 20px;
      border-radius: 10px;
    }
    .header {
      text-align: center;
      margin-bottom: 20px;
    }
    .header h2 {
      color: #333;
      font-size: 24px;
    }
    video {
      width: 100%;
      max-width: 100%;
      border-radius: 8px;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>Demo Video</h2>
    </div>
    
    <video controls preload="metadata" controlsList="nodownload"
           disablePictureInPicture oncontextmenu="return false;" id="demoVideo">
      <source src="${videoStreamUrl}" type="video/mp4">
      Your browser does not support the video tag.
    </video>
  </div>

  <script>
    // Security measures
    document.addEventListener('contextmenu', e => e.preventDefault());

    document.addEventListener('keydown', e => {
      if (e.key === 'F12' ||
          (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J')) ||
          (e.ctrlKey && e.key === 'u')) {
        e.preventDefault();
        return false;
      }
    });

    // Prevent video download attempts
    const video = document.getElementById('demoVideo');
    video.addEventListener('contextmenu', e => e.preventDefault());

    // Block screenshot attempts
    document.addEventListener('keyup', e => {
      if (e.key === 'PrintScreen') {
        navigator.clipboard.writeText('');
        alert('Screenshots are disabled for this content');
      }
    });
  </script>
</body>
</html>`;
    res.send(htmlPage);
  } catch (error) {
    console.error("❌ Error serving video page:", error);
    res.status(500).send("Server error");
  }
};

///////////////////////////////////FLOW DEMO VIDEO END //////////////////////////////////////

//////////////////////////////////Doctor's Consent QR Start ///////////////////////////////////////

const generateWhatsAppConsentURL = () => {
  const phoneNumber = "919820770814"; // Your WhatsApp number (without +)

  const consentMessage = `I, Dr. {{Doctor Name}}, give my consent to {{Company Name}} for conducting patient assessment tests and for receiving patient assessment reports and related communication through WhatsApp.
I understand that these reports are for clinical awareness only and not for diagnostic or treatment purposes.
This message confirms my consent to receive such communication and reports on my registered WhatsApp number.`;

  // Encode the message for URL
  const encodedMessage = encodeURIComponent(consentMessage);

  // WhatsApp URL format
  const whatsappURL = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

  return whatsappURL;
};

const generateDoctorConsentQR = async (req, res) => {
  try {
    const whatsappURL = generateWhatsAppConsentURL();

    console.log("📱 WhatsApp Consent URL:", whatsappURL);

    // Generate QR code
    const qrCodeOptions = {
      width: 300,
      height: 300,
      margin: 2,
      color: {
        dark: "#000000",
        light: "#FFFFFF",
      },
    };

    // Generate QR code as base64 image
    const qrCodeImage = await QRCode.toDataURL(whatsappURL, qrCodeOptions);

    // Create HTML page with QR code
    const htmlPage = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Doctor Consent QR Code</title>
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        body {
          font-family: Arial, sans-serif;
          text-align: center;
          padding: 40px 20px;
          background: #f5f5f5;
        }
        .container {
          max-width: 500px;
          margin: 0 auto;
          background: white;
          padding: 30px;
          border-radius: 15px;
          box-shadow: 0 5px 15px rgba(0,0,0,0.1);
        }
        .title {
          color: #333;
          font-size: 24px;
          margin-bottom: 10px;
        }
        .subtitle {
          color: #666;
          font-size: 16px;
          margin-bottom: 30px;
        }
        .qr-code {
          margin: 20px 0;
        }
        .instructions {
          background: #f8f9fa;
          padding: 10px;
          border-radius: 10px;
          margin-top: 20px;
          text-align: left;
        }
        .step {
          margin: 10px 0;
          padding: 5px 0;
        }
        .step-number {
          background: #007bff;
          color: white;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          display: inline-block;
          text-align: center;
          font-size: 12px;
          line-height: 20px;
          margin-right: 10px;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1 class="title">👨🏻‍⚕️ Doctor Consent Approval</h1>
        <p class="subtitle">Scan to register for Receiving Patient Assessment Reports on WhatsApp</p>
        
        <div class="qr-code">
          <img src="${qrCodeImage}" alt="Doctor Consent QR Code" />
        </div>
        
        <div class="instructions">
          <h3>📋 Instructions:</h3>
          <div class="step">
            <span class="step-number">1</span>
            Scan the QR code with your phone
          </div>
          <div class="step">
            <span class="step-number">2</span>
            Replace {{Doctor Name}} with your actual name
          </div>
          <div class="step">
            <span class="step-number">3</span>
            Replace {{Company Name}} with your company name
          </div>
          <div class="step">
            <span class="step-number">4</span>
            Send the message to complete registration
          </div>
        </div>
        
        <p style="margin-top: 20px; color: #888; font-size: 14px;">
          This will open WhatsApp with a pre-filled consent message
        </p>
      </div>
    </body>
    </html>`;

    res.send(htmlPage);
  } catch (error) {
    console.error("❌ Error generating doctor consent QR:", error);
    res.status(500).json({
      success: false,
      message: "Failed to generate QR code",
      error: error.message,
    });
  }
};

// Process doctor consent messages
const processDoctorConsent = async (messages, from, messageBody) => {
  try {
    // Check if message contains consent keywords
    const isConsentMessage =
      messageBody.includes("give my consent") &&
      messageBody.includes("patient assessment tests") &&
      messageBody.includes("WhatsApp");

    if (!isConsentMessage) {
      return false; // Not a consent message
    }

    console.log("📝 Doctor consent message received from:", from);
    console.log("📄 Message:", messageBody);

    // Extract doctor name using regex
    const doctorNameMatch = messageBody.match(/I,\s*Dr\.\s*([^,]+),/i);
    const companyNameMatch = messageBody.match(
      /to\s+([^,\s]+(?:\s+[^,\s]+)*)\s+for\s+conducting/i,
    );

    const doctorName = doctorNameMatch ? doctorNameMatch[1].trim() : null;
    const companyName = companyNameMatch ? companyNameMatch[1].trim() : null;

    console.log("👨‍⚕️ Extracted Doctor Name:", doctorName);
    console.log("🏢 Extracted Company Name:", companyName);

    if (!doctorName || doctorName.includes("{{") || doctorName.includes("}}")) {
      // Doctor didn't replace the placeholder
      await sendWhatsAppMessage(
        messages,
        null,
        `❌ **Incomplete Registration**\n\nPlease replace {{Doctor Name}} with your actual name and {{Company Name}} with your company/hospital name, then send the message again.`,
      );
      return true;
    }

    // Check if doctor is already registered
    let existingDoctor = await DoctorConsent.findOne({ phoneNumber: from });

    if (existingDoctor) {
      // Update existing doctor
      existingDoctor.doctorName = doctorName;
      existingDoctor.companyName = companyName;
      existingDoctor.consentGivenAt = new Date();
      existingDoctor.isActive = true;
      await existingDoctor.save();

      console.log("🔄 Updated existing doctor consent:", doctorName);
    } else {
      // Create new doctor consent record
      const newDoctorConsent = new DoctorConsent({
        phoneNumber: from,
        doctorName: doctorName,
        companyName: companyName,
        consentMessage: messageBody,
        consentGivenAt: new Date(),
        isActive: true,
      });

      await newDoctorConsent.save();
      console.log("✅ New doctor consent registered:", doctorName);
    }

    // Send confirmation message
    const confirmationMessage = `Thank you, Dr. ${doctorName}.
Your consent to conduct patient assessment tests and receive reports on WhatsApp has been successfully recorded.`;

    await sendWhatsAppMessage(messages, null, confirmationMessage, {
      mode,
      PHONE_ID: ACTIVE_PHONE_ID,
      SYSTEMTOKEN: ACTIVE_SYSTEMTOKEN,
    });

    return true; // Consent message processed
  } catch (error) {
    console.error("❌ Error processing doctor consent:", error);

    await sendWhatsAppMessage(
      messages,
      null,
      `❌ **Registration Error**\n\nThere was an error processing your consent. Please try again or contact support.`,
    );

    return true;
  }
};

const handleDoctorConsentApproval = async (
  consentId,
  doctorPhoneNo,
  messages,
  statuses,
  creds = {},
) => {
  try {
    const { getModels } = require("../config/multidb");
    const isCompany = creds.mode === "company";
    const { DoctorConsent, MrModel } = getModels(
      isCompany ? "company" : "demo",
    );
    console.log(`✅ Doctor consent approved: ${consentId} by ${doctorPhoneNo}`);

    // Find and update consent record
    const consentRecord = await DoctorConsent.findOne({
      uniqueConsentId: consentId,
      phoneNumber: doctorPhoneNo,
    });

    if (!consentRecord) {
      console.log(
        "❌ **Error** uniqueConsentId or phoneNumber ",
        uniqueConsentId,
        phoneNumber,
      );

      await sendWhatsAppMessage(
        messages,
        statuses,
        `❌ **Error**\n\nConsent record not found. Please contact support.`,
      );
      return;
    }

    // Update consent status
    consentRecord.consentStatus = "approved";
    consentRecord.isActive = true;
    consentRecord.consentGivenAt = new Date();
    await consentRecord.save();

    // Send thank you message to doctor
    const thankYouMessage = `Thank you, Dr. ${consentRecord.doctorName}.

Your consent to conduct patient assessment tests and receive reports on WhatsApp has been successfully recorded.`;

    await sendWhatsAppMessage(messages, statuses, thankYouMessage, creds);

    // 🔥 FETCH MR AND DOCTOR DETAILS
    const mrPhoneNumber = consentRecord.mrPhoneNumber;
    const mrUser = await MrModel.findOne({ PhoneNo: mrPhoneNumber });

    if (!mrUser) {
      console.error(`❌ MR user not found: ${mrPhoneNumber}`);
      return;
    }

    const normalizedPhone = doctorPhoneNo.startsWith("91")
      ? doctorPhoneNo.slice(2)
      : doctorPhoneNo;

    // 🔥 FIND THE ACTIVE DOCTOR IN MR'S RECORD
    const activeDoctor = mrUser.DoctorDetails?.find(
      (doctor) =>
        doctor.doctorPhoneNo === normalizedPhone && doctor.active === true,
    );

    if (!activeDoctor) {
      console.error(`❌ Active doctor not found for phone: ${doctorPhoneNo}`);
      return;
    }

    console.log(`✅ Found active doctor:`, {
      name: activeDoctor.doctorName,
      code: activeDoctor.doctorCode,
      speciality: activeDoctor.doctorSpeciality,
    });

    // Notify MR that consent has been approved
    await sendWhatsAppMessage(
      { from: mrPhoneNumber },
      null,
      `✅ *Doctor Consent Approved*\n\nDr. ${consentRecord.doctorName} has given consent to conduct assessment test and receive patient reports on WhatsApp..\n\nInitiating Doctor Session...`,
      creds,
    );

    // Update MR flow state to allow assessments
    updateFlowState(mrPhoneNumber, "DOCTOR_DETAILS"); // Set to DOCTOR_DETAILS so continue button works

    // 🔥 SEND SESSION INITIATED MESSAGE WITH BUTTONS TO MR
    const reenterButtons = [
      {
        type: "reply",
        reply: {
          id: "reenter_doctor",
          title: "Re-enter Doctor",
        },
      },
      {
        type: "reply",
        reply: {
          id: "continue_assessment",
          title: "Continue",
        },
      },
    ];

    // 🔥 FORMAT SPECIALITY PROPERLY
    const formattedSpeciality =
      activeDoctor.doctorSpeciality
        ?.replace(/_/g, " ")
        .split(" ")
        .map(
          (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
        )
        .join(" ") || "Not Specified";

    await sendWhatsAppButtons(
      mrPhoneNumber, // 🔥 IMPORTANT: Send to MR, not doctor!
      `👨🏻‍⚕️ *Doctor Session Initiated Successfully*\n\n📋 *Doctor Details:*\n• Dr. Name: ${activeDoctor.doctorName}\n• Speciality: ${formattedSpeciality}\n• MCL Code: ${activeDoctor.doctorCode}\n\n✅ Dr. ${activeDoctor.doctorName} has approved to receive assessment reports.`,
      reenterButtons,
      { from: mrPhoneNumber }, // Create message object for MR
      null,
      creds,
    );

    console.log(
      `✅ Consent approved and MR ${mrPhoneNumber} notified with buttons`,
    );
  } catch (error) {
    console.error("❌ Error handling consent approval:", error);
    await sendWhatsAppMessage(
      messages,
      statuses,
      `❌ **Error**\n\nThere was an error processing your consent. Please try again.`,
    );
  }
};

const handleDoctorConsentDecline = async (
  consentId,
  doctorPhoneNo,
  messages,
  statuses,
  creds = {},
) => {
  try {
    const { getModels } = require("../config/multidb");

    const isCompany = creds.mode === "company";
    const { DoctorConsent, MrModel } = getModels(
      isCompany ? "company" : "demo",
    );
    console.log(`❌ Doctor consent declined: ${consentId} by ${doctorPhoneNo}`);

    // Find consent record
    const consentRecord = await DoctorConsent.findOne({
      uniqueConsentId: consentId,
      phoneNumber: doctorPhoneNo,
    });

    if (!consentRecord) {
      await sendWhatsAppMessage(
        messages,
        statuses,
        `❌ *Error*\n\nConsent record not found. Please contact support.`,
        creds,
      );
      return;
    }

    // Update consent status
    consentRecord.consentStatus = "declined";
    consentRecord.isActive = false;
    await consentRecord.save();

    // 🔥 FIND MR AND DEACTIVATE THE DECLINED DOCTOR
    const mrPhoneNumber = consentRecord.mrPhoneNumber;
    const mrUser = await MrModel.findOne({ PhoneNo: mrPhoneNumber });

    if (mrUser && mrUser.DoctorDetails) {
      console.log(
        `🔍 Finding doctor to deactivate in MR ${mrPhoneNumber}'s records`,
      );

      // Find and deactivate the doctor by phone number
      if (Array.isArray(mrUser.DoctorDetails)) {
        let doctorFound = false;

        mrUser.DoctorDetails.forEach((doctor, index) => {
          // 🔹 Helper function to normalize phone numbers
          const normalizePhone = (num) => {
            if (!num) return "";
            return num.toString().replace(/^(\+91|91)/, ""); // removes +91 or 91 from start
          };

          const normalizedInput = normalizePhone(doctorPhoneNo);

          if (
            normalizePhone(doctor.docPhoneNo) === normalizedInput ||
            normalizePhone(doctor.doctorPhoneNo) === normalizedInput ||
            normalizePhone(doctor.docPhone) === normalizedInput
          ) {
            console.log(
              `📋 Deactivating doctor at index ${index}: ${doctor.docName || doctor.doctorName}`,
            );
            doctor.active = false;
            doctor.declinedAt = new Date(); // 🔥 ADD DECLINE TIMESTAMP
            doctor.declineReason = "consent_declined"; // 🔥 ADD DECLINE REASON
            doctorFound = true;
          }
        });

        if (doctorFound) {
          await mrUser.save();
          console.log(`✅ Doctor deactivated in MR ${mrPhoneNumber}'s records`);
        } else {
          console.log(
            `⚠️ Doctor with phone ${doctorPhoneNo} not found in MR's doctor list`,
          );
        }
      } else {
        // Handle single doctor object
        if (
          mrUser.DoctorDetails.docPhoneNo === doctorPhoneNo ||
          mrUser.DoctorDetails.doctorPhoneNo === doctorPhoneNo ||
          mrUser.DoctorDetails.docPhone === doctorPhoneNo
        ) {
          console.log(
            `📋 Deactivating single doctor: ${mrUser.DoctorDetails.docName || mrUser.DoctorDetails.doctorName}`,
          );
          mrUser.DoctorDetails.active = false;
          mrUser.DoctorDetails.declinedAt = new Date();
          mrUser.DoctorDetails.declineReason = "consent_declined";

          await mrUser.save();
          console.log(
            `✅ Single doctor deactivated in MR ${mrPhoneNumber}'s records`,
          );
        }
      }
    } else {
      console.log(`⚠️ MR user or DoctorDetails not found for ${mrPhoneNumber}`);
    }

    // Send decline confirmation to doctor
    await sendWhatsAppMessage(
      messages,
      statuses,
      `📋 **Consent Declined**\n\nYour response has been recorded. You will not receive patient assessment reports.\n\nThank you for your response, Dr. ${consentRecord.doctorName}.`,
      creds,
    );

    // Notify MR that consent was declined
    await sendWhatsAppMessage(
      { from: mrPhoneNumber },
      null,
      `❌ *Doctor Consent Declined*\n\nDr. ${consentRecord.doctorName} has declined to give consent.\n\nYou cannot continue with this doctor. Please enter different doctor details.`,
      creds,
    );

    // Reset MR flow state back to doctor details
    updateFlowState(mrPhoneNumber, "DOCTOR_DETAILS");

    // Send doctor details flow again
    setTimeout(async () => {
      const updatedMrUser = await MrModel.findOne({ PhoneNo: mrPhoneNumber });
      await sendDoctorDetailsFlow(
        mrPhoneNumber,
        updatedMrUser?.MrName || "User",
        creds,
      );
    }, 3000);

    console.log(
      `❌ Consent declined, doctor deactivated, and MR ${mrPhoneNumber} redirected to doctor details`,
    );
  } catch (error) {
    console.error("❌ Error handling consent decline:", error);
    await sendWhatsAppMessage(
      messages,
      statuses,
      `❌ *Error*\n\nThere was an error processing your response. Please try again.`,
    );
  }
};

const sendDoctorConsentRequest = async (
  doctorPhoneNo,
  doctorName,
  companyName,
  mrPhoneNumber,
  creds = {},
) => {
  try {
    const { getModels } = require("../config/multidb");
    const isCompany = creds.mode === "company";
    const { DoctorConsent } = getModels(isCompany ? "company" : "demo"); // ← correct DB
    const formattedPhone = doctorPhoneNo.startsWith("91")
      ? doctorPhoneNo
      : `91${doctorPhoneNo}`;

    console.log(`📞 Checking existing consent for doctor: ${formattedPhone}`);

    // 🔥 CHECK IF DOCTOR HAS ACTIVE CONSENT RECORD
    const activeConsent = await DoctorConsent.findOne({
      phoneNumber: formattedPhone,
      mrPhoneNumber: mrPhoneNumber,
      isActive: true,
      consentStatus: "approved",
    });

    if (activeConsent) {
      console.log(
        `✅ Doctor already has active consent - no need to ask again`,
      );
      return {
        success: true,
        message: "Doctor already has active consent",
        consentId: activeConsent.uniqueConsentId,
        existing: true,
      };
    }

    // 🔥 CHECK FOR PENDING CONSENT
    const pendingConsent = await DoctorConsent.findOne({
      phoneNumber: formattedPhone,
      mrPhoneNumber: mrPhoneNumber,
      consentStatus: "pending",
    });

    if (pendingConsent) {
      console.log(`⏳ Consent already pending - resending template`);
      await sendConsentTemplate(
        doctorPhoneNo,
        doctorName,
        companyName,
        pendingConsent.uniqueConsentId,
        creds,
      );

      return {
        success: true,
        message: "Consent already pending - template resent",
        consentId: pendingConsent.uniqueConsentId,
        existing: true,
      };
    }

    // 🔥 IF NO ACTIVE/PENDING CONSENT - CREATE NEW RECORD
    console.log(
      `📝 Creating NEW consent record for doctor (keeping old records)`,
    );

    const uniqueConsentId = crypto.randomBytes(16).toString("hex");
    const consentMessage = `I, Dr. ${doctorName}, give my consent to ${companyName} for conducting patient assessment tests and for receiving patient assessment reports and related communication through WhatsApp.
I understand that these reports are for clinical awareness only and not for diagnostic or treatment purposes.
This message confirms my consent to receive such communication and reports on my registered WhatsApp number.`;

    const newDoctorConsent = new DoctorConsent({
      phoneNumber: formattedPhone,
      doctorName: doctorName,
      companyName: companyName,
      consentMessage: consentMessage,
      mrPhoneNumber: mrPhoneNumber,
      consentStatus: "pending",
      uniqueConsentId: uniqueConsentId,
      isActive: false, // Will be activated when approved
    });

    await newDoctorConsent.save();
    console.log(`📝 NEW consent record created with ID: ${uniqueConsentId}`);

    // Send consent template
    await sendConsentTemplate(
      doctorPhoneNo,
      doctorName,
      companyName,
      uniqueConsentId,
      creds,
    );

    return {
      success: true,
      message: "New consent request sent to doctor",
      consentId: uniqueConsentId,
      existing: false,
    };
  } catch (error) {
    console.error("❌ Error in doctor consent request:", error);
    throw error;
  }
};
// 🔥 HELPER FUNCTION TO SEND TEMPLATE
// 🔥 HELPER FUNCTION TO SEND TEMPLATE
const sendConsentTemplate = async (
  doctorPhoneNo,
  doctorName,
  companyName,
  uniqueConsentId,
  creds = {},
) => {
  const { getModels } = require("../config/multidb");
  const isCompany = creds.mode === "company";
  const PHONE_ID = creds.PHONE_ID || process.env.PHONE_ID;
  const SYSTEMTOKEN = creds.SYSTEMTOKEN || process.env.SYSTEMTOKEN;
  const { Whatsapp, DoctorConsent } = getModels(isCompany ? "company" : "demo");
  const formattedPhone = doctorPhoneNo.startsWith("91")
    ? doctorPhoneNo
    : `91${doctorPhoneNo}`;
  const templateName = isCompany ? "doctor_consent_aristo" : "doctor_consent";

  // 🔥 STEP 1: Fetch the consent document first
  const consentDoc = await DoctorConsent.findOne({
    uniqueConsentId: uniqueConsentId,
  });

  // Build the consent message text from the document
  const consentMessageText = consentDoc?.consentMessage || 
    `I, Dr. ${doctorName}, give my consent to ${companyName} for conducting patient assessment tests and for receiving patient assessment reports and related communication through WhatsApp.
I understand that these reports are for clinical awareness only and not for diagnostic or treatment purposes.
This message confirms my consent to receive such communication and reports on my registered WhatsApp number.`;

  // Template payload
  const templatePayload = {
    messaging_product: "whatsapp",
    to: formattedPhone,
    type: "template",
    template: {
      name: templateName,
      language: {
        code: "en_US",
      },
      components: [
        {
          type: "body",
          parameters: [
            {
              type: "text",
              text: doctorName,
            },
            {
              type: "text",
              text: companyName,
            },
          ],
        },
        {
          type: "button",
          sub_type: "quick_reply",
          index: "0",
          parameters: [
            {
              type: "payload",
              payload: `consent_approve_${uniqueConsentId}`,
            },
          ],
        },
        {
          type: "button",
          sub_type: "quick_reply",
          index: "1",
          parameters: [
            {
              type: "payload",
              payload: `consent_decline_${uniqueConsentId}`,
            },
          ],
        },
      ],
    },
  };

  const response = await axios.post(
    `https://graph.facebook.com/v22.0/${PHONE_ID}/messages`,
    templatePayload,
    {
      headers: {
        Authorization: `Bearer ${SYSTEMTOKEN}`,
        "Content-Type": "application/json",
      },
    },
  );

  console.log(`✅ Doctor consent template sent to ${doctorPhoneNo}`);

  const whatsappMessageId = response.data.messages[0].id;
  console.log(`📤 Template message sent - ID: ${whatsappMessageId}`);

  const timestamp = Math.floor(Date.now() / 1000).toString();

  // 🔥 STEP 2: Store the FULL CONSENT MESSAGE and BUTTONS
  const newMessage = {
    timestamp,
    msgType: "interactive",  // Change from "template" to "interactive"
    body: "*Interactive Button*",  // This will display as the message type
    id: whatsappMessageId,
    userType: "Admin",
    statusId: whatsappMessageId,
    status: "sent",
    messageCategory: null,
    conversationOrigin: null,
    isBillable: null,
    conversationId: null,
    pricingModel: null,
    isFreeMessage: null,
    messageCharge: 0,
    pricingUpdated: false,
    
    // 🔥 STEP 3: Store the full interactive message
    interactiveMsg: {
      type: "button",
      body: {
        text: consentMessageText,  // The full consent message!
      },
      buttons: [
        {
          text: "✅ I Give My Consent",
        },
        {
          text: "❌ Decline Consent",
        },
      ],
    },
  };

  // 🔥 STEP 4: Save to database
  await Whatsapp.findOneAndUpdate(
    { From: formattedPhone },
    {
      $push: {
        Messages: newMessage,
        msgCount: newMessage,
      },
      $set: {
        lastTimeStamp: timestamp,
      },
    },
    {
      upsert: true,
      new: true,
    }
  );

  console.log(`💾 Full consent message saved to database for ${formattedPhone}`);

  return response.data;
};

// Add this after your other controller functions

const getConsentByPhone = async (req, res) => {
  try {
    const phoneNumber = req.params.phoneNumber;
    const dbType = req.query.dbType === "company" ? "company" : "demo";
    
    const { DoctorConsent } = getModels(dbType);
    
    // Find the most recent consent for this phone number
    const consent = await DoctorConsent.findOne({
      phoneNumber: phoneNumber,
    }).sort({ createdAt: -1 });
    
    if (!consent) {
      return res.status(404).json({
        success: false,
        message: "No consent found for this phone number",
      });
    }
    
    return res.status(200).json({
      success: true,
      data: {
        doctorName: consent.doctorName,
        companyName: consent.companyName,
        consentMessage: consent.consentMessage,
        consentStatus: consent.consentStatus,
        uniqueConsentId: consent.uniqueConsentId,
        createdAt: consent.createdAt,
      },
    });
  } catch (error) {
    console.error("Error fetching consent by phone:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};






// const syncTemplates = async (req, res) => {
//   try {
//     const response = await axios.get(
//       `https://graph.facebook.com/v22.0/${process.env.WABA_ID}/message_templates`,
//       {
//         headers: {
//           Authorization: `Bearer ${process.env.SYSTEMTOKEN}`,
//         },
//       }
//     );

//     for (const temp of response.data.data) {
//       const header = temp.components.find(c => c.type === "HEADER");
//       const body = temp.components.find(c => c.type === "BODY");
//       const footer = temp.components.find(c => c.type === "FOOTER");
//       const buttons = temp.components.find(c => c.type === "BUTTONS");

//       await TemplateModel.findOneAndUpdate(
//         { TemplateName: temp.name },
//         {
//           TemplateName: temp.name,
//           languageCode: temp.language,
//           header: header?.text || "",
//           body: body?.text || "",
//           footer: footer?.text || "",
//           buttons: buttons?.buttons || [],
//           MediaUrl: "",
//         },
//         {
//           upsert: true,
//           new: true,
//         }
//       );
//     }

//     return res.json({
//       success: true,
//       message: "Templates synced successfully",
//     });
//   } catch (err) {
//     console.log(err.response?.data || err);
//     return res.status(500).json(err.response?.data || err.message);
//   }
// };
////////////////////////////////////Doctor's Consent QR End /////////////////////////////////////

const getAllDiwaliGreetings = async (req, res) => {
  try {
    const greetings = await DiwaliGreeting.find()
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({
      success: true,
      count: greetings.length,
      data: greetings,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Get statistics
const getDiwaliStats = async (req, res) => {
  try {
    const stats = {
      total: await DiwaliGreeting.countDocuments(),
      completed: await DiwaliGreeting.countDocuments({ status: "completed" }),
      processing: await DiwaliGreeting.countDocuments({ status: "processing" }),
      failed: await DiwaliGreeting.countDocuments({ status: "failed" }),
      today: await DiwaliGreeting.countDocuments({
        createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      }),
    };

    res.json({ success: true, stats });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

////////////////////////////////////////////DIWALI FLOW END///////////////////////////////////////////

const papdemo = async (req, res) => {
  const digilateralsPhone = "919820775251"; // Replace with actual number
  const prefilledMessage = "wazzupgerd";

  // Create WhatsApp link
  const waLink = `https://wa.me/${digilateralsPhone}?text=${encodeURIComponent(prefilledMessage)}`;

  // Redirect to WhatsApp
  res.redirect(waLink);
};

//Preeti - Admin Dasbhoard& Campaigns

const getWhatsAppAnalytics = async (req, res) => {
  try {
    const { adminId } = req.params;
    const { page = 1, limit = 100 } = req.query;

    if (!adminId) {
      return res.status(400).json({
        success: false,
        message: "Admin ID is required",
      });
    }

    // Validate admin exists using AdminId field
    const adminExists = await AdminModel.findOne({ AdminId: adminId });
    if (!adminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    // Convert page and limit to numbers
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Get total count for pagination info
    const totalRecords = await Whatsapp.countDocuments({});

    // Fetch WhatsApp data with pagination and ensure we get all nested fields
    const whatsappData = await Whatsapp.find({})
      .lean() // Convert to plain objects for better field access
      .skip(skip)
      .limit(limitNum);

    const analytics = [];

    for (const data of whatsappData) {
      const phoneNumber = data.From;
      const messages = data.Messages || [];

      // Initialize counters
      let sent = 0; // userType: "Admin"
      let received = 0; // userType: "User"
      let delivered = 0; // status: "delivered"
      let service = 0; // messageCategory: "service"
      let marketing = 0; // messageCategory: "marketing"
      let utility = 0; // messageCategory: "utility"
      let freeMessages = 0; // isFreeMessage: true
      let paidMessages = 0; // isFreeMessage: false
      let marketingLite = 0; // messageCategory: "Marketing – lite"
      let authentication = 0; // messageCategory: "Authentication"
      let authenticationInternational = 0; // messageCategory: "Authentication – international"

      // New counters for paid messages by category
      let paidMessagesDelivered = 0; // isFreeMessage: false AND status: "delivered"
      let paidMarketing = 0; // messageCategory: "marketing" AND isFreeMessage: false
      let paidMarketingLite = 0; // messageCategory: "Marketing – lite" AND isFreeMessage: false
      let paidUtility = 0; // messageCategory: "utility" AND isFreeMessage: false
      let paidAuthentication = 0; // messageCategory: "Authentication" AND isFreeMessage: false
      let paidAuthenticationInternational = 0; // messageCategory: "Authentication – international" AND isFreeMessage: false

      // Count messages based on criteria
      messages.forEach((message) => {
        // Since we used .lean(), message should already be a plain object
        const msgObj = message;

        // Count sent messages (Admin)
        if (msgObj.userType === "Admin") {
          sent++;
        }

        // Count received messages (User)
        if (msgObj.userType === "User") {
          received++;
        }

        // Count delivered messages
        if (msgObj.status === "delivered") {
          delivered++;
        }

        // Count messages by category - more comprehensive checking
        const msgCategory =
          msgObj.messageCategory || msgObj.msgCategory || msgObj.category;
        if (msgCategory === "service") {
          service++;
        }
        if (msgCategory === "marketing") {
          marketing++;
        }
        if (msgCategory === "utility") {
          utility++;
        }

        // Count specific marketing categories
        if (msgCategory === "Marketing – lite") {
          marketingLite++;
        }
        if (msgCategory === "Authentication") {
          authentication++;
        }
        if (msgCategory === "Authentication – international") {
          authenticationInternational++;
        }

        // Count free and paid messages - check multiple possible field names and values
        const freeMsg =
          msgObj.isFreeMessage || msgObj.isFree || msgObj.freeMessage;
        const isPaidMessage =
          freeMsg === false ||
          freeMsg === "false" ||
          freeMsg === 0 ||
          freeMsg === "0";
        const isDelivered = msgObj.status === "delivered";

        if (
          freeMsg === true ||
          freeMsg === "true" ||
          freeMsg === 1 ||
          freeMsg === "1"
        ) {
          freeMessages++;
        } else if (isPaidMessage) {
          paidMessages++;

          // Count paid messages that are also delivered
          if (isDelivered) {
            paidMessagesDelivered++;

            // Count paid AND delivered messages by category
            if (msgCategory === "marketing") {
              paidMarketing++;
            }
            if (msgCategory === "Marketing – lite") {
              paidMarketingLite++;
            }
            if (msgCategory === "utility") {
              paidUtility++;
            }
            if (msgCategory === "Authentication") {
              paidAuthentication++;
            }
            if (msgCategory === "Authentication – international") {
              paidAuthenticationInternational++;
            }
          }
        }
      });

      analytics.push({
        phoneNumber: phoneNumber,
        totalMessages: messages.length,
        sent: sent,
        received: received,
        delivered: delivered,
        service: service,
        marketing: marketing,
        utility: utility,
        freeMessages: freeMessages,
        paidMessages: paidMessages,
        marketingLite: marketingLite,
        authentication: authentication,
        authenticationInternational: authenticationInternational,
        // New paid message breakdowns
        paidMessagesDelivered: paidMessagesDelivered,
        paidMarketing: paidMarketing,
        paidMarketingLite: paidMarketingLite,
        paidUtility: paidUtility,
        paidAuthentication: paidAuthentication,
        paidAuthenticationInternational: paidAuthenticationInternational,
      });
    }

    // Calculate pagination info
    const totalPages = Math.ceil(totalRecords / limitNum);
    const hasNextPage = pageNum < totalPages;
    const hasPrevPage = pageNum > 1;

    return res.status(200).json({
      success: true,
      message: "WhatsApp analytics fetched successfully",
      data: analytics,
      pagination: {
        currentPage: pageNum,
        totalPages: totalPages,
        totalRecords: totalRecords,
        limit: limitNum,
        hasNextPage: hasNextPage,
        hasPrevPage: hasPrevPage,
      },
      currentPageCount: analytics.length,
    });
  } catch (error) {
    console.error("Error fetching WhatsApp analytics:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

const getWhatsAppAnalyticsSummary = async (req, res) => {
  try {
    console.log("HIT whatsapp-analytics-summary", req.params, req.query);
    const { adminId } = req.params;
    const {
      filterType = "last_5_months",
      customMonth,
      customYear,
      phoneNumbers,
      mrIds,
    } = req.query;

    if (!adminId) {
      return res.status(400).json({
        success: false,
        message: "Admin ID is required",
      });
    }

    // Validate admin exists using AdminId field
    const adminExists = await AdminModel.findOne({ AdminId: adminId }).select(
      "_id",
    );
    if (!adminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    // Parse phone numbers if provided
    let phoneNumbersArray = [];
    if (phoneNumbers) {
      if (typeof phoneNumbers === "string") {
        // Handle comma-separated string or single phone number
        phoneNumbersArray = phoneNumbers
          .split(",")
          .map((num) => num.trim())
          .filter((num) => num);
      } else if (Array.isArray(phoneNumbers)) {
        // Handle array
        phoneNumbersArray = phoneNumbers.filter((num) => num);
      }
    }

    // Parse MR IDs and fetch their phone numbers
    let mrIdsArray = [];
    let mrPhoneNumbers = [];
    if (mrIds) {
      if (typeof mrIds === "string") {
        // Handle comma-separated string or single MR ID
        mrIdsArray = mrIds
          .split(",")
          .map((id) => id.trim())
          .filter((id) => id);
      } else if (Array.isArray(mrIds)) {
        // Handle array
        mrIdsArray = mrIds.filter((id) => id);
      }

      if (mrIdsArray.length > 0) {
        console.log("🔍 Looking up phone numbers for MR IDs:", mrIdsArray);

        // Fetch MR records to get their phone numbers
        const mrRecords = await MrModel.find({ MrId: { $in: mrIdsArray } })
          .select("MrId MrName PhoneNo")
          .lean();

        console.log(`📋 Found ${mrRecords.length} MR records`);

        // Extract phone numbers
        mrPhoneNumbers = mrRecords
          .filter((mr) => mr.PhoneNo && mr.PhoneNo.trim() !== "")
          .map((mr) => {
            console.log(`✅ MR ${mr.MrId} (${mr.MrName}): ${mr.PhoneNo}`);
            return mr.PhoneNo;
          });

        // Merge with directly provided phone numbers
        phoneNumbersArray = [...phoneNumbersArray, ...mrPhoneNumbers];

        console.log(
          `📞 Total phone numbers to search (from MR IDs + direct): ${phoneNumbersArray.length}`,
        );
      }
    }

    // Create variations of each phone number to handle different formats
    let phoneNumberVariations = [];
    if (phoneNumbersArray.length > 0) {
      // Examples: whatsapp:+919664629074, whatsapp:919664629074, +919664629074, 919664629074
      phoneNumbersArray.forEach((num) => {
        phoneNumberVariations.push(num); // Original format

        // If it has whatsapp: prefix
        if (num.includes("whatsapp:")) {
          const withoutPrefix = num.replace("whatsapp:", "");
          phoneNumberVariations.push(withoutPrefix);
          phoneNumberVariations.push(`whatsapp:+${withoutPrefix}`); // Add + version
          phoneNumberVariations.push(`+${withoutPrefix}`); // Just + version
        } else {
          // Add whatsapp: variations
          phoneNumberVariations.push(`whatsapp:${num}`);
          phoneNumberVariations.push(`whatsapp:+${num}`);
          phoneNumberVariations.push(`+${num}`);
        }
      });

      // Remove duplicates
      phoneNumberVariations = [...new Set(phoneNumberVariations)];
      console.log(
        "📞 Phone number variations to search:",
        phoneNumberVariations,
      );
    }

    // Calculate date ranges based on filter type
    let filterStartDate, filterEndDate;
    const now = new Date();

    switch (filterType) {
      case "today":
        filterStartDate = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
          0,
          0,
          0,
        );
        filterEndDate = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
          23,
          59,
          59,
        );
        break;

      case "yesterday":
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        filterStartDate = new Date(
          yesterday.getFullYear(),
          yesterday.getMonth(),
          yesterday.getDate(),
          0,
          0,
          0,
        );
        filterEndDate = new Date(
          yesterday.getFullYear(),
          yesterday.getMonth(),
          yesterday.getDate(),
          23,
          59,
          59,
        );
        break;

      case "last_15_days":
        filterStartDate = new Date(now);
        filterStartDate.setDate(filterStartDate.getDate() - 15);
        filterStartDate.setHours(0, 0, 0, 0);
        filterEndDate = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
          23,
          59,
          59,
        );
        break;

      case "current_month":
        filterStartDate = new Date(
          now.getFullYear(),
          now.getMonth(),
          1,
          0,
          0,
          0,
        );
        filterEndDate = new Date(
          now.getFullYear(),
          now.getMonth() + 1,
          0,
          23,
          59,
          59,
        );
        break;

      case "previous_month":
        const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        filterStartDate = new Date(
          prevMonth.getFullYear(),
          prevMonth.getMonth(),
          1,
          0,
          0,
          0,
        );
        filterEndDate = new Date(
          prevMonth.getFullYear(),
          prevMonth.getMonth() + 1,
          0,
          23,
          59,
          59,
        );
        break;

      case "custom_month":
        if (!customMonth || !customYear) {
          return res.status(400).json({
            success: false,
            message:
              "customMonth (1-12) and customYear are required for custom_month filter",
          });
        }
        const month = parseInt(customMonth) - 1; // 0-indexed
        const year = parseInt(customYear);
        filterStartDate = new Date(year, month, 1, 0, 0, 0);
        filterEndDate = new Date(year, month + 1, 0, 23, 59, 59);
        break;

      case "last_5_months":
      default:
        // Default to last 5 months
        filterStartDate = new Date(
          now.getFullYear(),
          now.getMonth() - 4,
          1,
          0,
          0,
          0,
        );
        filterEndDate = new Date(
          now.getFullYear(),
          now.getMonth() + 1,
          0,
          23,
          59,
          59,
        );
        break;
    }

    // Calculate monthly breakdown structure based on filter
    const monthsData = [];
    const currentDate = new Date();

    if (filterType === "last_5_months") {
      // Show last 5 months breakdown
      for (let i = 4; i >= 0; i--) {
        const monthDate = new Date(
          currentDate.getFullYear(),
          currentDate.getMonth() - i,
          1,
        );
        monthsData.push({
          month: monthDate.toLocaleString("en-US", {
            month: "short",
            year: "numeric",
          }),
          year: monthDate.getFullYear(),
          monthNum: monthDate.getMonth(),
          startDate: new Date(monthDate.getFullYear(), monthDate.getMonth(), 1),
          endDate: new Date(
            monthDate.getFullYear(),
            monthDate.getMonth() + 1,
            0,
            23,
            59,
            59,
          ),
        });
      }
    } else if (filterType === "last_15_days") {
      // Show daily breakdown for last 15 days
      for (let i = 14; i >= 0; i--) {
        const dayDate = new Date(now);
        dayDate.setDate(dayDate.getDate() - i);
        monthsData.push({
          month: dayDate.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
          year: dayDate.getFullYear(),
          monthNum: dayDate.getMonth(),
          startDate: new Date(
            dayDate.getFullYear(),
            dayDate.getMonth(),
            dayDate.getDate(),
            0,
            0,
            0,
          ),
          endDate: new Date(
            dayDate.getFullYear(),
            dayDate.getMonth(),
            dayDate.getDate(),
            23,
            59,
            59,
          ),
        });
      }
    } else {
      // For single day or month filters, just show one period
      monthsData.push({
        month: filterStartDate.toLocaleString("en-US", {
          month: "short",
          year: "numeric",
          ...(filterType === "today" || filterType === "yesterday"
            ? { day: "numeric" }
            : {}),
        }),
        year: filterStartDate.getFullYear(),
        monthNum: filterStartDate.getMonth(),
        startDate: filterStartDate,
        endDate: filterEndDate,
      });
    }

    // Fetch WhatsApp data with optional phone number filtering
    // Filter by both From and To fields to include conversations where the phone number appears
    let query = {};
    if (phoneNumberVariations.length > 0) {
      query.$or = [
        { From: { $in: phoneNumberVariations } },
        { To: { $in: phoneNumberVariations } },
      ];
    }

    // console.log('🔍 Query for WhatsApp data with', phoneNumberVariations.length, 'phone variations');
    const whatsappData = await Whatsapp.find(query).lean();
    // console.log(`📊 Found ${whatsappData.length} WhatsApp conversation records`);

    // Debug: Log first record's From/To if available
    if (whatsappData.length > 0) {
      // console.log('✅ Sample From:', whatsappData[0].From);
      // console.log('✅ Sample To:', whatsappData[0].To);
    } else if (phoneNumbersArray.length > 0) {
      // If no data found with phone filter, let's check what phone numbers exist in DB
      console.log(
        "⚠️ No records found with provided phone numbers. Checking database...",
      );
      const sampleDocs = await Whatsapp.find({})
        .limit(5)
        .select("From To")
        .lean();
      console.log(
        "📱 Sample phone numbers in database:",
        sampleDocs.map((d) => ({ From: d.From, To: d.To })),
      );
    }

    // Initialize summary counters
    let totalSent = 0;
    let totalReceived = 0;
    let totalDelivered = 0;
    // let totalFreeMessages = 0;
    // let totalPaidMessages = 0;
    let totalPaidMessagesDelivered = 0;
    let totalFreeMessagesDelivered = 0;

    // // Category-wise totals
    // let totalMarketing = 0;
    // let totalMarketingLite = 0;
    // let totalUtility = 0;
    // let totalService = 0;
    // let totalAuthentication = 0;
    // let totalAuthenticationInternational = 0;

    // Category-wise delivered totals
    let totalMarketingDelivered = 0;
    let totalMarketingLiteDelivered = 0;
    let totalUtilityDelivered = 0;
    let totalServiceDelivered = 0;
    let totalAuthenticationDelivered = 0;
    let totalAuthenticationInternationalDelivered = 0;

    // Paid category-wise delivered totals
    let totalPaidMarketing = 0;
    let totalPaidMarketingLite = 0;
    let totalPaidUtility = 0;
    let totalPaidAuthentication = 0;
    let totalPaidAuthenticationInternational = 0;

    // Initialize month-wise data structure
    const monthlyStats = monthsData.map((m) => ({
      month: m.month,
      sent: 0,
      received: 0,
      delivered: 0,
      freeMessages: 0,
      paidMessages: 0,
      freeMessagesDelivered: 0,
      paidMessagesDelivered: 0,
      marketing: 0,
      marketingLite: 0,
      utility: 0,
      service: 0,
      authentication: 0,
      authenticationInternational: 0,
      paidMarketing: 0,
      paidMarketingLite: 0,
      paidUtility: 0,
      paidAuthentication: 0,
      paidAuthenticationInternational: 0,
    }));

    // Debug: Track messages outside date range
    let messagesOutsideDateRange = 0;
    let messagesWithNoDate = 0;
    let messagesWithinDateRange = 0;

    // Loop through all WhatsApp data
    for (const data of whatsappData) {
      const messages = data.Messages || [];

      messages.forEach((message) => {
        const msgObj = message;
        const msgCategory =
          msgObj.messageCategory || msgObj.msgCategory || msgObj.category;
        const freeMsg =
          msgObj.isFreeMessage || msgObj.isFree || msgObj.freeMessage;
        const isPaidMessage =
          freeMsg === false ||
          freeMsg === "false" ||
          freeMsg === 0 ||
          freeMsg === "0";
        const isFreeMessage =
          freeMsg === true ||
          freeMsg === "true" ||
          freeMsg === 1 ||
          freeMsg === "1";
        const isDelivered = msgObj.status === "delivered";

        // Get message timestamp for filtering and grouping
        let msgDate = null;

        if (msgObj.timestamp) {
          // Handle Unix timestamp (could be in seconds or milliseconds)
          const timestamp =
            typeof msgObj.timestamp === "string"
              ? parseInt(msgObj.timestamp)
              : msgObj.timestamp;

          // If timestamp is in seconds (10 digits), convert to milliseconds
          if (timestamp < 10000000000) {
            msgDate = new Date(timestamp * 1000);
          } else {
            // Already in milliseconds
            msgDate = new Date(timestamp);
          }
        } else if (msgObj.createdAt) {
          msgDate = new Date(msgObj.createdAt);
        } else if (msgObj.Timestamp) {
          // Check for capital T Timestamp
          const timestamp =
            typeof msgObj.Timestamp === "string"
              ? parseInt(msgObj.Timestamp)
              : msgObj.Timestamp;
          if (timestamp < 10000000000) {
            msgDate = new Date(timestamp * 1000);
          } else {
            msgDate = new Date(timestamp);
          }
        }

        // Skip messages without valid date
        if (!msgDate || isNaN(msgDate.getTime())) {
          messagesWithNoDate++;
          return;
        }

        // Apply date filter - skip messages outside the filter range
        if (msgDate < filterStartDate || msgDate > filterEndDate) {
          messagesOutsideDateRange++;
          return;
        }

        // Message is within the filter range
        messagesWithinDateRange++;

        // Find which month/day period this message belongs to for breakdown
        let monthIndex = -1;
        monthIndex = monthsData.findIndex(
          (m) => msgDate >= m.startDate && msgDate <= m.endDate,
        );

        // Count sent messages (Admin)
        if (msgObj.userType === "Admin") {
          totalSent++;
          if (monthIndex >= 0) monthlyStats[monthIndex].sent++;
        }

        // Count received messages (User)
        if (msgObj.userType === "User") {
          totalReceived++;
          if (monthIndex >= 0) monthlyStats[monthIndex].received++;
        }

        // Count delivered messages
        if (isDelivered) {
          totalDelivered++;
          if (monthIndex >= 0) monthlyStats[monthIndex].delivered++;
        }

        // Count free and paid messages
        if (isFreeMessage) {
          // totalFreeMessages++;
          if (monthIndex >= 0) monthlyStats[monthIndex].freeMessages++;
          if (isDelivered) {
            totalFreeMessagesDelivered++;
            if (monthIndex >= 0)
              monthlyStats[monthIndex].freeMessagesDelivered++;
          }
        } else if (isPaidMessage) {
          // totalPaidMessages++;
          if (monthIndex >= 0) monthlyStats[monthIndex].paidMessages++;
          if (isDelivered) {
            totalPaidMessagesDelivered++;
            if (monthIndex >= 0)
              monthlyStats[monthIndex].paidMessagesDelivered++;
          }
        }

        // Count messages by category
        if (msgCategory === "marketing") {
          // totalMarketing++;
          if (monthIndex >= 0) monthlyStats[monthIndex].marketing++;
          if (isDelivered) {
            totalMarketingDelivered++;
          }
          if (isPaidMessage && isDelivered) {
            totalPaidMarketing++;
            if (monthIndex >= 0) monthlyStats[monthIndex].paidMarketing++;
          }
        }

        if (msgCategory === "Marketing – lite") {
          // totalMarketingLite++;
          if (monthIndex >= 0) monthlyStats[monthIndex].marketingLite++;
          if (isDelivered) {
            totalMarketingLiteDelivered++;
          }
          if (isPaidMessage && isDelivered) {
            totalPaidMarketingLite++;
            if (monthIndex >= 0) monthlyStats[monthIndex].paidMarketingLite++;
          }
        }

        if (msgCategory === "utility") {
          // totalUtility++;
          if (monthIndex >= 0) monthlyStats[monthIndex].utility++;
          if (isDelivered) {
            totalUtilityDelivered++;
          }
          if (isPaidMessage && isDelivered) {
            totalPaidUtility++;
            if (monthIndex >= 0) monthlyStats[monthIndex].paidUtility++;
          }
        }

        if (msgCategory === "service") {
          // totalService++;
          if (monthIndex >= 0) monthlyStats[monthIndex].service++;
          if (isDelivered) {
            totalServiceDelivered++;
          }
        }

        if (msgCategory === "Authentication") {
          // totalAuthentication++;
          if (monthIndex >= 0) monthlyStats[monthIndex].authentication++;
          if (isDelivered) {
            totalAuthenticationDelivered++;
          }
          if (isPaidMessage && isDelivered) {
            totalPaidAuthentication++;
            if (monthIndex >= 0) monthlyStats[monthIndex].paidAuthentication++;
          }
        }

        if (msgCategory === "Authentication – international") {
          // totalAuthenticationInternational++;
          if (monthIndex >= 0)
            monthlyStats[monthIndex].authenticationInternational++;
          if (isDelivered) {
            totalAuthenticationInternationalDelivered++;
          }
          if (isPaidMessage && isDelivered) {
            totalPaidAuthenticationInternational++;
            if (monthIndex >= 0)
              monthlyStats[monthIndex].paidAuthenticationInternational++;
          }
        }
      });
    }

    return res.status(200).json({
      success: true,
      message: "WhatsApp analytics summary fetched successfully",
      filter: {
        filterType: filterType,
        startDate: filterStartDate,
        endDate: filterEndDate,
        ...(filterType === "custom_month" && { customMonth, customYear }),
        ...(mrIdsArray.length > 0 && {
          mrIds: mrIdsArray,
          mrIdsCount: mrIdsArray.length,
          mrPhoneNumbers: mrPhoneNumbers,
        }),
        ...(phoneNumbersArray.length > 0 && {
          totalPhoneNumbers: phoneNumbersArray.length,
          phoneNumberVariations: phoneNumberVariations.length,
        }),
      },
      data: {
        overall: {
          totalSent: totalSent,
          totalReceived: totalReceived,
          totalDelivered: totalDelivered,
          totalMessages: totalSent + totalReceived,
        },
        freeVsPaid: {
          totalFreeMessagesDelivered: totalFreeMessagesDelivered,
          totalPaidMessagesDelivered: totalPaidMessagesDelivered,
        },
        categoryDelivered: {
          marketing: totalMarketingDelivered,
          marketingLite: totalMarketingLiteDelivered,
          utility: totalUtilityDelivered,
          service: totalServiceDelivered,
          authentication: totalAuthenticationDelivered,
          authenticationInternational:
            totalAuthenticationInternationalDelivered,
        },
        paidCategoryDelivered: {
          paidMarketing: totalPaidMarketing,
          paidMarketingLite: totalPaidMarketingLite,
          paidUtility: totalPaidUtility,
          paidAuthentication: totalPaidAuthentication,
          paidAuthenticationInternational: totalPaidAuthenticationInternational,
          total: totalPaidMessagesDelivered,
        },
        breakdown: monthlyStats,
        debug: {
          filterApplied: filterType,
          dateRangeStart: filterStartDate,
          dateRangeEnd: filterEndDate,
          whatsappRecordsFound: whatsappData.length,
          messagesWithinDateRange: messagesWithinDateRange,
          messagesOutsideDateRange: messagesOutsideDateRange,
          messagesWithNoDate: messagesWithNoDate,
          totalMessagesProcessed:
            messagesWithinDateRange +
            messagesOutsideDateRange +
            messagesWithNoDate,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching WhatsApp analytics summary:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

// Get all MR phone numbers
const getAllWhatsAppPhoneNumbers = async (req, res) => {
  try {
    const { adminId } = req.params;

    if (!adminId) {
      return res.status(400).json({
        success: false,
        message: "Admin ID is required",
      });
    }

    // Validate admin exists
    const adminExists = await AdminModel.findOne({ AdminId: adminId }).select(
      "_id",
    );
    if (!adminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    // Get all MR phone numbers from MrModel
    const mrUsers = await MrModel.find({})
      .select("MrId MrName PhoneNo CompanyName")
      .lean();

    // Filter out MRs without phone numbers and format the response
    const phoneNumbers = mrUsers
      .filter((mr) => mr.PhoneNo && mr.PhoneNo.trim() !== "")
      .map((mr) => ({
        phoneNumber: mr.PhoneNo,
        mrId: mr.MrId,
        name: mr.MrName,
        companyName: mr.CompanyName,
      }));

    return res.status(200).json({
      success: true,
      message: "MR phone numbers fetched successfully",
      data: {
        phoneNumbers: phoneNumbers,
        totalCount: phoneNumbers.length,
      },
    });
  } catch (error) {
    console.error("Error fetching MR phone numbers:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

// Get doctor details count from MR model with same filters as WhatsApp analytics
const getDoctorDetailsCount = async (req, res) => {
  try {
    const { adminId } = req.params;
    const {
      filterType = "last_5_months",
      customMonth,
      customYear,
      phoneNumbers,
      mrIds,
    } = req.query;

    if (!adminId) {
      return res.status(400).json({
        success: false,
        message: "Admin ID is required",
      });
    }

    // Validate admin exists using AdminId field
    const adminExists = await AdminModel.findOne({ AdminId: adminId }).select(
      "_id",
    );
    if (!adminExists) {
      return res.status(404).json({
        success: false,
        message: "Admin Not Found",
      });
    }

    // Parse phone numbers if provided
    let phoneNumbersArray = [];
    if (phoneNumbers) {
      if (typeof phoneNumbers === "string") {
        phoneNumbersArray = phoneNumbers
          .split(",")
          .map((num) => num.trim())
          .filter((num) => num);
      } else if (Array.isArray(phoneNumbers)) {
        phoneNumbersArray = phoneNumbers.filter((num) => num);
      }
    }

    // Parse MR IDs and fetch their phone numbers
    let mrIdsArray = [];
    let mrPhoneNumbers = [];
    if (mrIds) {
      if (typeof mrIds === "string") {
        mrIdsArray = mrIds
          .split(",")
          .map((id) => id.trim())
          .filter((id) => id);
      } else if (Array.isArray(mrIds)) {
        mrIdsArray = mrIds.filter((id) => id);
      }

      if (mrIdsArray.length > 0) {
        console.log("🔍 Looking up phone numbers for MR IDs:", mrIdsArray);

        const mrRecords = await MrModel.find({ MrId: { $in: mrIdsArray } })
          .select("MrId MrName PhoneNo")
          .lean();

        console.log(`📋 Found ${mrRecords.length} MR records`);

        mrPhoneNumbers = mrRecords
          .filter((mr) => mr.PhoneNo && mr.PhoneNo.trim() !== "")
          .map((mr) => {
            console.log(`✅ MR ${mr.MrId} (${mr.MrName}): ${mr.PhoneNo}`);
            return mr.PhoneNo;
          });

        phoneNumbersArray = [...phoneNumbersArray, ...mrPhoneNumbers];
        console.log(
          `📞 Total phone numbers to search: ${phoneNumbersArray.length}`,
        );
      }
    }

    // Create phone number variations for filtering
    let phoneNumberVariations = [];
    if (phoneNumbersArray.length > 0) {
      phoneNumbersArray.forEach((num) => {
        phoneNumberVariations.push(num);

        if (num.includes("whatsapp:")) {
          const withoutPrefix = num.replace("whatsapp:", "");
          phoneNumberVariations.push(withoutPrefix);
          phoneNumberVariations.push(`whatsapp:+${withoutPrefix}`);
          phoneNumberVariations.push(`+${withoutPrefix}`);
        } else {
          phoneNumberVariations.push(`whatsapp:${num}`);
          phoneNumberVariations.push(`whatsapp:+${num}`);
          phoneNumberVariations.push(`+${num}`);
        }
      });

      phoneNumberVariations = [...new Set(phoneNumberVariations)];
      console.log(
        "📞 Phone number variations to search:",
        phoneNumberVariations,
      );
    }

    // Calculate date ranges based on filter type
    let filterStartDate, filterEndDate;
    const now = new Date();

    switch (filterType) {
      case "today":
        filterStartDate = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
          0,
          0,
          0,
        );
        filterEndDate = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
          23,
          59,
          59,
        );
        break;

      case "yesterday":
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        filterStartDate = new Date(
          yesterday.getFullYear(),
          yesterday.getMonth(),
          yesterday.getDate(),
          0,
          0,
          0,
        );
        filterEndDate = new Date(
          yesterday.getFullYear(),
          yesterday.getMonth(),
          yesterday.getDate(),
          23,
          59,
          59,
        );
        break;

      case "last_15_days":
        filterStartDate = new Date(now);
        filterStartDate.setDate(filterStartDate.getDate() - 15);
        filterStartDate.setHours(0, 0, 0, 0);
        filterEndDate = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
          23,
          59,
          59,
        );
        break;

      case "current_month":
        filterStartDate = new Date(
          now.getFullYear(),
          now.getMonth(),
          1,
          0,
          0,
          0,
        );
        filterEndDate = new Date(
          now.getFullYear(),
          now.getMonth() + 1,
          0,
          23,
          59,
          59,
        );
        break;

      case "previous_month":
        const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        filterStartDate = new Date(
          prevMonth.getFullYear(),
          prevMonth.getMonth(),
          1,
          0,
          0,
          0,
        );
        filterEndDate = new Date(
          prevMonth.getFullYear(),
          prevMonth.getMonth() + 1,
          0,
          23,
          59,
          59,
        );
        break;

      case "custom_month":
        if (!customMonth || !customYear) {
          return res.status(400).json({
            success: false,
            message:
              "customMonth (1-12) and customYear are required for custom_month filter",
          });
        }
        const month = parseInt(customMonth) - 1;
        const year = parseInt(customYear);
        filterStartDate = new Date(year, month, 1, 0, 0, 0);
        filterEndDate = new Date(year, month + 1, 0, 23, 59, 59);
        break;

      case "last_5_months":
      default:
        filterStartDate = new Date(
          now.getFullYear(),
          now.getMonth() - 4,
          1,
          0,
          0,
          0,
        );
        filterEndDate = new Date(
          now.getFullYear(),
          now.getMonth() + 1,
          0,
          23,
          59,
          59,
        );
        break;
    }

    // Build MR query based on filters
    let mrQuery = {};

    // If MR IDs are provided, filter by them
    if (mrIdsArray.length > 0) {
      mrQuery.MrId = { $in: mrIdsArray };
    }

    // If phone numbers are provided, filter by them
    if (phoneNumberVariations.length > 0) {
      mrQuery.PhoneNo = { $in: phoneNumberVariations };
    }

    console.log("🔍 MR Query:", JSON.stringify(mrQuery, null, 2));

    // Get MR records with doctor details
    const mrRecords = await MrModel.find(mrQuery)
      .select("MrId MrName PhoneNo DoctorDetails")
      .lean();

    console.log(`📊 Found ${mrRecords.length} MR records`);

    // Count doctor details
    let totalDoctorDetails = 0;
    let activeDoctorDetails = 0;
    let inactiveDoctorDetails = 0;
    let doctorDetailsBySpeciality = {};
    let doctorDetailsByCity = {};
    let mrDoctorCounts = [];

    mrRecords.forEach((mr) => {
      const doctorCount = mr.DoctorDetails ? mr.DoctorDetails.length : 0;
      totalDoctorDetails += doctorCount;

      mrDoctorCounts.push({
        mrId: mr.MrId,
        mrName: mr.MrName,
        phoneNo: mr.PhoneNo,
        doctorCount: doctorCount,
      });

      if (mr.DoctorDetails && mr.DoctorDetails.length > 0) {
        mr.DoctorDetails.forEach((doctor) => {
          // Count active/inactive
          if (doctor.active === true) {
            activeDoctorDetails++;
          } else if (doctor.active === false) {
            inactiveDoctorDetails++;
          }

          // Count by speciality
          if (doctor.doctorSpeciality) {
            const speciality = doctor.doctorSpeciality
              .replace(/_/g, " ")
              .split(" ")
              .map(
                (word) =>
                  word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
              )
              .join(" ");
            doctorDetailsBySpeciality[speciality] =
              (doctorDetailsBySpeciality[speciality] || 0) + 1;
          }

          // Count by city
          if (doctor.doctorCity) {
            doctorDetailsByCity[doctor.doctorCity] =
              (doctorDetailsByCity[doctor.doctorCity] || 0) + 1;
          }
        });
      }
    });

    // Calculate monthly breakdown using submittedAt from DoctorDetails.data array
    const monthlyBreakdown = [];
    const currentDate = new Date();

    if (filterType === "last_5_months") {
      // Show last 5 months breakdown
      for (let i = 4; i >= 0; i--) {
        const monthDate = new Date(
          currentDate.getFullYear(),
          currentDate.getMonth() - i,
          1,
        );
        monthlyBreakdown.push({
          month: monthDate.toLocaleString("en-US", {
            month: "short",
            year: "numeric",
          }),
          year: monthDate.getFullYear(),
          monthNum: monthDate.getMonth(),
          startDate: new Date(monthDate.getFullYear(), monthDate.getMonth(), 1),
          endDate: new Date(
            monthDate.getFullYear(),
            monthDate.getMonth() + 1,
            0,
            23,
            59,
            59,
          ),
          submissionsCount: 0,
          uniqueDoctorsWithSubmissions: new Set(),
        });
      }
    } else if (filterType === "last_15_days") {
      // Show daily breakdown for last 15 days
      for (let i = 14; i >= 0; i--) {
        const dayDate = new Date(now);
        dayDate.setDate(dayDate.getDate() - i);
        monthlyBreakdown.push({
          month: dayDate.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
          year: dayDate.getFullYear(),
          monthNum: dayDate.getMonth(),
          dayNum: dayDate.getDate(),
          startDate: new Date(
            dayDate.getFullYear(),
            dayDate.getMonth(),
            dayDate.getDate(),
            0,
            0,
            0,
          ),
          endDate: new Date(
            dayDate.getFullYear(),
            dayDate.getMonth(),
            dayDate.getDate(),
            23,
            59,
            59,
          ),
          submissionsCount: 0,
          uniqueDoctorsWithSubmissions: new Set(),
        });
      }
    } else {
      // For single day or month filters
      monthlyBreakdown.push({
        month: filterStartDate.toLocaleString("en-US", {
          month: "short",
          year: "numeric",
          ...(filterType === "today" || filterType === "yesterday"
            ? { day: "numeric" }
            : {}),
        }),
        year: filterStartDate.getFullYear(),
        monthNum: filterStartDate.getMonth(),
        startDate: filterStartDate,
        endDate: filterEndDate,
        submissionsCount: 0,
        uniqueDoctorsWithSubmissions: new Set(),
      });
    }

    // Count patient screenings by period using submittedAt from DoctorDetails.data
    let totalPatientsScreened = 0;
    let totalDoctorsWithScreenings = new Set();
    let uniquePatients = new Set();
    let screeningsByType = {};

    mrRecords.forEach((mr) => {
      if (mr.DoctorDetails && mr.DoctorDetails.length > 0) {
        mr.DoctorDetails.forEach((doctor) => {
          if (doctor.data && doctor.data.length > 0) {
            doctor.data.forEach((dataItem) => {
              totalPatientsScreened++;

              // Track screening type
              if (dataItem.type) {
                screeningsByType[dataItem.type] =
                  (screeningsByType[dataItem.type] || 0) + 1;
              }

              // Track unique patients by phone number
              if (dataItem.formData && dataItem.formData.patientPhoneNo) {
                uniquePatients.add(dataItem.formData.patientPhoneNo);
              }

              // Get submission date
              let submissionDate = null;
              if (dataItem.submittedAt) {
                submissionDate = new Date(dataItem.submittedAt);
              }

              // Find which period this screening belongs to
              if (submissionDate && !isNaN(submissionDate.getTime())) {
                const periodIndex = monthlyBreakdown.findIndex(
                  (period) =>
                    submissionDate >= period.startDate &&
                    submissionDate <= period.endDate,
                );

                if (periodIndex >= 0) {
                  monthlyBreakdown[periodIndex].submissionsCount++;
                  // Track unique doctors with screenings
                  const doctorKey = `${doctor.doctorName}_${doctor.doctorPhoneNo}`;
                  monthlyBreakdown[
                    periodIndex
                  ].uniqueDoctorsWithSubmissions.add(doctorKey);
                  totalDoctorsWithScreenings.add(doctorKey);
                }
              }
            });
          }
        });
      }
    });

    // Clean up the monthly breakdown for response (convert Set to count)
    const cleanedMonthlyBreakdown = monthlyBreakdown.map((period) => ({
      month: period.month,
      patientsScreened: period.submissionsCount,
      doctorsWithScreenings: period.uniqueDoctorsWithSubmissions.size,
    }));

    return res.status(200).json({
      success: true,
      message: "Doctor details and patient screening data fetched successfully",
      filter: {
        filterType: filterType,
        startDate: filterStartDate,
        endDate: filterEndDate,
        ...(filterType === "custom_month" && { customMonth, customYear }),
        ...(mrIdsArray.length > 0 && {
          mrIds: mrIdsArray,
          mrIdsCount: mrIdsArray.length,
          mrPhoneNumbers: mrPhoneNumbers,
        }),
        ...(phoneNumbersArray.length > 0 && {
          totalPhoneNumbers: phoneNumbersArray.length,
          phoneNumberVariations: phoneNumberVariations.length,
        }),
      },
      data: {
        summary: {
          totalMRs: mrRecords.length,
          totalDoctorDetails: totalDoctorDetails,
          activeDoctorDetails: activeDoctorDetails,
          inactiveDoctorDetails: inactiveDoctorDetails,
          totalPatientsScreened: totalPatientsScreened,
          uniquePatientsScreened: uniquePatients.size,
          doctorsWithScreenings: totalDoctorsWithScreenings.size,
          averageDoctorsPerMR:
            mrRecords.length > 0
              ? (totalDoctorDetails / mrRecords.length).toFixed(2)
              : 0,
          averageScreeningsPerDoctor:
            totalDoctorDetails > 0
              ? (totalPatientsScreened / totalDoctorDetails).toFixed(2)
              : 0,
          averageScreeningsPerPatient:
            uniquePatients.size > 0
              ? (totalPatientsScreened / uniquePatients.size).toFixed(2)
              : 0,
        },
        breakdown: {
          bySpeciality: doctorDetailsBySpeciality,
          byCity: doctorDetailsByCity,
          byScreeningType: screeningsByType,
          monthly: cleanedMonthlyBreakdown,
        },
        mrDetails: mrDoctorCounts,
        debug: {
          filterApplied: filterType,
          mrQuery: mrQuery,
          mrRecordsFound: mrRecords.length,
          totalPatientsScreenedProcessed: totalPatientsScreened,
          uniquePatientsFound: uniquePatients.size,
          uniqueDoctorsWithScreenings: totalDoctorsWithScreenings.size,
          dateRangeStart: filterStartDate,
          dateRangeEnd: filterEndDate,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching doctor details count:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

const getAllPhoneNumbers = async (req, res) => {
  try {
    // Fetch all MR records using .lean() to get plain JavaScript objects
    const mrRecords = await MrModel.find({}).lean();

    console.log(`Total MR Records found: ${mrRecords.length}`);

    // Initialize arrays to store phone numbers
    let doctorPhoneNumbers = [];
    let patientPhoneNumbers = [];
    let mrPhoneNumbers = [];

    // Loop through each MR record
    mrRecords.forEach((mr, mrIndex) => {
      // 1. Get MR Phone Number (outermost PhoneNo) with MR ID
      if (mr.PhoneNo) {
        mrPhoneNumbers.push({
          mrId: mr.MrId,
          mrName: mr.MrName,
          phoneNo: mr.PhoneNo,
        });
      }

      // 2. Get Doctor Phone Numbers from DoctorDetails
      if (mr.DoctorDetails && mr.DoctorDetails.length > 0) {
        mr.DoctorDetails.forEach((doctor, doctorIndex) => {
          // Get doctor phone number
          if (doctor.doctorPhoneNo) {
            doctorPhoneNumbers.push(doctor.doctorPhoneNo);
          }

          // 3. Get Patient Phone Numbers from data array inside DoctorDetails
          // console.log(`MR[${mrIndex}] Doctor[${doctorIndex}] has data array:`, doctor.data ? doctor.data.length : 0);

          if (
            doctor.data &&
            Array.isArray(doctor.data) &&
            doctor.data.length > 0
          ) {
            doctor.data.forEach((dataItem, dataIndex) => {
              // console.log(`MR[${mrIndex}] Doctor[${doctorIndex}] Data[${dataIndex}]:`, JSON.stringify(dataItem.formData));

              // Patient phone number is at the same level as riskScore and riskCategory
              const phoneNo = dataItem.patientPhoneNo;
              // console.log(`Checking patientPhoneNo at data item level: ${phoneNo}`);

              if (phoneNo) {
                // console.log(`✓ Found patient phone number: ${phoneNo}`);
                patientPhoneNumbers.push(phoneNo);
              } else {
                // console.log(`✗ No patientPhoneNo found at data item level`);
                // Also check in formData as fallback
                if (dataItem.formData && dataItem.formData.patientPhoneNo) {
                  const formDataPhone = dataItem.formData.patientPhoneNo;
                  // console.log(`✓ Found patient phone number in formData (fallback): ${formDataPhone}`);
                  patientPhoneNumbers.push(formDataPhone);
                }
              }
            });
          }
        });
      }
    });

    // Return the collected phone numbers
    return res.status(200).json({
      success: true,
      message: "Phone numbers fetched successfully",
      data: {
        doctorPhoneNumbers: doctorPhoneNumbers,
        patientPhoneNumbers: patientPhoneNumbers,
        mrPhoneNumbers: mrPhoneNumbers,
        counts: {
          totalDoctorPhoneNumbers: doctorPhoneNumbers.length,
          totalPatientPhoneNumbers: patientPhoneNumbers.length,
          totalMrPhoneNumbers: mrPhoneNumbers.length,
        },
      },
    });
  } catch (error) {
    console.error("Error fetching phone numbers:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

//end

//===========================Doctor Dashboard =============================================

const doctorDashboard = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 50,
      status,
      phoneNumber,
      videoType,
      startDate,
      endDate,
    } = req.query;

    const query = {};

    // Add filters
    if (status) query.status = status;
    if (phoneNumber) query.phoneNumber = phoneNumber;
    if (videoType) query.videoType = videoType;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      iCreateVideoLog
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      iCreateVideoLog.countDocuments(query),
    ]);

    // Calculate statistics
    const stats = await iCreateVideoLog.aggregate([
      { $match: query },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          avgProcessingTime: { $avg: "$processingDuration" },
          avgFileSize: { $avg: "$fileSizeMB" },
        },
      },
    ]);

    res.json({
      success: true,
      data: {
        logs,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / limit),
        },
        statistics: stats,
      },
    });
  } catch (error) {
    console.error("Error fetching video logs:", error);
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
};

const createLesioFlow = async (req, res) => {
  try {
    const mode = req.query.mode === "company" ? "company" : "demo";
    const { decryptedBody, aesKeyBuffer, initialVectorBuffer } = decryptRequest(
      req.body,
      getPrivateKey(mode),
    );
    const { version, action, flow_token } = decryptedBody;

    // Handle ping request
    if (action === "ping") {
      const response = encryptResponse(
        { version, data: { status: "active" } },
        aesKeyBuffer,
        initialVectorBuffer,
      );
      return res.send(response);
    }

    if (flow_token === "LESIO") {
      if (action === "INIT") {
        const response = encryptResponse(
          {
            ...SCREEN_RESPONSES.USER_FORM,
            data: {
              ...SCREEN_RESPONSES.USER_FORM.data,
              is_location_enabled: false,
            },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.send(response);
      }

      if (action === "data_exchange") {
        const formData = decryptedBody.data;

        // Validation
        if (
          !formData?.dryness ||
          !formData?.pain ||
          !formData?.ulcers ||
          !formData?.ulcer_size ||
          !formData?.burning ||
          !formData?.mouth_opening ||
          !formData?.patches ||
          !formData?.smoking ||
          !formData?.tobacco_years ||
          !formData?.betel_nut ||
          !formData?.alcohol
        ) {
          const errorResponse = encryptResponse(
            {
              screen: "ERROR_SCREEN",
              data: { message: "All required fields must be completed" },
            },
            aesKeyBuffer,
            initialVectorBuffer,
          );
          return res.status(400).send(errorResponse);
        }

        // Store in global storage for lesiometer - 2026-01-22
        if (!global.tempLesioStore) {
          global.tempLesioStore = [];
        }

        global.tempLesioStore.push({
          sessionKey: `lesio_${Date.now()}_${Math.random()
            .toString(36)
            .substr(2, 9)}`,
          formData: formData,
          status: "data_submitted",
          timestamp: new Date(),
        });

        console.log(
          "📦 LESIO form data stored (lesiometer - 2026-01-22):",
          formData,
        );

        const successResponse = encryptResponse(
          {
            screen: "COMPLETE",
            data: {
              message: "You've successfully submitted the assessment!",
            },
          },
          aesKeyBuffer,
          initialVectorBuffer,
        );
        return res.status(200).send(successResponse);
      }

      // fallback invalid request
      const errorResponse = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: { message: "Invalid request" },
        },
        aesKeyBuffer,
        initialVectorBuffer,
      );
      return res.send(errorResponse);
    }
  } catch (error) {
    console.error("Error in LESIO flow:", error);

    let response;
    try {
      response = encryptResponse(
        {
          screen: "ERROR_SCREEN",
          data: { message: "Internal Server Error" },
        },
        aesKeyBuffer,
        initialVectorBuffer,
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

const sendLesioHindFlow = async (
  recipientPhoneNumber,

  patientName,

  messages,

  value, // ✅ RENAME FROM 'statuses' TO 'value'
) => {
  const LESIO_FLOW_ID = "1558175968824129";

  try {
    console.log(
      `🦷 Starting Hindi Oral Lesion assessment for ${patientName} (${recipientPhoneNumber})`,
    );

    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,

      {
        messaging_product: "whatsapp",

        recipient_type: "individual",

        to: recipientPhoneNumber,

        type: "interactive",

        interactive: {
          type: "flow",

          body: {
            text: "Hindi Oral Lesion Risk Assessment Initiated.",
          },

          action: {
            name: "flow",

            parameters: {
              flow_message_version: "3",

              flow_token: "LESIO",

              flow_id: LESIO_FLOW_ID,

              flow_cta: "Start Assessment",

              flow_action: "navigate",

              flow_action_payload: {
                screen: "USER_FORM",

                data: {
                  patient_name: patientName,

                  phone_number: recipientPhoneNumber.replace(/^91/, ""),

                  timestamp: Date.now(),
                },
              },
            },
          },
        },
      },

      {
        headers: {
          Authorization: `Bearer ${systemToken}`,

          "Content-Type": "application/json",
        },
      },
    );

    console.log("✅ Hindi Lesion flow sent successfully");

    const whatsappMessageId = response.data.messages[0].id;

    console.log(`📤 Hindi Lesion flow message sent - ID: ${whatsappMessageId}`);

    const newMessage = {
      timestamp: Math.floor(Date.now() / 1000).toString(),

      body: `*Interactive Flow*`,

      id: whatsappMessageId,

      userType: "Admin",

      statusId: whatsappMessageId,

      status: "sent",

      messageCategory: null,

      conversationOrigin: null,

      isBillable: null,

      conversationId: null,

      pricingModel: null,

      isFreeMessage: null,

      messageCharge: 0,

      pricingUpdated: false,
    };

    await Whatsapp.findOneAndUpdate(
      { From: recipientPhoneNumber },

      {
        $push: { Messages: newMessage, msgCount: newMessage },

        $set: { lastTimeStamp: newMessage.timestamp },
      },

      { upsert: true, new: true },
    );

    console.log("💾 Hindi Lesion flow message saved to database");

    return response.data;
  } catch (error) {
    console.error(
      "❌ Error sending Lesion flow:",

      error.response?.data || error.message,
    );

    // Fallback message - now with correct 'value' parameter

    await sendWhatsAppMessage(
      messages,

      value, // ✅ NOW THIS IS THE FULL VALUE OBJECT

      `❌ *Oral Lesion Assessment Error*\n\nUnable to start the oral lesion assessment right now. Please try again later or contact support.`,
    );

    throw error;
  }
};

const sendLesioEngFlow = async (
  recipientPhoneNumber,

  patientName,

  messages,

  value, // ✅ RENAME FROM 'statuses' TO 'value'
) => {
  const LESIO_FLOW_ID = "1405685061027338";

  try {
    console.log(
      `🦷 Starting Oral Lesion assessment for ${patientName} (${recipientPhoneNumber})`,
    );

    const response = await axios.post(
      `https://graph.facebook.com/v23.0/${PHONE_ID}/messages`,

      {
        messaging_product: "whatsapp",

        recipient_type: "individual",

        to: recipientPhoneNumber,

        type: "interactive",

        interactive: {
          type: "flow",

          body: {
            text: "Oral Lesion Risk Assessment Initiated.",
          },

          action: {
            name: "flow",

            parameters: {
              flow_message_version: "3",

              flow_token: "LESIO",

              flow_id: LESIO_FLOW_ID,

              flow_cta: "Start Assessment",

              flow_action: "navigate",

              flow_action_payload: {
                screen: "USER_FORM",

                data: {
                  patient_name: patientName,

                  phone_number: recipientPhoneNumber.replace(/^91/, ""),

                  timestamp: Date.now(),
                },
              },
            },
          },
        },
      },

      {
        headers: {
          Authorization: `Bearer ${systemToken}`,

          "Content-Type": "application/json",
        },
      },
    );

    console.log("✅ Lesion flow sent successfully");

    const whatsappMessageId = response.data.messages[0].id;

    console.log(`📤 Lesion flow message sent - ID: ${whatsappMessageId}`);

    const newMessage = {
      timestamp: Math.floor(Date.now() / 1000).toString(),

      body: `*Interactive Flow*`,

      id: whatsappMessageId,

      userType: "Admin",

      statusId: whatsappMessageId,

      status: "sent",

      messageCategory: null,

      conversationOrigin: null,

      isBillable: null,

      conversationId: null,

      pricingModel: null,

      isFreeMessage: null,

      messageCharge: 0,

      pricingUpdated: false,
    };

    await Whatsapp.findOneAndUpdate(
      { From: recipientPhoneNumber },

      {
        $push: { Messages: newMessage, msgCount: newMessage },

        $set: { lastTimeStamp: newMessage.timestamp },
      },

      { upsert: true, new: true },
    );

    console.log("💾 Lesion flow message saved to database");

    return response.data;
  } catch (error) {
    console.error(
      "❌ Error sending Lesion flow:",

      error.response?.data || error.message,
    );

    // Fallback message - now with correct 'value' parameter

    await sendWhatsAppMessage(
      messages,

      value, // ✅ NOW THIS IS THE FULL VALUE OBJECT

      `❌ *Oral Lesion Assessment Error*\n\nUnable to start the oral lesion assessment right now. Please try again later or contact support.`,
    );

    throw error;
  }
};

const resetAllDailyData = async (mode = "demo") => {
  try {
    const { getModels } = require("../config/multidb");
    const { MrModel, DoctorConsent } = getModels(
      mode === "company" ? "company" : "demo",
    );

    console.log(`🌙 [${mode}] Starting nightly reset...`);

    // 1. Deactivate all doctors in all MRs
    const mrs = await MrModel.find({
      $or: [{ "DoctorDetails.active": true }, { "sessionData.isActive": true }],
    });

    for (const mr of mrs) {
      if (Array.isArray(mr.DoctorDetails)) {
        mr.DoctorDetails.forEach((doctor) => {
          doctor.active = false;
        });
      }

      // 2. Clear session data
      mr.sessionData = {
        loginTime: null,
        expiryTime: null,
        isActive: false,
      };

      await mr.save();
    }

    console.log(
      `✅ [${mode}] Deactivated doctors & cleared sessions for ${mrs.length} MRs`,
    );

    // 3. Deactivate all doctor consents
    const consentResult = await DoctorConsent.updateMany(
      { isActive: true },
      {
        isActive: false,
        deactivatedAt: new Date(),
        deactivatedReason: "nightly_reset",
      },
    );

    console.log(
      `✅ [${mode}] Deactivated ${consentResult.modifiedCount} doctor consents`,
    );

    console.log(`🌙 [${mode}] Nightly reset complete`);
  } catch (error) {
    console.error(`❌ [${mode}] Error in nightly reset:`, error);
  }
};

// Runs every night at 11:59 PM
cron.schedule(
  "59 23 * * *",
  async () => {
    console.log("🌙 Running nightly data reset...");
    await resetAllDailyData("demo");
    await resetAllDailyData("company");
  },
  {
    timezone: "Asia/Kolkata", // ← add this
  },
);

cron.schedule("0 * * * *", async () => {
  console.log("🔄 Running hourly session cleanup...");
  await checkAllExpiredSessions("demo");
  await checkAllExpiredSessions("company");
});

// checkAllExpiredSessions('demo');
// checkAllExpiredSessions('company');
// At the bottom of the file, before module.exports
(async () => {
  try {
    await Whatsapp.createIndexes([
      { From: 1 },
      { lastTimeStamp: -1 },
      { "Messages.id": 1 },
      { "CampaignDetails.campaignName": 1 },
    ]);
    console.log("✅ Database indexes created successfully");
  } catch (error) {
    console.error("❌ Error creating indexes:", error);
  }
})();

module.exports = {
  getFlowsByAdmin,
  createAdmin,
  adminLogin,
  getAllUserData,
  GetAllUsersNo,
  getEachUserMessages,
  ReplyToMessages,
  webHooksToSendMessages,
  getAllWebhooks,
  ReplyParticularMessage,
  SendMediaToNumber,
  FailedMessages,
  TotalUnreadMessages,
  FetchAllTemplates,
  deleteTemplateByName,
  createTemplateWithImage,
  sendAnyTemplates,
  createTemplate,
  getTemplateDataFromMediaUrl,
  handleGetAllUserContacts,
  handleAddContactListByAdmin,
  handleUpdateUserDetails,
  handleCreateNewContact,
  handleDeleteParticularContactDetails,
  handleCreateCampaign,
  handleGetAllCreatedCampaign,
  handleAddGroupContactListByAdmin,
  // handleGetContactDetailsUsingMobile,
  handleRetrySendingTemplates,
  handleGetSingleCampaignDetails,
  handleGetSingleTemplateDetails,
  handleGetAllContactsWithoutPagination,
  handleAddFlows,
  handleDeleteParticularGroup,
  handleAddQuestions,
  handleGetQuizReports,
  GetRecentContacts,
  handleAddReplyMessagesClient,
  handleGetAllReplyMessges,
  handleAddNumberToBlackList,
  handleCheckBlackListed,
  createiCreateImageCard,
  handleGetIcreateReports,
  handleCreateFraminghamRiskScore,
  getDistinctGroups,
  getAllUniqueDesignations,
  getAllUniqueCompanyNames,
  getAllUniqueCampaigns,
  addMr,
  createSignIn,
  createAscvdFlow,
  createCopdFlow,
  addDoctorDetails,
  createGerdFlow,
  createGerdFssgFlow,
  createOsdiFlow,
  createBfiFlow,
  createIronDefFlow,
  generateDemoVideoLink,
  serveDemoVideoPage,
  serveDemoVideo,
  //createDiwaliGreeting,
  generateDoctorConsentQR,
  uploadTemplateMediaToS3Uploads,
  getAllDiwaliGreetings,
  getDiwaliStats,
  sendWhatsAppMessage,
  decryptRequest,
  encryptResponse,
  papdemo,
  getWhatsAppAnalytics,
  getWhatsAppAnalyticsSummary,
  getDoctorDetailsCount,
  getAllWhatsAppPhoneNumbers,
  getAllPhoneNumbers,
  doctorDashboard,
  getFlowById,
  createLesioFlow,
  updateFlowTrigger,
  updateFlowSettings,
  uploadFlowThumbnail,
  deleteFlow,
  deleteFlowSimple,
  syncTemplates,
  getConsentByPhone,
  getDistinctCampaignsWithStatus,
  createRetryMessageRecord,
  handleAddTagToContacts,
  handleGetAllUniqueTags 
};
