import cors from "cors";
import express from "express";
import { authenticate } from "./middlewares/auth.js";
import { AppError, errorHandler } from "./middlewares/errorHandler.js";
import authRouter from "./modules/auth/auth.routes.js";
import financeRouter from "./modules/finance/finance.routes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  return res.status(200).json({
    ok: true,
    data: {
      status: "up",
      timestamp: new Date().toISOString(),
    },
  });
});

app.use("/auth", authRouter);
app.use("/admin", authenticate, financeRouter);

app.use((_req, _res, next) => {
  next(new AppError(404, "NOT_FOUND", "Route not found"));
});

app.use(errorHandler);

const port = Number(process.env.PORT) || 3333;

app.listen(port, () => {
  console.log(`🚀 Server running on port ${port}`);
});