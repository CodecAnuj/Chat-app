import mongoose from "mongoose";
import Message from "../models/message.model.js";
import User from "../models/user.model.js";

import { uploadImageToCloudinary } from "../lib/cloudinary.js";
import { io } from "../lib/socket.js";

const markConversationSeen = async (senderId, receiverId) => {
  const seenAt = new Date();
  const result = await Message.updateMany(
    { senderId, receiverId, seen: false },
    { $set: { seen: true, seenAt } }
  );

  if (result.modifiedCount > 0) {
    io.to(senderId.toString()).emit("messagesSeen", {
      seenByUserId: receiverId.toString(),
      seenAt,
    });
  }

  return result.modifiedCount;
};

export const getUsersForSidebar = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;
    const [filteredUsers, unreadAgg] = await Promise.all([
      User.find({ _id: { $ne: loggedInUserId } })
        .select("-password")
        .lean(),
      Message.aggregate([
        { $match: { receiverId: loggedInUserId, seen: false } },
        { $group: { _id: "$senderId", count: { $sum: 1 } } },
      ]),
    ]);

    const unreadMap = new Map(
      unreadAgg.map((item) => [item._id.toString(), item.count])
    );

    const usersWithUnread = filteredUsers.map((user) => ({
      ...user,
      unreadCount: unreadMap.get(user._id.toString()) || 0,
    }));

    res.status(200).json(usersWithUnread);
  } catch (error) {
    console.log("Error in getUsersForSidebar controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { id: userToChatId } = req.params;
    const myId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(userToChatId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    await markConversationSeen(userToChatId, myId);

    const messages = await Message.find({
      $or: [
        { senderId: myId, receiverId: userToChatId },
        { senderId: userToChatId, receiverId: myId },
      ],
    }).sort({ createdAt: 1 });

    res.status(200).json(messages);
  } catch (error) {
    console.log("Error in getMessages controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const markMessagesAsSeen = async (req, res) => {
  try {
    const { id: senderId } = req.params;
    const myId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(senderId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const updatedCount = await markConversationSeen(senderId, myId);
    res.status(200).json({ updatedCount });
  } catch (error) {
    console.log("Error in markMessagesAsSeen controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { text, image } = req.body;
    const { id: receiverId } = req.params;
    const senderId = req.user._id;

    if (!mongoose.Types.ObjectId.isValid(receiverId)) {
      return res.status(400).json({ message: "Invalid recipient ID" });
    }

    const trimmedText = typeof text === "string" ? text.trim() : "";
    if (!trimmedText && !image) {
      return res
        .status(400)
        .json({ message: "Message text or image is required" });
    }

    const recipientExists = await User.exists({ _id: receiverId });
    if (!recipientExists) {
      return res.status(404).json({ message: "Recipient not found" });
    }

    let imageUrl;
    if (image) {
      imageUrl = await uploadImageToCloudinary(image, "chatty/messages");
    }

    const newMessage = new Message({
      senderId,
      receiverId,
      text: trimmedText || undefined,
      image: imageUrl,
    });

    await newMessage.save();

    io.to(receiverId.toString()).emit("newMessage", newMessage);

    res.status(201).json(newMessage);
  } catch (error) {
    console.log("Error in sendMessage controller", error.message);
    const status = error.statusCode || 500;
    res.status(status).json({
      message: error.statusCode ? error.message : "Internal Server Error",
    });
  }
};
