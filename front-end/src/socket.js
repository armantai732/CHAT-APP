
import { io } from "socket.io-client";

const SOCKET_URL = (
  import.meta.env.VITE_SOCKET_URL || ""
).trim().replace(/\/+$/, "");

if (!SOCKET_URL) {
  throw new Error("VITE_SOCKET_URL is missing");
}

export const socket = io(SOCKET_URL, {
  path: "/socket.io",
  transports: ["websocket"],
  reconnection: true,
  reconnectionAttempts: 10,
  reconnectionDelay: 2000,
  timeout: 20000,
});

socket.on("connect", () => {
  console.log("Socket Connected:", socket.id);
});

socket.on("connect_error", (error) => {
  console.error("Socket Error:", error.message);
});

socket.on("disconnect", (reason) => {
  console.log("Socket Disconnected:", reason);
});
