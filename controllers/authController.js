const AppError = require("../utils/AppError");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const sendEmail = require("../utils/sendEmail");
// REGISTER USER

// REGISTER USER WITH EMAIL VERIFICATION
const registerUser = async (req, res) => {
  try {
    // 1. Get data from frontend
    const { name, email, password } = req.body;

    // 2. Check required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide name, email and password"
      });
    }

    // 3. Check name length
    if (name.trim().length < 3) {
      return res.status(400).json({
        success: false,
        message: "Name must be at least 3 characters"
      });
    }

    // 4. Check email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email"
      });
    }

    // 5. Check password length
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters"
      });
    }

    // 6. Check existing user
    const existingUser = await User.findOne({
      email: email.trim().toLowerCase()
    });

    if (existingUser) {

      // Already verified user
      if (existingUser.isVerified) {
        return res.status(409).json({
          success: false,
          message: "Email already registered"
        });
      }

      // Generate new verification token
      const verificationToken = crypto
        .randomBytes(32)
        .toString("hex");

      const hashedVerificationToken = crypto
        .createHash("sha256")
        .update(verificationToken)
        .digest("hex");

      existingUser.verificationToken = hashedVerificationToken;

      existingUser.verificationTokenExpires =
        Date.now() + 24 * 60 * 60 * 1000;

      await existingUser.save();

      const verificationURL =
        `http://localhost:5001/api/auth/verify-email?token=${verificationToken}`;

      await sendEmail({
        email: existingUser.email,
        subject: "Verify Your E-Commerce Account",
        message: `
      <h2>Welcome ${existingUser.name}!</h2>
      <p>Please click below to verify your email:</p>
      <a href="${verificationURL}">Verify My Email</a>
      <p>This link will expire in 24 hours.</p>
    `
      });

      return res.status(200).json({
        success: true,
        message: "Verification email sent again. Please check your inbox."
      });
    }

    // 7. Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 8. Generate verification token
    const verificationToken = crypto
      .randomBytes(32)
      .toString("hex");

    // 9. Hash verification token
    const hashedVerificationToken = crypto
      .createHash("sha256")
      .update(verificationToken)
      .digest("hex");

    // 10. Create new user
    const newUser = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      verificationToken: hashedVerificationToken,
      verificationTokenExpires: Date.now() + 24 * 60 * 60 * 1000
    });

    // 11. Create verification link
    const verificationURL =
      `http://localhost:5001/api/auth/verify-email?token=${verificationToken}`;

    // 12. Send verification email
    try {
      await sendEmail({
        email: newUser.email,
        subject: "Verify Your E-Commerce Account",
        message: `
          <h2>Welcome ${newUser.name}!</h2>
          <p>Please click the link below to verify your email:</p>
          <a href="${verificationURL}">Verify My Email</a>
          <p>This link will expire in 24 hours.</p>
        `
      });
    } catch (emailError) {
      // Delete user if email could not be sent
      await User.findByIdAndDelete(newUser._id);
      throw emailError;
    }

    // 13. Send response
    res.status(201).json({
      success: true,
      message: "Registration successful. Please check your email to verify your account."
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    console.error("Registration Error:", error);

    res.status(500).json({
      success: false,
      message: "Server error during registration or email sending"
    });
  }
};


const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // 1. Check required fields
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and password"
      });
    }

    // 2. Find user by email
    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    // 3. Check if user exists
    if (!user) {
      return next(new AppError("Invalid email or password", 401));
    }

    // 4. Check email verification
    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email before login"
      });
    }

    // 5. Compare password
    const isMatch = await bcrypt.compare(password, user.password);

    // Debugging
    console.log("Email found:", !!user);
    console.log("Password matched:", isMatch);

    if (!isMatch) {
      return next(new AppError("Invalid email or password", 401));
    }

    // 6. Generate Access Token
    const accessToken = jwt.sign(
      {
        id: user._id,
        role: user.role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "15m"
      }
    );

    // 7. Generate Refresh Token
    const refreshToken = jwt.sign(
      {
        id: user._id
      },
      process.env.JWT_REFRESH_SECRET,
      {
        expiresIn: "7d"
      }
    );

    // 8. Save Refresh Token in MongoDB
    user.refreshToken = refreshToken;
    await user.save();

    // 9. Send response
    res.status(200).json({
      success: true,
      message: "Login successful",

      accessToken,
      refreshToken,

      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });

  } catch (error) {
    next(error);
  }
};


const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Profile fetched successfully",
      user
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Server error while fetching profile"
    });
  }
};

const adminDashboard = (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to Admin Dashboard",
    user: req.user
  });
};

// Get All Users (Admin Only)
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password");

    res.status(200).json({
      success: true,
      count: users.length,
      users
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get Single User (Admin Only)
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.status(200).json({
      success: true,
      user
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Admin Update User
const adminUpdateUser = async (req, res) => {
  try {
    const { name, email, role } = req.body;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, role },
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "User updated successfully",
      user
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
// Admin Delete User
const adminDeleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "User deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// FORGOT PASSWORD
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    // 1. Check email
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Please provide your email"
      });
    }

    // 2. Find user
    const user = await User.findOne({
      email: email.trim().toLowerCase()
    });

    // Generic response to avoid revealing registered emails
    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If this email is registered, a reset link will be sent."
      });
    }

    // 3. Generate secure random token
    const resetToken = crypto.randomBytes(32).toString("hex");

    // 4. Hash token before saving in database
    const hashedToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    // 5. Save hashed token and expiry
    user.resetPasswordToken = hashedToken;

    user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

    await user.save();

    // TEMPORARY: Display token in terminal for local testing
    console.log("Password Reset Token:", resetToken);

    res.status(200).json({
      success: true,
      message: "Password reset token generated successfully."
    });

  } catch (error) {
    next(error);
  }
};

// RESET PASSWORD
const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;

    // 1. Check required fields
    if (!token || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide token and new password"
      });
    }

    // 2. Check password length
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters"
      });
    }

    // 3. Hash received token
    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    // 4. Find user with valid token
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset token"
      });
    }

    // 5. Hash new password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 6. Update password
    user.password = hashedPassword;

    // 7. Clear reset token
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;

    await user.save();

    // 8. Send response
    res.status(200).json({
      success: true,
      message: "Password reset successfully"
    });

  } catch (error) {
    next(error);
  }
};


// VERIFY EMAIL
const verifyEmail = async (req, res, next) => {
  try {
    // 1. Get token from URL
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: "Verification token is required"
      });
    }

    // 2. Hash received token
    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    // 3. Find user with valid token
    const user = await User.findOne({
      verificationToken: hashedToken,
      verificationTokenExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification token"
      });
    }

    // 4. Verify account
    user.isVerified = true;

    // 5. Clear verification token
    user.verificationToken = null;
    user.verificationTokenExpires = null;

    await user.save();

    // 6. Send response
    res.status(200).json({
      success: true,
      message: "Email verified successfully. Your account is now active."
    });

  } catch (error) {
    next(error);
  }
};

// REFRESH ACCESS TOKEN
const refreshAccessToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    // 1. Check refresh token
    if (!refreshToken) {
      return next(new AppError("Refresh token is required", 400));
    }

    // 2. Verify refresh token
    const decoded = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET
    );

    // 3. Find user and check saved refresh token
    const user = await User.findOne({
      _id: decoded.id,
      refreshToken: refreshToken
    });

    if (!user) {
      return next(new AppError("Invalid refresh token", 401));
    }

    // 4. Generate new access token
    const accessToken = jwt.sign(
      {
        id: user._id,
        role: user.role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "15m"
      }
    );

    // 5. Send response
    res.status(200).json({
      success: true,
      message: "Access token refreshed successfully",
      accessToken
    });

  } catch (error) {
    next(error);
  }
};
// LOGOUT USER
const logout = async (req, res, next) => {
  try {
    // 1. Get refresh token from request body
    const { refreshToken } = req.body;

    // 2. Check refresh token
    if (!refreshToken) {
      return next(new AppError("Refresh token is required", 400));
    }

    // 3. Find user with this refresh token
    const user = await User.findOne({
      refreshToken: refreshToken
    });

    if (!user) {
      return next(new AppError("Invalid refresh token", 401));
    }

    // 4. Clear refresh token from database
    user.refreshToken = null;
    await user.save();

    // 5. Send response
    res.status(200).json({
      success: true,
      message: "Logout successful"
    });

  } catch (error) {
    next(error);
  }
};

// EXPORT CONTROLLER
module.exports = { registerUser, login, getMyProfile, adminDashboard, getAllUsers, getUserById, adminUpdateUser, adminDeleteUser, forgotPassword, resetPassword, verifyEmail, refreshAccessToken, logout };
