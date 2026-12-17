const request = require("supertest");
const app = require("../server");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");

jest.mock("../utils/sendEmail", () => jest.fn().mockResolvedValue(true));

describe("E-Commerce Backend API Testing", () => {
  // Connect MongoDB before all tests
  beforeAll(async () => {
    await connectDB();
  });

  // Close MongoDB after all tests
  afterAll(async () => {
    await mongoose.connection.close();
  });
  // TEST 1: Home route status
  test("GET / should return 200 status", async () => {
    const response = await request(app).get("/");

    expect(response.status).toBe(200);
  });

  // TEST 2: Home route success
  test("GET / should return success true", async () => {
    const response = await request(app).get("/");

    expect(response.body.success).toBe(true);
  });

  // TEST 3: Home route message
  test("GET / should return correct message", async () => {
    const response = await request(app).get("/");

    expect(response.body.message).toBe(
      "E-Commerce Backend is Running"
    );
  });

  // TEST 4: Products API
  test("GET /api/products should return 200 status", async () => {
    const response = await request(app).get("/api/products");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  // TEST 5: User Registration API
  test("POST /api/auth/register should register a new user", async () => {
    await User.deleteOne({
      email: "testuser2026@example.com"
    });
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "testuser2026@example.com",
        password: "123456"
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe(
      "Registration successful. Please check your email to verify your account."
    );
    await User.updateOne(
      { email: "testuser2026@example.com" },
      { $set: { isVerified: true } }
    );
  });

  // TEST 6: Registration without name
  test("POST /api/auth/register should reject missing name", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        email: "missingname@example.com",
        password: "123456"
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  // TEST 7: Registration with invalid email
  test("POST /api/auth/register should reject invalid email", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "invalidemail",
        password: "123456"
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  // TEST 8: Registration with short password
  test("POST /api/auth/register should reject short password", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email: "shortpass@example.com",
        password: "123"
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

 // TEST 9: Duplicate email registration
test("POST /api/auth/register should reject already registered email", async () => {
  const response = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Test User",
      email: "testuser2026@example.com",
      password: "123456"
    });

  expect(response.status).toBe(409);
  expect(response.body.success).toBe(false);
});
});
