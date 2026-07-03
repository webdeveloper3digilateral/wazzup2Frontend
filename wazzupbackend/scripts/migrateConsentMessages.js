// scripts/migrateConsentMessages.js
const mongoose = require("mongoose");
const { getModels } = require("../config/multidb");

// Load environment variables
require("dotenv").config();

// Configuration
const DB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/wazzup";

async function migrateConsentMessages() {
  console.log("🔄 Starting consent message migration...");
  console.log("============================================");

  let totalUpdated = 0;
  let totalSkipped = 0;
  let totalErrors = 0;

  try {
    // Connect to MongoDB
    await mongoose.connect(DB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("✅ Connected to MongoDB");

    // Process both demo and company databases
    const dbs = ["demo", "company"];

    for (const dbType of dbs) {
      console.log(`\n📊 Processing ${dbType} database...`);
      console.log("--------------------------------------------");

      const { Whatsapp, DoctorConsent } = getModels(dbType);

      // Find all documents with old consent messages
      const docs = await Whatsapp.find({
        "Messages.body": "Template: doctor_consent",
      });

      console.log(`📋 Found ${docs.length} documents with old consent messages in ${dbType}`);

      for (const doc of docs) {
        try {
          let docUpdated = false;

          // Iterate through messages
          for (let i = 0; i < doc.Messages.length; i++) {
            const msg = doc.Messages[i];

            // Check if this is an old consent message
            if (msg.body === "Template: doctor_consent" && !msg.interactiveMsg) {
              console.log(`  🔍 Processing message ${i} for ${doc.From}`);

              // Find the associated consent document
              const consentDoc = await DoctorConsent.findOne({
                phoneNumber: doc.From,
                consentStatus: { $in: ["pending", "approved", "declined"] },
              }).sort({ createdAt: -1 }); // Get the most recent one

              if (consentDoc) {
                // Build the consent message text
                const consentMessageText = 
                  consentDoc.consentMessage ||
                  `I, Dr. ${consentDoc.doctorName || "Doctor"}, give my consent to ${consentDoc.companyName || "Healthcare Provider"} for conducting patient assessment tests and for receiving patient assessment reports and related communication through WhatsApp.
I understand that these reports are for clinical awareness only and not for diagnostic or treatment purposes.
This message confirms my consent to receive such communication and reports on my registered WhatsApp number.`;

                // Update the message
                doc.Messages[i].msgType = "interactive";
                doc.Messages[i].body = "*Interactive Button*";
                doc.Messages[i].interactiveMsg = {
                  type: "button",
                  body: {
                    text: consentMessageText,
                  },
                  buttons: [
                    {
                      text: "✅ I Give My Consent",
                      payload: `consent_approve_${consentDoc.uniqueConsentId || ""}`,
                    },
                    {
                      text: "❌ Decline Consent",
                      payload: `consent_decline_${consentDoc.uniqueConsentId || ""}`,
                    },
                  ],
                };

                // Preserve existing fields
                doc.Messages[i].timestamp = doc.Messages[i].timestamp || Math.floor(Date.now() / 1000);
                doc.Messages[i].status = doc.Messages[i].status || "sent";
                doc.Messages[i].userType = doc.Messages[i].userType || "Admin";

                console.log(`  ✅ Updated message ${i} for ${doc.From} (Consent: ${consentDoc.uniqueConsentId})`);
                docUpdated = true;
                totalUpdated++;

                // Break after updating one consent message per document
                // (There should only be one per document)
                break;
              } else {
                console.log(`  ⚠️ No consent document found for ${doc.From}, skipping`);
                totalSkipped++;
              }
            }
          }

          // Save the document if updated
          if (docUpdated) {
            await doc.save();
            console.log(`  💾 Saved updated document for ${doc.From}`);
          }
        } catch (error) {
          console.error(`  ❌ Error processing document ${doc.From}:`, error.message);
          totalErrors++;
        }
      }

      console.log(`\n📊 ${dbType} Summary:`);
      console.log(`  Updated: ${totalUpdated}`);
      console.log(`  Skipped: ${totalSkipped}`);
      console.log(`  Errors: ${totalErrors}`);
    }

    console.log("\n============================================");
    console.log("✅ Migration completed successfully!");
    console.log(`📊 Total documents updated: ${totalUpdated}`);
    console.log(`📊 Total skipped: ${totalSkipped}`);
    console.log(`📊 Total errors: ${totalErrors}`);

    // Disconnect from MongoDB
    await mongoose.disconnect();
    console.log("🔌 Disconnected from MongoDB");

  } catch (error) {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  }
}

// Run the migration
migrateConsentMessages();