const mongoose = require("mongoose");
const validator = require("validator");
const { ADMIN, USER, SELLER } = require("../utils/users.role");

const userSchema = new mongoose.Schema({
    username: { type: String, required: true },
    email: {
        type: String,
        required: true,
        unique: true,
        validate: [validator.isEmail, "field must be valid email"],
    },
    password: { type: String, required: true },
    phone: { type: String, default: null },
    token: { type: String },
    role: {
        type: String,
        enum: [ADMIN, USER, SELLER],
        default: USER,
    },
    avatar: {
        type: String,
        default: null,
    },
    address: {
        street: { type: String },
        city: { type: String },
        country: { type: String },
        zipCode: { type: String },
    },
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
    isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);
