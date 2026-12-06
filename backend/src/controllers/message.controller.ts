import type { Request, Response } from "express";
import mongoose, { type Types } from "mongoose";
import Message from "../models/message.model.js";
import User from "../models/user.model.js";
import { uploadImageToCloudinary } from "../lib/cloudinary.js";
import { io } from "../lib/socket.js";
import type { HttpError, PublicUser } from "../types/index.js";

const getParamString = (value: string | string[] | undefined): string =>
  Array.isArray(value) ? value[0] ?? "" : value ?? "";

const markConversationSeen = async (
  senderId: string | Types.ObjectId,
  receiverId: string | Types.ObjectId
): Promise<number> => {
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

export const getUsersForSidebar = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const loggedInUserId = req.user?._id;
    if (!loggedInUserId) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    const [filteredUsers, unreadAgg] = await Promise.all([
      User.find({ _id: { $ne: loggedInUserId } })
        .select("-password")
        .lean<PublicUser[]>(),
      Message.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: { receiverId: loggedInUserId, seen: false } },
        { $group: { _id: "$senderId", count: { $sum: 1 } } },
      ]),
    ]);

    const unreadMap = new Map<string, number>(
      unreadAgg.map((item) => [item._id.toString(), item.count])
    );

    const usersWithUnread = filteredUsers.map((user) => ({
      ...user,
      unreadCount: unreadMap.get(user._id.toString()) || 0,
    }));

    res.status(200).json(usersWithUnread);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.log("Error in getUsersForSidebar controller", message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const getMessages = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userToChatId = getParamString(req.params.id);
    const myId = req.user?._id;

    if (!myId) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(userToChatId)) {
      res.status(400).json({ message: "Invalid user ID" });
      return;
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
    const message = error instanceof Error ? error.message : "Unknown error";
    console.log("Error in getMessages controller", message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const markMessagesAsSeen = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const senderId = getParamString(req.params.id);
    const myId = req.user?._id;

    if (!myId) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(senderId)) {
      res.status(400).json({ message: "Invalid user ID" });
      return;
    }

    const updatedCount = await markConversationSeen(senderId, myId);
    res.status(200).json({ updatedCount });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.log("Error in markMessagesAsSeen controller", message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const sendMessage = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { text, image } = req.body as { text?: unknown; image?: unknown };
    const receiverId = getParamString(req.params.id);
    const senderId = req.user?._id;

    if (!senderId) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(receiverId)) {
      res.status(400).json({ message: "Invalid recipient ID" });
      return;
    }

    const trimmedText = typeof text === "string" ? text.trim() : "";
    if (!trimmedText && !image) {
      res.status(400).json({ message: "Message text or image is required" });
      return;
    }

    const recipientExists = await User.exists({ _id: receiverId });
    if (!recipientExists) {
      res.status(404).json({ message: "Recipient not found" });
      return;
    }

    let imageUrl: string | undefined;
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
    const err = error as HttpError;
    const status = err.statusCode || 500;
    console.error("Error in sendMessage controller:", {
      status,
      message: err.message,
    });
    res.status(status).json({
      message: err.statusCode ? err.message : "Internal Server Error",
    });
  }
};
