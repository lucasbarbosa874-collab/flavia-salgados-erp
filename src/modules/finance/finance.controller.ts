import type { NextFunction, Request, Response } from "express";

import { AppError } from "../../middlewares/errorHandler.js";
import {
  addCashMovementBodySchema,
  addExpenseBodySchema,
  closeCashSessionBodySchema,
  dailyReportQuerySchema,
  openCashSessionBodySchema,
  registerOrderPaymentBodySchema,
  sessionReportParamsSchema,
} from "./finance.dto.js";
import {
  addCashMovement,
  addExpense,
  closeCashSession,
  getCashSessionReport,
  getDailyReport,
  getOpenCashSession,
  openCashSession,
  registerOrderPayment,
} from "./finance.service.js";

function requireUserId(req: Request) {
  if (!req.user) {
    throw new AppError(401, "UNAUTHORIZED", "User not authenticated");
  }

  return req.user.id;
}

export async function openCashSessionController(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = openCashSessionBodySchema.parse(req.body);
    const userId = requireUserId(req);

    const result = await openCashSession(payload, userId);

    return res.status(201).json({
      ok: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getOpenCashSessionController(_req: Request, res: Response, next: NextFunction) {
  try {
    const result = await getOpenCashSession();

    return res.status(200).json({
      ok: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function addCashMovementController(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = addCashMovementBodySchema.parse(req.body);
    const userId = requireUserId(req);

    const result = await addCashMovement(payload, userId);

    return res.status(201).json({
      ok: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function addExpenseController(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = addExpenseBodySchema.parse(req.body);
    const userId = requireUserId(req);

    const result = await addExpense(payload, userId);

    return res.status(201).json({
      ok: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function registerOrderPaymentController(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = registerOrderPaymentBodySchema.parse(req.body);

    const result = await registerOrderPayment(payload);

    return res.status(201).json({
      ok: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function closeCashSessionController(req: Request, res: Response, next: NextFunction) {
  try {
    const payload = closeCashSessionBodySchema.parse(req.body);
    const userId = requireUserId(req);

    const result = await closeCashSession(payload.countedCash, userId);

    return res.status(200).json({
      ok: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getCashSessionReportController(req: Request, res: Response, next: NextFunction) {
  try {
    const { sessionId } = sessionReportParamsSchema.parse(req.params);
    const result = await getCashSessionReport(sessionId);

    return res.status(200).json({
      ok: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getDailyReportController(req: Request, res: Response, next: NextFunction) {
  try {
    const { date } = dailyReportQuerySchema.parse(req.query);
    const result = await getDailyReport(date);

    return res.status(200).json({
      ok: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}
