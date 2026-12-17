
const express = require("express");
const router = express.Router();

// Import Multer middleware
const upload = require("../middleware/uploadMiddleware");
const authMiddleware = require("../middleware/authMiddleware");

const {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  searchProducts,
  getMyProducts
} = require("../controllers/productController");

// CREATE PRODUCT with image upload
router.post(
  "/create",
  authMiddleware,
  upload.single("image"),
  createProduct
);

// GET ALL PRODUCTS
router.get("/", getAllProducts);

// SEARCH PRODUCTS
router.get("/search", searchProducts);

// GET PRODUCTS CREATED BY LOGGED-IN USER
router.get("/my-products", authMiddleware, getMyProducts);

// UPDATE PRODUCT
router.put("/:id", updateProduct);

router.delete("/:id", deleteProduct);

// GET SINGLE PRODUCT
router.get("/:id", getProductById);


module.exports = router;
