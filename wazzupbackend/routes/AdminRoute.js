  const express = require("express");
  const multer = require("multer");
  const fs = require("fs");
  const path = require("path");

  const { getModels } = require("../config/multidb");
  const { s3_uploads } = require("../Middlewares/uploadMiddleware");

  // Import the upload middleware for backward compatibility
  // This is kept for routes that use the old 'upload' variable
  const upload = multer({ dest: "uploads/" });

  // Remove the duplicate storage configuration since we're using s3_uploads from middleware
  // The wazzupUploadImages path is already defined in uploadMiddleware.js

  module.exports = {
    upload,        // For backward compatibility
    s3_uploads     // For new routes
  };


  const {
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
    generateDoctorConsentQR,
  //  createDiwaliGreeting,
    uploadTemplateMediaToS3Uploads,
    getAllDiwaliGreetings,
    getDiwaliStats,
    papdemo,
    getWhatsAppAnalytics,
    getWhatsAppAnalyticsSummary,
    getDoctorDetailsCount,
    getAllWhatsAppPhoneNumbers,
    getAllPhoneNumbers,
    doctorDashboard,
    getFlowsByAdmin,
    createLesioFlow,
    getFlowById,
    updateFlowTrigger,
    updateFlowSettings,
    uploadFlowThumbnail,
    deleteFlow,
    deleteFlowSimple,
    syncTemplates,
    getConsentByPhone,
    getDistinctCampaignsWithStatus,
    handleAddTagToContacts,
    handleGetAllUniqueTags 
  } = require("../Controllers/AdminController");
  const { createImageFlow } = require('../Controllers/iCreateImage');
  const {createDoctorVideoFlow, createKidneyVideoFlow} = require('../Controllers/iCreateVideo');
  const router = express.Router();



// router.get("/syncTemplate", syncTemplates);

router.post("/sync-templates/:adminId", syncTemplates);
  router.post("/createAdmin", createAdmin);

  router.post("/login-admin", adminLogin);

  router.get("/allUserData/:adminId", getAllUserData);

  router.get("/allUsersNo/:adminId", GetAllUsersNo);

  router.patch("/userMessages/:adminId/:msgId", getEachUserMessages);

  router.post("/replyToMessages/:adminId", ReplyToMessages);

  router.post("/replyParticularMessage/:adminId", ReplyParticularMessage);

  router.post("/webhook", webHooksToSendMessages);

  router.get("/webhook", getAllWebhooks);

  router.post("/sendMediaToNumber/:adminId",s3_uploads.single("file"),SendMediaToNumber);

  router.get("/FaliedMessages/:adminId",FailedMessages);

  router.get("/totalUnreadMessages/:adminId",TotalUnreadMessages);

  router.get("/fetchAllTemplates/:adminId",FetchAllTemplates);

  router.delete("/delete-template/:name/:id",deleteTemplateByName);

  router.post("/create-utility-template",createTemplateWithImage);

  router.post("/send-Template/:adminId",sendAnyTemplates);

  router.post("/create-template/:adminId",createTemplate);

  router.post("/upload-media", s3_uploads.single('file'), uploadTemplateMediaToS3Uploads);

  router.get("/getTemplateData/:adminId/:mediaUrl", getTemplateDataFromMediaUrl);
// Add this to your routes file
// router.post("/api/admin/sync-templates/:adminId", syncTemplates);
// Add this route
router.get('/getConsentByPhone/:phoneNumber', getConsentByPhone);

  //Get Contact List Present in Database 
  router.get("/getAllUserContacts/:adminId",handleGetAllUserContacts);

  //Get All Contact Details
  router.get("/getAllUserContactsFull/:userId", handleGetAllContactsWithoutPagination);

  router.post("/addTagToContacts/:adminId", handleAddTagToContacts )
router.get(
  "/getAllUniqueTags/:adminId",
  handleGetAllUniqueTags 
);

  //Upload Contact List Using Excel
  router.post("/addContactListByAdmin/:adminId",upload.single("file"),handleAddContactListByAdmin);

  //Update Contact List Data
  router.patch("/updateUserDetails/:adminId/:userId",handleUpdateUserDetails);

  //Create New Contact
  router.post("/CreateNewContact/:adminId",handleCreateNewContact);

  //Delete Any Contact Details
  router.delete("/deleteParticularContactDetails/:adminId/:userId",handleDeleteParticularContactDetails);



  //Campaign Routes 
  router.post("/create-Campaign/:adminId",handleCreateCampaign);

  //Get All Campaign 
  router.get('/getAll-createdCampaign/:adminId',handleGetAllCreatedCampaign);


  //Upload Group Contact List Using Excel
  router.post("/addGroupContactListByAdmin/:adminId",upload.single("file"),handleAddGroupContactListByAdmin);


  //Get Contact Details Using Mobile No
  // router.get("/getContactDetailsUsingMobile/:adminId/:mobileNo",handleGetContactDetailsUsingMobile);
  
  //Retry Sending Message Again
  router.post("/retrySendingTemplate/:adminId",handleRetrySendingTemplates);


  //Get Single Campaign Details
  router.get("/SigleCampaignDetails/:adminId",handleGetSingleCampaignDetails);


  //Get Single Template From Whatsapp Official Api
  router.get("/getSingleTemplateDetails/:adminId/:templateName",handleGetSingleTemplateDetails);

  //Store Flow Details IN DB
  router.post("/addFlows/:adminId",handleAddFlows);
  router.get("/flow/:flowId", getFlowById);
  router.get("/flows/:adminId", getFlowsByAdmin);
  router.put("/flow/:flowId", updateFlowTrigger);
  router.put("/flow/:flowId/settings", updateFlowSettings);
  router.post("/flow/:flowId/upload-thumbnail", s3_uploads.single("thumbnail"), uploadFlowThumbnail);
  // To (match your frontend URL: /api/admin/flow/:flowId):
  router.delete('/admin/flow/:flowId', deleteFlow);
  // Keep this one for admin-specific deletion if needed
  router.delete('/admin/:adminId/flow/:flowId', deleteFlow);



  //Delete Particular GroupName From Whatsapp
  router.delete("/deleteParticularGroup/:adminId",handleDeleteParticularGroup);




  //Add Question Route
  router.post("/questionAdd/:adminId",handleAddQuestions);


  //Get Quiz Reports
  router.get("/getQuizReports/:adminId",handleGetQuizReports);



  //Get Recent Contact Details
  router.get("/getRecentContactDetails/:adminId",GetRecentContacts);

  //Reply message to the Client Add
  router.post("/addReplyMessagesClient/:adminId",handleAddReplyMessagesClient);

  //Getting All Reply Messages 
  router.get("/getAllReplyMessages/:adminId",handleGetAllReplyMessges);


  //Whatsapp api icreate-image 
  router.post("/icreateImage", upload.single("image"), createiCreateImageCard);


  //IcreateImage Report Api
  router.get("/getIcreateReports",handleGetIcreateReports);


  //Whatsapp api Framingham
  router.post("/framingham_riskScores", handleCreateFraminghamRiskScore);


  //Get All Groups From Contacts
  router.get("/getDistinctGroups", getDistinctGroups);


  // Bulk delete selected contacts (by phone numbers in `From`)
  router.delete("/deleteSelectedContacts/:adminId", async (req, res) => {
    try {
      const { adminId } = req.params;
      const { dbType } = req.query;

      if (!adminId) {
        return res.status(400).json({ message: "adminId is required" });
      }
      if (!dbType) {
        return res.status(400).json({ message: "dbType is required" });
      }

      const phoneNumbers = Array.isArray(req.body?.phoneNumbers)
        ? req.body.phoneNumbers
        : [];

      if (phoneNumbers.length === 0) {
        return res.status(400).json({ message: "phoneNumbers is required" });
      }

      const { Whatsapp } = getModels(dbType);

      const result = await Whatsapp.deleteMany({
        From: { $in: phoneNumbers },
      });

      return res.json({ deletedCount: result?.deletedCount ?? 0 });
    } catch (err) {
      console.error("deleteSelectedContacts error:", err);
      return res.status(500).json({ message: err?.message || "Internal server error" });
    }
  });

  //Get Unique Company Names
  router.get("/getAllUniqueCompanyNames/:id", getAllUniqueCompanyNames);

// Get Distinct Campaigns with Status Filter
router.get("/getDistinctCampaignsWithStatus/:id", getDistinctCampaignsWithStatus);
  //Get Unique Company Designations
  router.get("/getAllUniqueDesignations/:id", getAllUniqueDesignations);

  router.get("/getDistinctCampaigns/:id", getAllUniqueCampaigns);

  router.post("/add-mr", addMr);
  //router.post("/create-sign-in",createSignIn );
  router.post("/create-sign-in", (req, res, next) => {
    console.log("🚨 /create-sign-in ROUTE HIT at", new Date().toISOString());
    next();
  }, createSignIn);

  //Whatsapp api for Ascvd-flow
  router.post("/ascvdFlow", createAscvdFlow);

  //Whatsapp api for COPD-Flow
  router.post("/copdFlow", createCopdFlow);

  router.post("/gerdFlow", createGerdFlow);

  router.post("/gerdFssgFlow", createGerdFssgFlow);

  //Add Doctor in Mrs
  router.post("/add-doc-details",addDoctorDetails);

  router.post("/osdiFlow", createOsdiFlow);
  router.post("/bfiFlow",createBfiFlow)
  router.post("/ironFlow",createIronDefFlow)



  router.post("/generate-demo-link", generateDemoVideoLink);
  router.get("/demo/:token/stream", serveDemoVideo);
  router.get("/demo/:token", serveDemoVideoPage);

  router.get('/wazzuppap/doctorconsent', generateDoctorConsentQR);


  //router.post("/diwali-flow", createDiwaliGreeting);

  router.get("/getAllDiwaliGreetings",getAllDiwaliGreetings);

  router.get("/getDiwaliStats",getDiwaliStats);

  router.get("/papdemo", papdemo);

  //Preeti - Admin Dasboard & campaigns
  //Get WhatsApp Analytics
  router.get("/whatsapp-analytics/:adminId", getWhatsAppAnalytics);

  //Get WhatsApp Analytics Summary (Aggregated with filters and phone number filtering)
  router.get("/whatsapp-analytics-summary/:adminId", getWhatsAppAnalyticsSummary);

  //Get Doctor Details Count (with same filters as WhatsApp analytics)
  router.get("/doctor-details-count/:adminId", getDoctorDetailsCount);

  //Get All MR Phone Numbers (for filtering analytics)
  router.get("/whatsapp-phone-numbers/:adminId", getAllWhatsAppPhoneNumbers);

  //Get All Phone Numbers from MrModel
  router.get("/getAllPhoneNumbers", getAllPhoneNumbers);
  router.post('/createImageFlow', createImageFlow);
  router.post('/createKidneyVideo', createKidneyVideoFlow);
  router.post('/createDoctorVideo', createDoctorVideoFlow);


  //======================doctor dashboard ===================

  router.get("/docStat", doctorDashboard);


  //=================lesiometer=================
  router.post("/lesioFlow", createLesioFlow);


  module.exports = router;
