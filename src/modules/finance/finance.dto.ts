import { CashMovementType, ExpenseCategory, PaymentMethod } from "@prisma/client";
import { z } from "zod";

export const openCashSessionBodySchema = z.object({
  initialAmount: z.coerce.number().int().min(0),
});

export const addCashMovementBodySchema = z.object({
  type: z.nativeEnum(CashMovementType),
  amount: z.coerce.number().int().positive(),
  note: z.string().trim().max(500).optional(),
});

export const addExpenseBodySchema = z.object({
  category: z.nativeEnum(ExpenseCategory),
  amount: z.coerce.number().int().positive(),
  description: z.string().trim().max(500).optional(),
});

export const registerOrderPaymentBodySchema = z.object({
  method: z.nativeEnum(PaymentMethod),
  amount: z.coerce.number().int().positive(),
  received: z.boolean().optional().default(true),
  note: z.string().trim().max(500).optional(),
});

export const closeCashSessionBodySchema = z.object({
  countedCash: z.coerce.number().int().min(0),
});

export const sessionReportParamsSchema = z.object({
  sessionId: z.string().min(1),
});

export const dailyReportQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export type OpenCashSessionBody = z.infer<typeof openCashSessionBodySchema>;
export type AddCashMovementBody = z.infer<typeof addCashMovementBodySchema>;
export type AddExpenseBody = z.infer<typeof addExpenseBodySchema>;
export type RegisterOrderPaymentBody = z.infer<typeof registerOrderPaymentBodySchema>;
export type CloseCashSessionBody = z.infer<typeof closeCashSessionBodySchema>;
