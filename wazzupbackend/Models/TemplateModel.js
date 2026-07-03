const mongoose = require("mongoose");

const ButtonSchema = new mongoose.Schema(
  {
    type: String,          // QUICK_REPLY, URL, PHONE_NUMBER
    text: String,
    url: String,
    phone_number: String,
  },
  { _id: false }
);

const TemplateSchema = new mongoose.Schema({
  TemplateName: {
    type: String,
    required: true,
    unique: true,
  },

  languageCode: {
    type: String,
    default: "en_US",
  },

  header: {
    type: String,
    default: "",
  },

  body: {
    type: String,
    required: true,
  },

  footer: {
    type: String,
    default: "",
  },

  buttons: [ButtonSchema],

  MediaUrl: String,

  DOC: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Template", TemplateSchema);