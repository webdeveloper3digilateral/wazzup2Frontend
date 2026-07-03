const express = require('express');
const { AddUserDetails } = require('../Controllers/UserController');

const router = express.Router();



router.post("/addUser",AddUserDetails);





module.exports = router;
