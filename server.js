
const dns = require("node:dns");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const productRoutes = require("./routes/productRoutes");
const errorMiddleware = require("./middleware/errorMiddleware");

const app = express();

// Security Middleware
app.use(helmet());

// CORS Configuration
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));

// JSON Middleware
app.use(express.json());

// // Static folder
// app.use("/uploads", express.static("uploads"));

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);

// Home Route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "E-Commerce Backend is Running"
  });
});

// 404 Handler
app.use((req, res, next) => {
  res.status(404);

  const error = new Error(`Route Not Found: ${req.originalUrl}`);
  next(error);
});

// Global Error Middleware
app.use(errorMiddleware);

// Export app for testing
module.exports = app;
