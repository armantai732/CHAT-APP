
const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);

// Routes
const authRoutes = require("./routes/authRoutes");

// Socket
const initSocket = require("./socket/socketHandler");


// Allowed frontend URLs
const allowedOrigins = [
  "https://chat-app-vert-five-69.vercel.app",
  "http://localhost:5173",
];

// CORS configuration
const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("CORS blocked: " + origin));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

// Middleware
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Test route
app.get("/", (req, res) => {
  res.send("ChatPro Backend is Running!");
});

// Auth API routes
app.use("/api/auth", authRoutes);

// Socket.IO
const io = new Server(server, {
  cors: corsOptions,
  transports: ["polling", "websocket"],
});

// Initialize your existing socket events
initSocket(io);

// Server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`ChatPro Server running on port ${PORT}`);
});
