const app = require("./server");
const connectDB = require("./config/db");

// Connect MongoDB
connectDB();

// Start Server
const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});