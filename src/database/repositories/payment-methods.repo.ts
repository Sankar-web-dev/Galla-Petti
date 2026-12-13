import { asc, eq, sql } from 'drizzle-orm';
import { db } from '../index';
import { paymentMethods, transactions } from '../schema';
import type { PaymentMethod } from '@/types';
import { generateId } from '@/utils/id';

export async function getPaymentMethods(options?: {
  includeArchived?: boolean;
}): Promise<PaymentMethod[]> {
  return db
    .select()
    .from(paymentMethods)
    .where(
      !options?.includeArchived
        ? eq(paymentMethods.isArchived, false)
        : undefined,
    )
    .orderBy(asc(paymentMethods.createdAt), asc(paymentMethods.name));
}

export async function createPaymentMethod(input: {
  name: string;
  icon: string;
}): Promise<PaymentMethod> {
  const row: PaymentMethod = {
    id: generateId('pm'),
    name: input.name.trim(),
    icon: input.icon,
    isArchived: false,
    createdAt: Date.now(),
  };

  await db.insert(paymentMethods).values(row);
  return row;
}

export async function updatePaymentMethod(
  id: string,
  input: { name: string; icon: string },
): Promise<void> {
  await db
    .update(paymentMethods)
    .set({
      name: input.name.trim(),
      icon: input.icon,
    })
    .where(eq(paymentMethods.id, id));
}

export async function setPaymentMethodArchived(
  id: string,
  archived: boolean,
): Promise<void> {
  await db
    .update(paymentMethods)
    .set({ isArchived: archived })
    .where(eq(paymentMethods.id, id));
}

export async function deletePaymentMethodIfUnused(id: string): Promise<void> {
  const usage = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(transactions)
    .where(eq(transactions.paymentMethodId, id));

  const count = Number(usage[0]?.count ?? 0);
  if (count > 0) {
    throw new Error(
      'This payment method is linked to existing transactions. Archive it instead to preserve historical data.',
    );
  }

  await db.delete(paymentMethods).where(eq(paymentMethods.id, id));
}
