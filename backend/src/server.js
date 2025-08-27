import express from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";

const app = express();
app.use(cors());
app.use(express.json());

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || "dev";
const PORT = process.env.PORT || 4001;

function auth(requiredRole = null) {
  return (req, res, next) => {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: "Unauthorized" });
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      if (requiredRole && payload.role !== requiredRole) {
        return res.status(403).json({ error: "Forbidden" });
      }
      req.user = payload;
      next();
    } catch {
      return res.status(401).json({ error: "Unauthorized" });
    }
  };
}

app.post("/auth/register", async (req, res) => {
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(6),
    role: z.enum(["admin", "user"]).optional()
  });
  const { email, password, role } = schema.parse(req.body);
  const hash = bcrypt.hashSync(password, 10);
  const user = await prisma.user.create({ data: { email, password: hash, role: role || "user" } });
  res.json({ id: user.id, email: user.email });
});

app.post("/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return res.status(401).json({ error: "Invalid credentials" });
  const ok = bcrypt.compareSync(password, user.password);
  if (!ok) return res.status(401).json({ error: "Invalid credentials" });
  const token = jwt.sign({ sub: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: "2h" });
  res.json({ token });
});

app.get("/invoices", auth(), async (req, res) => {
  const invoices = await prisma.invoice.findMany({ where: { userId: req.user.sub }, include: { payments: true } });
  res.json(invoices);
});

app.post("/invoices", auth(), async (req, res) => {
  const schema = z.object({
    customer: z.string().min(1),
    amount: z.number().int().positive()
  });
  const { customer, amount } = schema.parse(req.body);
  const count = await prisma.invoice.count();
  const number = `INV-${String(count + 1).padStart(5, "0")}`;
  const inv = await prisma.invoice.create({
    data: { number, customer, amount, userId: req.user.sub, status: "DRAFT" }
  });
  res.status(201).json(inv);
});

app.patch("/invoices/:id", auth(), async (req, res) => {
  const { id } = req.params;
  const { status } = z.object({ status: z.enum(["DRAFT", "SENT", "PAID"]) }).parse(req.body);
  const updated = await prisma.invoice.update({ where: { id: Number(id) }, data: { status } });
  res.json(updated);
});

app.post("/payments", auth(), async (req, res) => {
  const { invoiceId, amount } = z.object({ invoiceId: z.number().int(), amount: z.number().int().positive() }).parse(req.body);
  const payment = await prisma.payment.create({ data: { invoiceId, amount } });
  res.status(201).json(payment);
});

app.get("/kpis", auth(), async (req, res) => {
  const invoices = await prisma.invoice.findMany({ where: { userId: req.user.sub }, include: { payments: true } });
  const totalPaid = invoices.reduce((sum, i) => sum + i.payments.reduce((s, p) => s + p.amount, 0), 0);
  const outstanding = invoices.reduce((sum, i) => sum + (i.status !== "PAID" ? i.amount : 0), 0);
  res.json({ totalPaid, outstanding });
});

app.listen(PORT, () => {
  console.log(`API on http://localhost:${PORT}`);
});
