export const currentUser = {
  name: "Arman Patel",
  status: "Online",
  about: "Full Stack Developer | Tech Lover ❤️",
  avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
  cover: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop&q=80"
};

export const chatsList = [
  {
    id: "1",
    name: "Ismail Bhai",
    lastMessage: "Hey! How are you?",
    typing: true,
    time: "10:24 AM",
    unread: 2,
    online: true,
    isGroup: false,
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    messages: [
      { id: 1, sender: "Ismail Bhai", text: "Hello Bro ❤️", time: "10:23 AM", isMe: false },
      { id: 2, sender: "Arman Patel", text: "Hey! How are you?", time: "10:24 AM", isMe: true }
    ]
  },
  {
    id: "2",
    name: "Friends Group",
    lastMessage: "Nice 👍",
    time: "Yesterday",
    unread: 0,
    online: true,
    isGroup: true,
    members: "12 Members",
    avatar: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=150&auto=format&fit=crop&q=80",
    messages: [
      { id: 1, sender: "Arman Patel", text: "Nice Group! 👌", time: "10:20 AM", isMe: false },
      { id: 2, sender: "Riyaz", text: "Welcome All 🙏", time: "10:22 AM", isMe: false, image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=400&auto=format&fit=crop&q=80" }
    ]
  },
  {
    id: "3",
    name: "Family Group",
    lastMessage: "Good Morning",
    time: "Yesterday",
    unread: 0,
    online: false,
    isGroup: true,
    members: "8 Members",
    avatar: "https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=150&auto=format&fit=crop&q=80",
    messages: [
      { id: 1, sender: "Mom", text: "Good Morning everyone!", time: "08:00 AM", isMe: false }
    ]
  }
];

export const contactsList = [
  { id: 1, name: "Ismail Bhai", status: "Online", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80" },
  { id: 2, name: "Riyaz", status: "Last seen 1h ago", avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80" },
  { id: 3, name: "Aman Sheikh", status: "Last seen 2h ago", avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80" },
  { id: 4, name: "Zaid Khan", status: "Last seen 1d ago", avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80" }
];

export const groupsList = [
  { id: 1, name: "Friends Group", members: "12 Members", activeText: "Active now", isActive: true },
  { id: 2, name: "Family Group", members: "8 Members", activeText: "2h ago", isActive: false },
  { id: 3, name: "College Friends", members: "15 Members", activeText: "1d ago", isActive: false }
];

export const callsList = [
  { id: 1, name: "Ismail Bhai", time: "Today, 10:20 AM", duration: "5 min", type: "incoming" },
  { id: 2, name: "Riyaz", time: "Yesterday, 8:45 PM", duration: "2 min", type: "missed" },
  { id: 3, name: "Aman Sheikh", time: "Yesterday, 7:12 PM", duration: "1 min", type: "outgoing" }
];