require("dotenv").config();
const cors = require('cors')
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const { ERROR } = require("./utils/httpStatusText");

const app = express();
app.use(cors());
// ===================== MIDDLEWARE =====================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded images statically
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ===================== ROUTES =====================
app.use("/api/users", require("./routes/user.route"));
app.use("/api/categories", require("./routes/category.route"));
app.use("/api/products", require("./routes/product.route"));
app.use("/api/cart", require("./routes/cart.route"));
app.use("/api/orders", require("./routes/order.route"));

// ===================== 404 HANDLER =====================
app.use((req, res) => {
    res.status(404).json({ status: ERROR, message: "route not found" });
});

// ===================== GLOBAL ERROR HANDLER =====================
app.use((err, req, res, next) => {
    res.status(err.statusCode || 500).json({
        status: err.statusText || ERROR,
        message: err.message || "internal server error",
        ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
    });
});

// ===================== DB CONNECTION =====================
mongoose
    .connect(process.env.MONGO_URL)
    .then(() => {
        console.log("✅ MongoDB connected");
        app.listen(process.env.PORT || 5000, () => {
            console.log(`🚀 Server running on port ${process.env.PORT || 5000}`);
        });
    })
    .catch((err) => {
        console.error("❌ MongoDB connection error:", err.message);
    });
