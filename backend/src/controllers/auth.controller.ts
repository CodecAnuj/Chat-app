import type { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { generateToken, getCookieOptions } from "../lib/utils.js";
import User from "../models/user.model.js";
import { uploadImageToCloudinary } from "../lib/cloudinary.js";
import type { HttpError, PublicUser } from "../types/index.js";

const formatAuthUser = (user: PublicUser) => ({
  _id: user._id,
  fullName: user.fullName,
  email: user.email,
  profilePic: user.profilePic,
  createdAt: user.createdAt,
});

export const signup = async (req: Request, res: Response): Promise<void> => {
  const { fullName, email, password } = req.body as {
    fullName?: string;
    email?: string;
    password?: string;
  };

  try {
    const trimmedName = fullName?.trim();
    const normalizedEmail = email?.trim().toLowerCase();

    if (!trimmedName || !normalizedEmail || !password) {
      res.status(400).json({ message: "All fields are required" });
      return;
    }

    if (password.length < 6) {
      res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
      return;
    }

    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      res.status(400).json({ message: "Email already exists" });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      fullName: trimmedName,
      email: normalizedEmail,
      password: hashedPassword,
    });

    await newUser.save();
    generateToken(newUser._id.toString(), res);

    res.status(201).json(formatAuthUser(newUser));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.log("Error in signup controller", message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body as {
    email?: string;
    password?: string;
  };

  try {
    const normalizedEmail = email?.trim().toLowerCase();

    if (!normalizedEmail || !password) {
      res.status(400).json({ message: "Email and password are required" });
      return;
    }

    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      res.status(400).json({ message: "Invalid credentials" });
      return;
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      res.status(400).json({ message: "Invalid credentials" });
      return;
    }

    generateToken(user._id.toString(), res);

    res.status(200).json(formatAuthUser(user));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.log("Error in login controller", message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const logout = (_req: Request, res: Response): void => {
  try {
    const { maxAge: _maxAge, ...clearCookieOptions } = getCookieOptions();
    res.clearCookie("jwt", clearCookieOptions);
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.log("Error in logout controller", message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const updateProfile = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { profilePic } = req.body as { profilePic?: unknown };
    const userId = req.user?._id;

    if (!userId) {
      res.status(401).json({ message: "Unauthorized" });
      return;
    }

    if (!profilePic) {
      res.status(400).json({ message: "Profile picture is required" });
      return;
    }

    const secureUrl = await uploadImageToCloudinary(
      profilePic,
      "chatty/avatars"
    );
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { profilePic: secureUrl },
      { new: true }
    ).select("-password");

    res.status(200).json(updatedUser);
  } catch (error) {
    const err = error as HttpError;
    const status = err.statusCode || 500;
    console.error("Error in updateProfile controller:", {
      status,
      message: err.message,
    });
    res.status(status).json({
      message: err.statusCode ? err.message : "Internal Server Error",
    });
  }
};

export const checkAuth = async (req: Request, res: Response): Promise<void> => {
  try {
    res.status(200).json(req.user);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.log("Error in checkAuth controller", message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
