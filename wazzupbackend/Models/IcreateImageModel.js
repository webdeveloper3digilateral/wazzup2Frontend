const mongoose = require('mongoose');

const ConversationSchema = new mongoose.Schema({
  phoneNumber: String,
  isComplete: { type: Boolean, default: false },
  errorIndex: { type: Number, default: 0 },
  data: [{
    doctorName: String,
    speciality: String,
    hospitalName: String,
    city: String,
    dateOfCreation: String,
    inImg: String,
    outImg: String
  }],
  Timer: Number
},{timestamps: true});

const IcreateImageModel = mongoose.model("iCreateImage",ConversationSchema);

module.exports = IcreateImageModel
