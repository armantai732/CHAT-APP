
const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);

const authRoutes = require("./routes/authRoutes");
const initSocket = require("./socket/socketHandler");

const allowedOrigins = [
  "https://chat-app-five-mu-96.vercel.app",
  "http://localhost:5173",
];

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

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.send("ChatPro Backend is Running!");
});

app.use("/api/auth", authRoutes);

const io = new Server(server, {
  cors: corsOptions,
  transports: ["polling", "websocket"],
  pingTimeout: 60000,
  pingInterval: 25000,
});

io.engine.on("connection_error", (err) => {
  console.log("Socket connection error:", err.code, err.message);
});

initSocket(io);

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`ChatPro Server running on port ${PORT}`);
});
