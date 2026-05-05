const asyncWrapper = require("../middleware/asyncWrapper");
const categoryModel = require("../models/category.model");
const AppError = require("../utils/appError");
const { SUCCESS, FAIL } = require("../utils/httpStatusText");

const getAllCategories = asyncWrapper(async (req, res) => {
    const categories = await categoryModel.find({}, { __v: 0 });
    res.status(200).json({ status: SUCCESS, data: { categories } });
});

const getSingleCategory = asyncWrapper(async (req, res, next) => {
    const category = await categoryModel.findById(req.params.id, { __v: 0 });
    if (!category) return next(new AppError("category not found", 404, FAIL));
    res.status(200).json({ status: SUCCESS, data: { category } });
});

const addCategory = asyncWrapper(async (req, res, next) => {
    const existing = await categoryModel.findOne({ name: req.body.name });
    if (existing) return next(new AppError("category already exists", 400, FAIL));

    const newCategory = new categoryModel({
        ...req.body,
        image: req.file ? req.file.path : null,
    });
    await newCategory.save();
    res.status(201).json({ status: SUCCESS, data: { category: newCategory } });
});

const updateCategory = asyncWrapper(async (req, res, next) => {
    const updated = await categoryModel.findByIdAndUpdate(
        req.params.id,
        { $set: { ...req.body } },
        { new: true }
    );
    if (!updated) return next(new AppError("category not found", 404, FAIL));
    res.status(200).json({ status: SUCCESS, data: { category: updated } });
});

const deleteCategory = asyncWrapper(async (req, res, next) => {
    const result = await categoryModel.findByIdAndDelete(req.params.id);
    if (!result) return next(new AppError("category not found", 404, FAIL));
    res.status(200).json({ status: SUCCESS, data: null });
});

module.exports = { getAllCategories, getSingleCategory, addCategory, updateCategory, deleteCategory };
