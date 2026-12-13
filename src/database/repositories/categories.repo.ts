import { and, asc, eq, sql } from 'drizzle-orm';
import { db } from '../index';
import { categories, transactions } from '../schema';
import type { Category, TransactionType } from '@/types';
import { generateId } from '@/utils/id';

export async function getCategories(options?: {
  type?: TransactionType;
  includeArchived?: boolean;
}): Promise<Category[]> {
  const conditions = [];
  if (options?.type) {
    conditions.push(eq(categories.type, options.type));
  }
  if (!options?.includeArchived) {
    conditions.push(eq(categories.isArchived, false));
  }

  return db
    .select()
    .from(categories)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(categories.isDefault), asc(categories.name));
}

export async function createCategory(input: {
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
}): Promise<Category> {
  const now = Date.now();
  const newCat: Category = {
    id: generateId('cat'),
    name: input.name.trim(),
    type: input.type,
    icon: input.icon,
    color: input.color,
    isDefault: false,
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  };

  await db.insert(categories).values(newCat);
  return newCat;
}

export async function updateCategory(
  id: string,
  input: {
    name: string;
    icon: string;
    color: string;
  },
): Promise<void> {
  await db
    .update(categories)
    .set({
      name: input.name.trim(),
      icon: input.icon,
      color: input.color,
      updatedAt: Date.now(),
    })
    .where(eq(categories.id, id));
}

export async function setCategoryArchived(
  id: string,
  archived: boolean,
): Promise<void> {
  await db
    .update(categories)
    .set({
      isArchived: archived,
      updatedAt: Date.now(),
    })
    .where(eq(categories.id, id));
}

export async function deleteCategoryIfUnused(id: string): Promise<void> {
  const usage = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(transactions)
    .where(eq(transactions.categoryId, id));

  const count = Number(usage[0]?.count ?? 0);
  if (count > 0) {
    throw new Error(
      'This category is linked to existing transactions. Archive it instead to preserve historical data.',
    );
  }

  await db.delete(categories).where(eq(categories.id, id));
}
