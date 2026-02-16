import {
  CashMovementType,
  CashSessionStatus,
  PaymentMethod,
  Prisma,
} from "@prisma/client";

import { prisma } from "../../lib/prisma.js";
import { AppError } from "../../middlewares/errorHandler.js";
import type {
  AddCashMovementBody,
  AddExpenseBody,
  OpenCashSessionBody,
  RegisterOrderPaymentBody,
} from "./finance.dto.js";

type DbClient = Prisma.TransactionClient | typeof prisma;

async function findOpenSession(client: DbClient) {
  return client.cashSession.findFirst({
    where: { status: CashSessionStatus.OPEN },
    orderBy: { openedAt: "desc" },
  });
}

async function requireOpenSession(client: DbClient) {
  const openSession = await findOpenSession(client);

  if (!openSession) {
    throw new AppError(409, "CASH_SESSION_NOT_OPEN", "No open cash session found");
  }

  return openSession;
}

export async function openCashSession(data: OpenCashSessionBody, userId: string) {
  const existing = await findOpenSession(prisma);

  if (existing) {
    throw new AppError(409, "CASH_SESSION_ALREADY_OPEN", "An open cash session already exists");
  }

  return prisma.cashSession.create({
    data: {
      initialAmount: data.initialAmount,
      openedById: userId,
      status: CashSessionStatus.OPEN,
    },
  });
}

export async function getOpenCashSession() {
  return prisma.cashSession.findFirst({
    where: { status: CashSessionStatus.OPEN },
    include: {
      openedBy: {
        select: {
          id: true,
          username: true,
          role: true,
        },
      },
    },
    orderBy: {
      openedAt: "desc",
    },
  });
}

export async function addCashMovement(data: AddCashMovementBody, userId: string) {
  const session = await requireOpenSession(prisma);

  return prisma.cashMovement.create({
    data: {
      sessionId: session.id,
      type: data.type,
      amount: data.amount,
      note: data.note,
      createdById: userId,
    },
  });
}

export async function addExpense(data: AddExpenseBody, userId: string) {
  const session = await requireOpenSession(prisma);

  return prisma.expense.create({
    data: {
      sessionId: session.id,
      category: data.category,
      amount: data.amount,
      description: data.description,
      createdById: userId,
    },
  });
}

export async function registerOrderPayment(data: RegisterOrderPaymentBody) {
  const session = await requireOpenSession(prisma);

  return prisma.orderPayment.create({
    data: {
      sessionId: session.id,
      method: data.method,
      amount: data.amount,
      received: data.received,
      note: data.note,
    },
  });
}

export async function closeCashSession(countedCash: number, userId: string) {
  return prisma.$transaction(async (tx) => {
    const session = await requireOpenSession(tx);

    const [cashPayments, entryMovements, withdrawMovements, expenses, pixPayments, cardPayments, ifoodPayments] =
      await Promise.all([
        tx.orderPayment.aggregate({
          where: {
            sessionId: session.id,
            method: PaymentMethod.CASH,
            received: true,
          },
          _sum: { amount: true },
        }),
        tx.cashMovement.aggregate({
          where: {
            sessionId: session.id,
            type: CashMovementType.ENTRY,
          },
          _sum: { amount: true },
        }),
        tx.cashMovement.aggregate({
          where: {
            sessionId: session.id,
            type: CashMovementType.WITHDRAW,
          },
          _sum: { amount: true },
        }),
        tx.expense.aggregate({
          where: {
            sessionId: session.id,
          },
          _sum: { amount: true },
        }),
        tx.orderPayment.aggregate({
          where: {
            sessionId: session.id,
            method: PaymentMethod.PIX,
            received: true,
          },
          _sum: { amount: true },
        }),
        tx.orderPayment.aggregate({
          where: {
            sessionId: session.id,
            method: {
              in: [PaymentMethod.CREDIT_CARD, PaymentMethod.DEBIT_CARD],
            },
            received: true,
          },
          _sum: { amount: true },
        }),
        tx.orderPayment.aggregate({
          where: {
            sessionId: session.id,
            method: PaymentMethod.IFOOD,
            received: true,
          },
          _sum: { amount: true },
        }),
      ]);

    const expectedCash =
      session.initialAmount +
      (cashPayments._sum.amount ?? 0) +
      (entryMovements._sum.amount ?? 0) -
      (withdrawMovements._sum.amount ?? 0) -
      (expenses._sum.amount ?? 0);

    const difference = countedCash - expectedCash;

    await tx.cashSession.update({
      where: { id: session.id },
      data: {
        status: CashSessionStatus.CLOSED,
        closedAt: new Date(),
        closedById: userId,
      },
    });

    const closing = await tx.cashClosing.create({
      data: {
        sessionId: session.id,
        countedCash,
        expectedCash,
        difference,
        totalPix: pixPayments._sum.amount ?? 0,
        totalCard: cardPayments._sum.amount ?? 0,
        totalIfood: ifoodPayments._sum.amount ?? 0,
        createdById: userId,
      },
    });

    return {
      sessionId: session.id,
      closing,
    };
  });
}

export async function getCashSessionReport(sessionId: string) {
  const session = await prisma.cashSession.findUnique({
    where: { id: sessionId },
    include: {
      openedBy: {
        select: {
          id: true,
          username: true,
          role: true,
        },
      },
      closedBy: {
        select: {
          id: true,
          username: true,
          role: true,
        },
      },
      cashMovements: true,
      orderPayments: true,
      expenses: true,
      cashClosing: true,
    },
  });

  if (!session) {
    throw new AppError(404, "CASH_SESSION_NOT_FOUND", "Cash session not found");
  }

  const totalCashPayments = session.orderPayments
    .filter((payment) => payment.method === PaymentMethod.CASH && payment.received)
    .reduce((sum, payment) => sum + payment.amount, 0);

  const totalPix = session.orderPayments
    .filter((payment) => payment.method === PaymentMethod.PIX && payment.received)
    .reduce((sum, payment) => sum + payment.amount, 0);

  const totalCard = session.orderPayments
    .filter(
      (payment) =>
        (payment.method === PaymentMethod.CREDIT_CARD || payment.method === PaymentMethod.DEBIT_CARD) &&
        payment.received,
    )
    .reduce((sum, payment) => sum + payment.amount, 0);

  const totalIfood = session.orderPayments
    .filter((payment) => payment.method === PaymentMethod.IFOOD && payment.received)
    .reduce((sum, payment) => sum + payment.amount, 0);

  const totalEntries = session.cashMovements
    .filter((movement) => movement.type === CashMovementType.ENTRY)
    .reduce((sum, movement) => sum + movement.amount, 0);

  const totalWithdraws = session.cashMovements
    .filter((movement) => movement.type === CashMovementType.WITHDRAW)
    .reduce((sum, movement) => sum + movement.amount, 0);

  const totalExpenses = session.expenses.reduce((sum, expense) => sum + expense.amount, 0);

  const expectedCash = session.initialAmount + totalCashPayments + totalEntries - totalWithdraws - totalExpenses;

  return {
    session,
    totals: {
      totalCashPayments,
      totalPix,
      totalCard,
      totalIfood,
      totalEntries,
      totalWithdraws,
      totalExpenses,
      expectedCash,
      countedCash: session.cashClosing?.countedCash ?? null,
      difference: session.cashClosing?.difference ?? null,
    },
  };
}

export async function getDailyReport(date: string) {
  const start = new Date(`${date}T00:00:00`);

  if (Number.isNaN(start.getTime())) {
    throw new AppError(400, "INVALID_DATE", "date must follow YYYY-MM-DD");
  }

  const end = new Date(start);
  end.setDate(end.getDate() + 1);

  const sessions = await prisma.cashSession.findMany({
    where: {
      openedAt: {
        gte: start,
        lt: end,
      },
    },
    include: {
      cashClosing: true,
      cashMovements: true,
      orderPayments: true,
      expenses: true,
    },
    orderBy: {
      openedAt: "asc",
    },
  });

  const summarizedSessions = sessions.map((session) => {
    const totalSales = session.orderPayments
      .filter((payment) => payment.received)
      .reduce((sum, payment) => sum + payment.amount, 0);

    const totalExpenses = session.expenses.reduce((sum, expense) => sum + expense.amount, 0);

    return {
      id: session.id,
      status: session.status,
      initialAmount: session.initialAmount,
      openedAt: session.openedAt,
      closedAt: session.closedAt,
      totalSales,
      totalExpenses,
      difference: session.cashClosing?.difference ?? null,
    };
  });

  const totals = summarizedSessions.reduce(
    (acc, session) => {
      acc.initialAmount += session.initialAmount;
      acc.totalSales += session.totalSales;
      acc.totalExpenses += session.totalExpenses;
      acc.totalDifference += session.difference ?? 0;
      return acc;
    },
    {
      initialAmount: 0,
      totalSales: 0,
      totalExpenses: 0,
      totalDifference: 0,
    },
  );

  return {
    date,
    sessions: summarizedSessions,
    totals: {
      sessionCount: summarizedSessions.length,
      ...totals,
    },
  };
}
