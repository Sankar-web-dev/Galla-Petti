import { sql } from 'drizzle-orm';
import { db } from './index';
import { categories, paymentMethods, settings } from './schema';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_PAYMENT_METHODS,
  DEFAULT_SETTINGS,
  SETTING_KEYS,
} from '@/constants/defaults';

const CURRENT_SEED_VERSION = '1';

export async function seedDatabaseIfNeeded(): Promise<void> {
  const existingSeed = await db
    .select()
    .from(settings)
    .where(sql`${settings.key} = ${SETTING_KEYS.SEED_VERSION}`)
    .limit(1);

  if (existingSeed.length > 0 && existingSeed[0].value === CURRENT_SEED_VERSION) {
    return;
  }

  const now = Date.now();

  await db.transaction(async (tx) => {
    for (const cat of DEFAULT_CATEGORIES) {
      await tx
        .insert(categories)
        .values({
          id: cat.id,
          name: cat.name,
          type: cat.type,
          icon: cat.icon,
          color: cat.color,
          isDefault: true,
          isArchived: false,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing();
    }

    for (const pm of DEFAULT_PAYMENT_METHODS) {
      await tx
        .insert(paymentMethods)
        .values({
          id: pm.id,
          name: pm.name,
          icon: pm.icon,
          isArchived: false,
          createdAt: now,
        })
        .onConflictDoNothing();
    }

    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      await tx
        .insert(settings)
        .values({
          key,
          value,
          updatedAt: now,
        })
        .onConflictDoNothing();
    }

    await tx
      .insert(settings)
      .values({
        key: SETTING_KEYS.SEED_VERSION,
        value: CURRENT_SEED_VERSION,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: settings.key,
        set: {
          value: CURRENT_SEED_VERSION,
          updatedAt: now,
        },
      });
  });
}

export async function resetSeedDefaults(): Promise<void> {
  const now = Date.now();
  await db.transaction(async (tx) => {
    for (const cat of DEFAULT_CATEGORIES) {
      await tx
        .insert(categories)
        .values({
          id: cat.id,
          name: cat.name,
          type: cat.type,
          icon: cat.icon,
          color: cat.color,
          isDefault: true,
          isArchived: false,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing();
    }

    for (const pm of DEFAULT_PAYMENT_METHODS) {
      await tx
        .insert(paymentMethods)
        .values({
          id: pm.id,
          name: pm.name,
          icon: pm.icon,
          isArchived: false,
          createdAt: now,
        })
        .onConflictDoNothing();
    }

    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      await tx
        .insert(settings)
        .values({
          key,
          value,
          updatedAt: now,
        })
        .onConflictDoNothing();
    }

    await tx
      .insert(settings)
      .values({
        key: SETTING_KEYS.SEED_VERSION,
        value: CURRENT_SEED_VERSION,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: settings.key,
        set: {
          value: CURRENT_SEED_VERSION,
          updatedAt: now,
        },
      });
  });
}
