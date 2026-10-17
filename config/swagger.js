const swaggerSpec = {
  openapi: "3.0.0",
  info: {
    title: "Jakariya Unode Auth API",
    version: "1.0.0",
    description: "Authentication, OTP verification, JWT refresh and password reset APIs.",
  },
  servers: [{ url: process.env.BASE_URL || "/api/v1" }],
  components: {
    securitySchemes: {
      cookieAuth: { type: "apiKey", in: "cookie", name: "accTkn" },
    },
    schemas: {
      SignupRequest: {
        type: "object",
        required: ["fullname", "email", "password"],
        properties: {
          fullname: { type: "string", example: "John Doe" },
          email: { type: "string", format: "email", example: "john@example.com" },
          password: { type: "string", example: "StrongPass123" },
        },
      },
      SigninRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", format: "email" },
          password: { type: "string" },
        },
      },
      VerifyOtpRequest: {
        type: "object",
        required: ["email", "otp"],
        properties: {
          email: { type: "string", format: "email" },
          otp: { type: "string", example: "123456" },
        },
      },
    },
  },
  paths: {
    "/auth/signup": {
      post: {
        summary: "Register a new user",
        requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/SignupRequest" } } } },
        responses: { 201: { description: "Signup successful" } },
      },
    },
    "/auth/verify-otp": {
      post: {
        summary: "Verify email OTP",
        requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/VerifyOtpRequest" } } } },
        responses: { 200: { description: "OTP verified" } },
      },
    },
    "/auth/signin": {
      post: {
        summary: "Sign in",
        requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/SigninRequest" } } } },
        responses: { 200: { description: "Signin successful" } },
      },
    },
    "/auth/refresh-token": {
      post: { summary: "Refresh access token", responses: { 200: { description: "Token refreshed" } } },
    },
    "/auth/signout": {
      post: { summary: "Sign out", responses: { 200: { description: "Logout successful" } } },
    },
  },
};

module.exports = swaggerSpec;
