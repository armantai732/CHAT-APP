# ChatPro - Real-Time Full-Stack Chat Application (Media, Links & Files Enabled)

## Features
- **Database Auth (`/api/auth/register` & `/api/auth/login`)**: MongoDB + bcrypt + JWT
- **Username Search & Direct Chat (`/api/users/search` & `/api/chats/direct`)**
- **Real-Time Messaging & Live Typing (`Socket.io`)**
- **Photo, Video, Document/File Upload (`Multer` -> `/api/upload` & `/uploads/...`)**
- **Clickable Links Detection**: Any URL pasted in chat automatically becomes clickable
- **Clean Round-Avatar Profile Page**

## Backend Folder Structure (`server/`)
- `config/db.js` - MongoDB Connection
- `models/` - `User.js`, `Chat.js`, `Message.js`
- `controllers/` - `authController.js`, `userController.js`, `chatController.js`, `messageController.js`, `uploadController.js`
- `routes/` - `authRoutes.js`, `userRoutes.js`, `chatRoutes.js`, `messageRoutes.js`, `uploadRoutes.js`
- `middleware/` - `authMiddleware.js`, `uploadMiddleware.js`
- `socket/` - `socketHandler.js`
- `uploads/` - Uploaded photos, videos, and files
- `.env` - `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `MAX_FILE_SIZE_MB`

## How to Run
1. **Backend:**
   ```bash
   cd server
   npm install
   npm start
   ```
2. **Frontend:**
   ```bash
   cd chatpro-app
   npm install
   npm run dev
   ```
