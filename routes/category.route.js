const express = require("express");
const router = express.Router();
const categoryController = require("../controllers/category.controller");
const verifyToken = require("../middleware/verifyToken");
const allowedTo = require("../middleware/allowedTo");
const { ADMIN } = require("../utils/users.role");
const { uploadCategory } = require("../utils/cloudinary");

router.route("/")
    .get(categoryController.getAllCategories)
    .post(verifyToken, allowedTo(ADMIN), uploadCategory.single("image"), categoryController.addCategory);

router.route("/:id")
    .get(categoryController.getSingleCategory)
    .patch(verifyToken, allowedTo(ADMIN), categoryController.updateCategory)
    .delete(verifyToken, allowedTo(ADMIN), categoryController.deleteCategory);

module.exports = router;
