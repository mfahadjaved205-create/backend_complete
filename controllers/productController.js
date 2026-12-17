
const Product = require("../models/Product");
const Counter = require("../models/Counter");



const createProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      price,
      category,
      stock
    } = req.body;

    // Check required fields
    if (!name || !description || price === undefined || !category) {
      return res.status(400).json({
        success: false,
        message: "Please provide name, description, price and category"
      });
    }

    // Get uploaded image path
    const image = req.file ? req.file.path : "";

    // Generate next product ID
    const counter = await Counter.findOneAndUpdate(
      { name: "product" },
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );

    // Save product
    const newProduct = await Product.create({
      id: counter.seq,
      name,
      description,
      price,
      category,
      stock,
      image,
      createdBy: req.user.id
    });

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      product: newProduct
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Server error while creating product"
    });
  }
};



const getAllProducts = async (req, res) => {
  try {
    // 1. Get query parameters
    const {
      search,
      category,
      minPrice,
      maxPrice,
      sort,
      page = 1,
      limit = 10
    } = req.query;

    // 2. Create filter object
    let filter = {};

    // Search by product name
    if (search) {
      filter.name = {
        $regex: search,
        $options: "i"
      };
    }

    // Filter by category
    if (category) {
      filter.category = {
        $regex: category,
        $options: "i"
      };
    }

    // Filter by price
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};

      if (minPrice !== undefined) {
        filter.price.$gte = Number(minPrice);
      }

      if (maxPrice !== undefined) {
        filter.price.$lte = Number(maxPrice);
      }
    }

    // 3. Sorting
    let sortOption = {};

    if (sort === "price") {
      sortOption.price = 1;
    } else if (sort === "-price") {
      sortOption.price = -1;
    } else if (sort === "newest") {
      sortOption.createdAt = -1;
    } else if (sort === "oldest") {
      sortOption.createdAt = 1;
    }

    // 4. Pagination
    const currentPage = Math.max(1, Number(page));
    const perPage = Math.max(1, Number(limit));

    const skip = (currentPage - 1) * perPage;

    // 5. Get total matching products
    const totalProducts = await Product.countDocuments(filter);

    // 6. Get products
    const products = await Product.find(filter)
      .populate("createdBy", "name email")
      .sort(sortOption)
      .skip(skip)
      .limit(perPage);

    // 7. Calculate total pages
    const totalPages = Math.ceil(totalProducts / perPage);

    // 8. Send response
    res.status(200).json({
      success: true,
      totalProducts,
      currentPage,
      totalPages,
      limit: perPage,
      products
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Server error while fetching products"
    });
  }
};



// GET SINGLE PRODUCT BY NUMERIC ID
const getProductById = async (req, res) => {
  try {
    const id = Number(req.params.id);

    // Check valid numeric ID
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid numeric product ID"
      });
    }

    // Find product using numeric ID
    const product = await Product.findOne({ id: id }).populate("createdBy", "name email");

    // Check if product exists
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.status(200).json({
      success: true,
      product
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Server error while fetching product"
    });
  }
};

// UPDATE PRODUCT
const updateProduct = async (req, res) => {
  try {
    const id = Number(req.params.id);

    // Check valid numeric ID
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid numeric product ID"
      });
    }

    // Find and update product
    const updatedProduct = await Product.findOneAndUpdate(
      { id: id },
      req.body,
      { new: true, runValidators: true }
    );

    // Check if product exists
    if (!updatedProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product: updatedProduct
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Server error while updating product"
    });
  }
};

// DELETE PRODUCT
const deleteProduct = async (req, res) => {
  try {
    const id = Number(req.params.id);

    // Check valid numeric ID
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid numeric product ID"
      });
    }

    // Find and delete product
    const deletedProduct = await Product.findOneAndDelete({ id: id });

    // Check if product exists
    if (!deletedProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Product deleted successfully",
      product: deletedProduct
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Server error while deleting product"
    });
  }
};


// SEARCH PRODUCTS
const searchProducts = async (req, res) => {
  try {
    const { name, category } = req.query;

    // Create search filter
    let filter = {};

    if (name) {
      filter.name = { $regex: name, $options: "i" };
    }

    if (category) {
      filter.category = { $regex: category, $options: "i" };
    }

    // Search products in database
    const products = await Product.find(filter);

    res.status(200).json({
      success: true,
      totalProducts: products.length,
      products
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Server error while searching products"
    });
  }
};
// GET PRODUCTS CREATED BY LOGGED-IN USER
const getMyProducts = async (req, res) => {
  try {
    const products = await Product.find({
      createdBy: req.user.id
    }).populate("createdBy", "name email");

    res.status(200).json({
      success: true,
      totalProducts: products.length,
      products
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Server error while fetching your products"
    });
  }
};




module.exports = { createProduct, getAllProducts, getProductById, updateProduct, deleteProduct, searchProducts, getMyProducts };
