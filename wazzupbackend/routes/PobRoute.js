const express = require('express');
const { createPobSignIn, createAddChemist, createAddPobForm, createViewPobList} = require('../Controllers/WazzupPobController');
const router = express.Router();    

router.post('/createPobSignIn', createPobSignIn);
router.post('/addChemist', createAddChemist);
router.post('/createAddNewPob', createAddPobForm);
router.post('/createViewPobList', createViewPobList)
module.exports = router;
