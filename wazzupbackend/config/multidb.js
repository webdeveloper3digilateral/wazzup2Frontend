const mongoose = require('mongoose');
const FlowModel = require("../Models/FlowModel");

// Get flow schema helper
const getFlowSchema = () => {
  return FlowModel.schema || new mongoose.Schema({
    name: String,
    steps: Array,
    status: String
  });
};

let demoDb = null;
let companyDb = null;

// Store schemas to reuse across connections
const schemas = {};

// Function to get or create schemas
const getSchemas = () => {
  if (Object.keys(schemas).length === 0) {
    // Define Mr Schema with ALL fields
    schemas.Mr = new mongoose.Schema({
      MrId: { type: String, required: true, unique: true },
      MrName: { type: String, required: true },
      Password: { type: String, required: true },
      CompanyName: { type: String },
      PhoneNo: { type: String },
      HQ: { type: String }, // ✅ Added
      Region: { type: String }, // ✅ Added
      Designation: { type: String }, // ✅ Added
      DoctorDetails: { type: mongoose.Schema.Types.Mixed, default: [] },
      sessionData: {
        loginTime: Date,
        expiryTime: Date,
        isActive: { type: Boolean, default: false }
      }
    }, { timestamps: true });

    // Define Whatsapp Schema
    schemas.Whatsapp = new mongoose.Schema({
      From: { type: String, required: true },
      To: { type: String },
      profile: { type: String },
      Name: { type: String },
      Messages: { type: Array, default: [] },
      lastTimeStamp: { type: String },
      adminReadLast: { type: Boolean, default: true },
      msgCount: { type: Array, default: [] },
      tags: { type: Array, default: [] },
      CompanyName: { type: String },
      Designation: { type: String },
      PersonalEmail: { type: String },
      CompanyEmail: { type: String },
      CampaignDetails: { type: Array, default: [] },
      GroupName: { type: Array, default: [] }
    }, { timestamps: true });

    // Define DoctorConsent Schema
    schemas.DoctorConsent = new mongoose.Schema({
      phoneNumber: { type: String, required: true },
      doctorName: { type: String, required: true },
      companyName: { type: String },
      consentMessage: { type: String },
      mrPhoneNumber: { type: String },
      consentStatus: { type: String, enum: ['pending', 'approved', 'declined'], default: 'pending' },
      uniqueConsentId: { type: String, unique: true },
      isActive: { type: Boolean, default: false },
      consentGivenAt: Date,
      deactivatedAt: Date,
      deactivatedReason: String
    }, { timestamps: true });

    // Define User Schema
    schemas.User = new mongoose.Schema({
      Name: { type: String },
      MotherName: { type: String },
      Phone: { type: String }
    }, { timestamps: true });

    // Define Campaign Schema
    schemas.Campaign = new mongoose.Schema({
      CampainName: String,
      TemplateName: String,
      ScheduledDate: String,
      ScheduledTime: String,
      MessageFrom: String,
      ContactNo: [],
      status: {
        type: Boolean,
        default: true,
      },
      CampaignDetails: [
        {
          ContactNo: String,
          status: {
            type: String,
            default: "sent",
          },
          timestamp: String,
          statusId: String,
          FailureReason: String,
          FailureCount: Number,
          sentVia: { type: String, default: null },
        },
      ],
      RetryContacts: [],
      CampainCompleted: String,
      ModifiedCampaignCompleted: String,
    }, { timestamps: true });
  }
  
  return schemas;
};

const connectDatabases = async () => {
  try {
    // Debug logging
    console.log('DEMO URL:', process.env.MONGO_URL ? 'EXISTS' : 'MISSING');
    console.log('COMPANY URL:', process.env.COMPANY_MONGO_URL ? 'EXISTS' : 'MISSING');

    // Connect to Demo DB
    await mongoose.connect(process.env.MONGO_URL, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    demoDb = mongoose.connection;
    console.log('✅ Demo DB connected');

    // Connect to Company DB
    if (process.env.COMPANY_MONGO_URL) {
      companyDb = mongoose.createConnection(process.env.COMPANY_MONGO_URL, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
      });
      
      // Wait for connection to be established
      await new Promise((resolve, reject) => {
        companyDb.once('open', () => {
          console.log('✅ Company DB connected');
          resolve();
        });
        companyDb.once('error', (err) => {
          console.error('❌ Company DB connection error:', err);
          reject(err);
        });
      });
    } else {
      console.log('⚠️ COMPANY_MONGO_URL not set, company DB will use demo DB');
      companyDb = demoDb;
    }

    // Handle connection errors
    demoDb.on('error', (err) => {
      console.error('Demo DB connection error:', err);
    });

    if (companyDb !== demoDb) {
      companyDb.on('error', (err) => {
        console.error('Company DB connection error:', err);
      });
    }

  } catch (error) {
    console.error('❌ Database connection error:', error);
    throw error;
  }
};

// ✅ FIXED: Get models based on mode (proper function syntax)
const getModels = (mode = 'demo') => {
  const schemas = getSchemas();
  
  if (mode === 'company') {
    const db = companyDb || demoDb;
    if (!db) {
      throw new Error('Company database not connected. Call connectDatabases() first.');
    }
    
    return {
      CampaignModel: db.models.Campaign || db.model('Campaign', schemas.Campaign),
      MrModel: db.models.Mr || db.model('Mr', schemas.Mr),
      WhatsappModel: db.models.whatsappModel || db.model('whatsappModel', schemas.Whatsapp),
      Whatsapp: db.models.whatsappModel || db.model('whatsappModel', schemas.Whatsapp),
      DoctorConsent: db.models.DoctorConsent || db.model('DoctorConsent', schemas.DoctorConsent),
      UserModel: db.models.User || db.model('User', schemas.User),
      FlowModel: db.models.Flow || db.model('Flow', getFlowSchema()),
    };
  }

  // Demo mode
  if (!mongoose.connection || mongoose.connection.readyState !== 1) {
    throw new Error('Demo database not connected. Call connectDatabases() first.');
  }
  
  return {
    CampaignModel: mongoose.models.Campaign || mongoose.model('Campaign', schemas.Campaign),
    MrModel: mongoose.models.Mr || mongoose.model('Mr', schemas.Mr),
    WhatsappModel: mongoose.models.whatsappModel || mongoose.model('whatsappModel', schemas.Whatsapp),
    Whatsapp: mongoose.models.whatsappModel || mongoose.model('whatsappModel', schemas.Whatsapp),
    DoctorConsent: mongoose.models.DoctorConsent || mongoose.model('DoctorConsent', schemas.DoctorConsent),
    UserModel: mongoose.models.User || mongoose.model('User', schemas.User),
    FlowModel: mongoose.models.Flow || mongoose.model('Flow', getFlowSchema()),
  };
};

// Helper to get database status
const getDbStatus = () => {
  return {
    demo: {
      connected: demoDb && demoDb.readyState === 1,
      readyState: demoDb?.readyState,
      name: demoDb?.name
    },
    company: {
      connected: companyDb && companyDb.readyState === 1,
      readyState: companyDb?.readyState,
      name: companyDb?.name
    }
  };
};

// Helper to clear model cache (useful for testing)
const clearModelCache = () => {
  Object.keys(modelCache).forEach(key => delete modelCache[key]);
};

module.exports = { 
  connectDatabases, 
  getModels, 
  getDbStatus,
  clearModelCache 
};