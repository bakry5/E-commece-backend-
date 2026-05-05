const asyncWrapper = require("../middleware/asyncWrapper");
const userModel = require("../models/user.model");
const AppError = require("../utils/appError");
const { SUCCESS, FAIL } = require("../utils/httpStatusText");
const bcrypt = require("bcryptjs");
const generateJWT = require("../utils/generateJWT");

// ===================== GET ALL USERS =====================
const getAllUsers = asyncWrapper(async (req, res) => {
    let { limit = 10, page = 1 } = req.query;
    limit = parseInt(limit);
    page = parseInt(page);
    const skip = (page - 1) * limit;

    const users = await userModel.find({}, { __v: 0, password: 0 }).limit(limit).skip(skip);
    res.status(200).json({ status: SUCCESS, data: { users } });
});

// ===================== GET SINGLE USER =====================
const getUserById = asyncWrapper(async (req, res, next) => {
    const user = await userModel.findById(req.params.id, { __v: 0, password: 0 });
    if (!user) return next(new AppError("user not found", 404, FAIL));
    res.status(200).json({ status: SUCCESS, data: { user } });
});

// ===================== REGISTER =====================
const register = asyncWrapper(async (req, res, next) => {
    const { email, password } = req.body;

    const oldUser = await userModel.findOne({ email });
    if (oldUser) return next(new AppError("user already exists", 400, FAIL));

    const hashedPass = await bcrypt.hash(password, 10);

    const newUser = new userModel({
        ...req.body,
        password: hashedPass,
        avatar: req.file ? req.file.path : null,
    });

    const token = await generateJWT({ email: newUser.email, id: newUser._id, role: newUser.role });
    newUser.token = token;

    await newUser.save();
    res.status(201).json({ status: SUCCESS, data: { user: newUser } });
});

// ===================== LOGIN =====================
const login = asyncWrapper(async (req, res, next) => {
    const { email, password } = req.body;

    if (!email || !password) return next(new AppError("email and password are required", 400, FAIL));

    const user = await userModel.findOne({ email });
    if (!user) return next(new AppError("invalid email or password", 401, FAIL));

    if (!user.isActive) return next(new AppError("your account is suspended", 403, FAIL));

    const matchPass = await bcrypt.compare(password, user.password);
    if (!matchPass) return next(new AppError("invalid email or password", 401, FAIL));

    const token = await generateJWT({ email: user.email, id: user._id, role: user.role });
    res.status(200).json({ status: SUCCESS, data: { token } });
});

// ===================== UPDATE PROFILE =====================
const updateProfile = asyncWrapper(async (req, res, next) => {
    const userId = req.currentUser.id;

    // منع المستخدم من تغيير الـ role
    delete req.body.role;
    delete req.body.password;

    const updated = await userModel.findByIdAndUpdate(
        userId,
        { $set: { ...req.body } },
        { new: true, select: "-password -__v" }
    );
    if (!updated) return next(new AppError("user not found", 404, FAIL));

    res.status(200).json({ status: SUCCESS, data: { user: updated } });
});

// ===================== CHANGE PASSWORD =====================
const changePassword = asyncWrapper(async (req, res, next) => {
    const { oldPassword, newPassword } = req.body;
    const user = await userModel.findById(req.currentUser.id);
    if (!user) return next(new AppError("user not found", 404, FAIL));

    const match = await bcrypt.compare(oldPassword, user.password);
    if (!match) return next(new AppError("old password is incorrect", 400, FAIL));

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res.status(200).json({ status: SUCCESS, data: { message: "password changed successfully" } });
});

// ===================== ADMIN: Toggle User Active =====================
const toggleUserActive = asyncWrapper(async (req, res, next) => {
    const user = await userModel.findById(req.params.id);
    if (!user) return next(new AppError("user not found", 404, FAIL));

    user.isActive = !user.isActive;
    await user.save();

    res.status(200).json({ status: SUCCESS, data: { message: `user is now ${user.isActive ? "active" : "suspended"}` } });
});

// ===================== WISHLIST =====================
const addToWishlist = asyncWrapper(async (req, res, next) => {
    const { productId } = req.body;
    const user = await userModel.findByIdAndUpdate(
        req.currentUser.id,
        { $addToSet: { wishlist: productId } },
        { new: true }
    ).populate("wishlist");

    res.status(200).json({ status: SUCCESS, data: { wishlist: user.wishlist } });
});

const removeFromWishlist = asyncWrapper(async (req, res, next) => {
    const user = await userModel.findByIdAndUpdate(
        req.currentUser.id,
        { $pull: { wishlist: req.params.productId } },
        { new: true }
    ).populate("wishlist");

    res.status(200).json({ status: SUCCESS, data: { wishlist: user.wishlist } });
});

const getWishlist = asyncWrapper(async (req, res) => {
    const user = await userModel.findById(req.currentUser.id).populate("wishlist");
    res.status(200).json({ status: SUCCESS, data: { wishlist: user.wishlist } });
});

module.exports = {
    getAllUsers,
    getUserById,
    register,
    login,
    updateProfile,
    changePassword,
    toggleUserActive,
    addToWishlist,
    removeFromWishlist,
    getWishlist,
};
