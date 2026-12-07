import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Stripe from "stripe";
import { Product, User } from "./models.js";
import { requireAuth, requireAdmin } from "./auth.js";

dotenv.config();
const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json());
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

app.get("/api/health", (_, res) => res.json({ status: "ok" }));

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password || password.length < 8)
      return res.status(400).json({ message: "Name, email and password (8+ characters) are required" });
    const exists = await User.findOne({ email });
    if (exists) return res.status(409).json({ message: "Email is already registered" });
    const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
    res.status(201).json({ id: user.id, name: user.name, email: user.email });
  } catch (e) { res.status(500).json({ message: "Could not register user" }); }
});

app.post("/api/auth/login", async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (!user || !(await bcrypt.compare(req.body.password || "", user.passwordHash)))
    return res.status(401).json({ message: "Invalid email or password" });
  const token = jwt.sign({ id: user.id, role: user.role, name: user.name }, process.env.JWT_SECRET, { expiresIn: "2h" });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

app.get("/api/products", async (_, res) => res.json(await Product.find().sort({ createdAt: -1 })));
app.post("/api/products", requireAuth, requireAdmin, async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json(product);
  } catch { res.status(400).json({ message: "Invalid product data" }); }
});
app.delete("/api/products/:id", requireAuth, requireAdmin, async (req, res) => {
  const deleted = await Product.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ message: "Product not found" });
  res.json({ message: "Product deleted" });
});

app.post("/api/checkout", requireAuth, async (req, res) => {
  if (!stripe) return res.status(503).json({ message: "Stripe is not configured. Add STRIPE_SECRET_KEY to server/.env." });
  const items = await Product.find({ _id: { $in: (req.body.items || []).map(i => i.productId) } });
  const lineItems = items.map(p => {
    const quantity = Math.max(1, Math.min(10, Number(req.body.items.find(i => i.productId === p.id)?.quantity || 1)));
    return { price_data: { currency: "inr", product_data: { name: p.name },
      unit_amount: Math.round(p.price * 100) }, quantity };
  });
  if (!lineItems.length) return res.status(400).json({ message: "Cart is empty" });
  const session = await stripe.checkout.sessions.create({
    mode: "payment", line_items: lineItems,
    success_url: `${process.env.CLIENT_URL}/?payment=success`,
    cancel_url: `${process.env.CLIENT_URL}/?payment=cancelled`
  });
  res.json({ url: session.url });
});

const port = process.env.PORT || 5000;
await mongoose.connect(process.env.MONGODB_URI);
app.listen(port, () => console.log(`The Heaven API running on http://localhost:${port}`));
