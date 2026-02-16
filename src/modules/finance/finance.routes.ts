import { Role } from "@prisma/client";
import { Router } from "express";

import { requireRole } from "../../middlewares/requireRole.js";
import {
  addCashMovementController,
  addExpenseController,
  closeCashSessionController,
  getCashSessionReportController,
  getDailyReportController,
  getOpenCashSessionController,
  openCashSessionController,
  registerOrderPaymentController,
} from "./finance.controller.js";

const financeRouter = Router();

financeRouter.post("/cash/open", requireRole(Role.SUPERVISOR, Role.ATTENDANT), openCashSessionController);
financeRouter.get("/cash/open", requireRole(Role.SUPERVISOR, Role.ATTENDANT), getOpenCashSessionController);
financeRouter.post("/cash/movements", requireRole(Role.SUPERVISOR, Role.ATTENDANT), addCashMovementController);
financeRouter.post("/cash/expenses", requireRole(Role.SUPERVISOR, Role.ATTENDANT), addExpenseController);
financeRouter.post("/cash/payments", requireRole(Role.SUPERVISOR, Role.ATTENDANT), registerOrderPaymentController);
financeRouter.post("/cash/close", requireRole(Role.SUPERVISOR), closeCashSessionController);
financeRouter.get("/cash/:sessionId/report", requireRole(Role.SUPERVISOR, Role.ATTENDANT), getCashSessionReportController);
financeRouter.get("/reports/daily", requireRole(Role.SUPERVISOR), getDailyReportController);

export default financeRouter;
