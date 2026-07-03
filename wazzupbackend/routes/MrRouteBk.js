
const express = require("express");
const router = express.Router();
const { addMr, createSignIn } = require("../Controllers/MrController"); 

router.post("/add-mr", addMr);
router.post("/create-sign-in",createSignIn );


module.exports = router;

