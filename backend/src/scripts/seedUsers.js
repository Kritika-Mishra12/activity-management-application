import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDb } from "../config/db.js";
import { User } from "../models/User.js";

const users = [
  { name: "Admin User", email: "admin@example.com", password: "password123", role: "admin" },
  { name: "Alice", email: "alice@example.com", password: "password123", role: "user" },
  { name: "Bob", email: "bob@example.com", password: "password123", role: "user" },
  { name: "Carol", email: "carol@example.com", password: "password123", role: "user" },
  { name: "Dan", email: "dan@example.com", password: "password123", role: "user" },
  { name: "Eve", email: "eve@example.com", password: "password123", role: "user" },
];

async function run() {
  await connectDb();
  for (const u of users) {
    const existing = await User.findOne({ email: u.email });
    if (existing) {
      console.log("Skip (exists):", u.email);
      continue;
    }
    const passwordHash = await bcrypt.hash(u.password, 12);
    await User.create({
      name: u.name,
      email: u.email,
      passwordHash,
      role: u.role,
    });
    console.log("Created:", u.email, `(${u.role})`);
  }
  await mongoose.disconnect();
  console.log("Done.");
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
