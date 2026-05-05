const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const multer = require("multer");

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ===================== USER AVATAR STORAGE =====================
const avatarStorage = new CloudinaryStorage({
    cloudinary,
    params: {
        folder: "ecommerce/avatars",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        transformation: [{ width: 300, height: 300, crop: "fill" }],
    },
});

// ===================== PRODUCT IMAGES STORAGE =====================
const productStorage = new CloudinaryStorage({
    cloudinary,
    params: {
        folder: "ecommerce/products",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        transformation: [{ width: 800, height: 800, crop: "limit" }],
    },
});

// ===================== CATEGORY IMAGE STORAGE =====================
const categoryStorage = new CloudinaryStorage({
    cloudinary,
    params: {
        folder: "ecommerce/categories",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        transformation: [{ width: 500, height: 500, crop: "fill" }],
    },
});

const fileFilter = (req, file, cb) => {
    if (file.mimetype.split("/")[0] === "image") cb(null, true);
    else cb(new Error("Only image files are allowed"), false);
};

const uploadAvatar = multer({ storage: avatarStorage, fileFilter });
const uploadProduct = multer({ storage: productStorage, fileFilter });
const uploadCategory = multer({ storage: categoryStorage, fileFilter });

module.exports = { cloudinary, uploadAvatar, uploadProduct, uploadCategory };
