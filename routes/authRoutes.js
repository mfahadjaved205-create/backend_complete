const { loginLimiter } = require("../middleware/rateLimitMiddleware");
const express = require("express");
const router = express.Router();

// Import middlewares
const validationMiddleware = require("../middleware/validationMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const authMiddleware = require("../middleware/authMiddleware");

// Import validation rules
const {
  registerValidation,
  loginValidation
} = require("../middleware/authValidation");

// Import controllers
const {
  registerUser,
  login,
  getMyProfile,
  adminDashboard,
  getAllUsers,
  getUserById,
  adminUpdateUser,
  adminDeleteUser,
  forgotPassword,
  resetPassword,
  verifyEmail,
  refreshAccessToken,
  logout
} = require("../controllers/authController");

// Register route with validation
router.post(
  "/register",
  registerValidation,
  validationMiddleware,
  registerUser
);

// Login route with validation
router.post("/login", loginLimiter, login);

// Forgot Password
router.post(
  "/forgot-password",
  forgotPassword
);
// Reset Password
router.post(
  "/reset-password",
  resetPassword
);
// Verify Email
router.get("/verify-email", verifyEmail);
// Refresh Token
router.post("/refresh-token", refreshAccessToken);
// Logout
router.post("/logout", logout);

// User profile
router.get(
  "/profile",
  authMiddleware,
  getMyProfile
);

// Admin dashboard
router.get(
  "/admin",
  authMiddleware,
  adminMiddleware,
  adminDashboard
);

// Get all users
router.get(
  "/users",
  authMiddleware,
  adminMiddleware,
  getAllUsers
);

// Get single user
router.get(
  "/users/:id",
  authMiddleware,
  adminMiddleware,
  getUserById
);

// Update user
router.put(
  "/users/:id",
  authMiddleware,
  adminMiddleware,
  adminUpdateUser
);

// Delete user
router.delete(
  "/users/:id",
  authMiddleware,
  adminMiddleware,
  adminDeleteUser
);

// Test Error Route
router.get("/test-error", (req, res, next) => {
  const error = new Error("This is a test server error");
  next(error);
});

module.exports = router;
