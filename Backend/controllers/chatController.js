import Chat from '../models/chatModel.js';

// Save a new message to chat
export const saveMessage = async (req, res) => {
  const { sender, receiver, text } = req.body;
  if (!sender || !receiver || !text) {
    return res.status(400).json({ message: 'Missing required fields.' });
  }
  try {
    // Find chat between these two users (order doesn't matter)
    let chat = await Chat.findOne({ users: { $all: [sender, receiver] } });
    if (!chat) {
      chat = new Chat({ users: [sender, receiver], messages: [] });
    }
    chat.messages.push({ sender, receiver, text });
    await chat.save();
    res.status(201).json(chat);
  } catch (err) {
    res.status(500).json({ message: 'Error saving message', error: err.message });
  }
};

// Get all messages between two users
export const getMessages = async (req, res) => {
  const { userA, userB } = req.query;
  if (!userA || !userB) {
    return res.status(400).json({ message: 'Missing user IDs.' });
  }
  try {
    const chat = await Chat.findOne({ users: { $all: [userA, userB] } });
    res.json(chat ? chat.messages : []);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching messages', error: err.message });
  }
};

// Get all chat partners for a user
export const getChatPartners = async (req, res) => {
  const { userId } = req.query;
  if (!userId) {
    return res.status(400).json({ message: 'Missing userId.' });
  }
  try {
    const chats = await Chat.find({ users: userId });
    // Get the other user in each chat
    const partners = chats.map(chat => chat.users.find(id => id.toString() !== userId));
    res.json(partners);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching chat partners', error: err.message });
  }
};
