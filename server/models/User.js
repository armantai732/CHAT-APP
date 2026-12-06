
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    about: {
      type: String,
      default: "Hey there! I am using ChatPro.",
      trim: true,
    },

    avatar: {
      type: String,
      default:
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    },

    blockedUsers: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },

        blockedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    settings: {
      notifs: {
        msg: { type: Boolean, default: true },
        group: { type: Boolean, default: true },
        call: { type: Boolean, default: true },
        sound: { type: Boolean, default: true },
      },

      privacy: {
        lastSeen: {
          type: String,
          enum: ["everyone", "contacts", "nobody"],
          default: "everyone",
        },

        profilePhoto: {
          type: String,
          enum: ["everyone", "contacts", "nobody"],
          default: "everyone",
        },

        readReceipts: {
          type: Boolean,
          default: true,
        },

        twoFactor: {
          type: Boolean,
          default: false,
        },
      },

      theme: {
        type: String,
        enum: ["light", "dark"],
        default: "light",
      },

      fontSize: {
        type: Number,
        min: 12,
        max: 22,
        default: 15,
      },
    },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;
