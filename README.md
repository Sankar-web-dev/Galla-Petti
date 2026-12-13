# Galla Petti — Offline Personal Expense Tracker

**Galla Petti** is an Android-first, completely offline personal expense tracker built with React Native, Expo SDK 58, TypeScript, NativeWind, Expo SQLite, and Drizzle ORM.

All financial data stays 100% on-device in SQLite—no cloud backend, no online accounts, no banking APIs, and no internet connection required.

---

## Download

[![Download APK](https://img.shields.io/badge/Download-APK-brightgreen)](https://drive.google.com/file/d/1LwVs1iQVSbkG-nky7mZL2zEscN3saXiO/view?usp=sharing)

Download the latest Android APK from Google Drive and install it directly on your phone (allow "install from unknown sources" if prompted).

---

## Features

- **Home Dashboard**: Time-of-day greeting, month selector, all-time available balance vs. selected month totals, privacy eye toggle, quick income/expense actions, monthly budget progress, and most recent transactions.
- **Add & Edit Transactions**: Fast numeric entry with safe integer paise parsing (max 2 decimal places), visual category selector with inline custom category creation, payment method labels, native date picker, Zod validation, duplicate-submission prevention, and haptic feedback.
- **Transaction History**: Date-grouped virtualized `SectionList` with per-day income/expense totals, search (title, category, notes), filtering (type, date presets, custom date range, category, payment method), and sorting (newest, oldest, highest, lowest).
- **Interactive Spending Calendar**: Monday-first 7-column calendar grid powered by a single grouped SQLite query per month. Supports Expenses (with customizable 5-level colour thresholds), Income, and Net Balance view modes, plus a daily detail panel.
- **Reports**: Simple month-by-month view — income, expenses, and savings tiles with a single animated "Where did the money go?" donut chart.
- **Monthly Budget**: Per-month or default monthly spending limit, 80% warning and >100% exceeded alerts, animated progress bar, remaining daily spending allowance, and optional local budget warning notifications.
- **Personalization**: User-selectable accent color palettes (Green, Indigo, Violet, Teal, Orange, Rose) applied app-wide via CSS variables, Light/Dark/System themes, and smooth entrance animations throughout.
- **Settings, Security & Backup**: Daily local reminder notifications, optional biometric app lock with configurable background timeout, CSV transaction export, and full JSON backup/restore with schema validation and atomic transactions.

---

## Installation

```bash
npm install
```

> **Note**: When adding or updating Expo modules, always use `npx expo install <package>` so Expo resolves SDK 58–compatible versions.

---

## Development Instructions

Start the Metro bundler:

```bash
npx expo start
```

- Press **`a`** to launch on an Android emulator or connected USB device (with a development build).
- Run typechecking, linting, and unit tests:

```bash
npx tsc --noEmit
npx expo lint
npm test
```

---

## Database Architecture

Spendly uses **`expo-sqlite`** with **Drizzle ORM** (`src/database/`) and enforces `PRAGMA foreign_keys = ON;` and `PRAGMA journal_mode = WAL;`.

### Monetary Precision
All monetary values (`transactions.amount`, `budgets.amount`, threshold settings) are stored as **integer paise** (e.g., `₹250.50` is stored as `25050`). No floating-point columns are used for money.

### Date Representation
Transaction dates (`transactions.transaction_date`) are stored as local calendar strings (`YYYY-MM-DD`) so timezone or UTC offsets never shift a transaction onto an adjacent day.

### Tables
1. **`categories`**: `id`, `name`, `type` (`income` | `expense`), `icon`, `color`, `is_default`, `is_archived`, `created_at`, `updated_at` (indexed on `type`).
2. **`payment_methods`**: `id`, `name`, `icon`, `is_archived`, `created_at`.
3. **`transactions`**: `id`, `type`, `amount`, `title`, `category_id` (FK -> `categories.id`), `payment_method_id` (FK -> `payment_methods.id`), `note`, `transaction_date`, `created_at`, `updated_at`.
   - Indexed on `transaction_date`, `type`, `category_id`, `payment_method_id`, and `(transaction_date, type)`.
4. **`budgets`**: `id`, `month`, `year`, `amount`, `created_at`, `updated_at` with unique index on `(month, year)`.
5. **`settings`**: `key`, `value`, `updated_at`.

### Regenerating Migrations

After modifying files in `src/database/schema/`, run:

```bash
npm run db:generate
```

---

## Project Structure

```text
spendly/
├── app/
│   ├── _layout.tsx                 # Root Stack navigator & AppProvider
│   ├── (tabs)/
│   │   ├── _layout.tsx             # 4-tab bottom navigation + FAB
│   │   ├── index.tsx               # Home Dashboard
│   │   ├── transactions.tsx        # Transaction History
│   │   ├── calendar.tsx            # Interactive Spending Calendar
│   │   └── reports.tsx             # Reports & Analytics
│   ├── transaction/
│   │   ├── add.tsx                 # Add Transaction screen
│   │   └── [id].tsx                # Transaction Details & Edit screen
│   └── settings/
│       ├── index.tsx               # Main Settings
│       ├── categories.tsx          # Manage Categories
│       ├── payment-methods.tsx     # Manage Payment Methods
│       ├── budget.tsx              # Monthly Budget Configuration
│       └── backup.tsx              # CSV Export & JSON Backup/Restore
├── src/
│   ├── components/
│   │   ├── ui/                     # Reusable UI (DynamicIcon, ConfirmDialog, etc.)
│   │   ├── dashboard/              # BalanceCard, MonthlyBudgetCard
│   │   ├── calendar/               # SpendingCalendarGrid
│   │   ├── transactions/           # TransactionForm, TransactionItem
│   │   └── charts/                 # 5 local SVG report charts
│   ├── database/
│   │   ├── index.ts                # SQLite + Drizzle initialization
│   │   ├── schema/                 # Drizzle table definitions
│   │   ├── migrations/             # Generated SQL migrations
│   │   ├── repositories/           # Parameterized query repositories
│   │   └── seed.ts                 # Idempotent default data seeding
│   ├── hooks/                      # TanStack Query hooks & theme hook
│   ├── providers/                  # Migrations, seeding, theme, app lock provider
│   ├── services/                   # Backup/CSV, notifications, biometrics
│   ├── stores/                     # Zustand UI state store
│   ├── validations/                # Zod schemas for forms & backup files
│   ├── utils/                      # Currency, date, calendar, calculation helpers
│   ├── constants/                  # Palette, defaults, icons
│   └── types/                      # Shared TypeScript interfaces
├── tests/                          # Vitest unit & validation test suites
├── assets/images/                  # App icon, adaptive icons, splash screen
├── app.json
├── eas.json
├── drizzle.config.ts
└── package.json
```

---

## Testing Instructions

Run the automated test suite (`vitest`):

```bash
npm test
```

Test coverage includes:
- `tests/currency.test.ts`: Integer paise parsing, invalid/negative/3-decimal rejection, Indian currency formatting, and privacy masking.
- `tests/date.test.ts`: Leap-year checks, Monday-first calendar grid generation, month/year transitions, week bounds, and elapsed/remaining month days.
- `tests/calculations.test.ts`: All-time balance, monthly totals, division-by-zero savings rate handling, 80%/100% budget alerts, daily spending limits, spending threshold tiers, and zero-expense streaks excluding future dates.
- `tests/validation-backup.test.ts`: Zod transaction validation, threshold ordering validation, backup JSON integrity checks, and CSV escaping.

---

## Expo Development Build Instructions

Because Spendly uses native modules (`expo-sqlite`, `expo-notifications`, `expo-local-authentication`, `@react-native-community/datetimepicker`, `expo-file-system`), build a development client rather than relying solely on Expo Go:

```bash
# Local Android development build (requires Android SDK / emulator or USB device)
npx expo run:android

# Or cloud development APK via EAS
npx eas-cli@latest build --profile development --platform android
```

---

## Android APK Build Instructions

The repository includes `eas.json` with a `preview` profile configured to output a standalone installable `.apk` (`"buildType": "apk"`):

1. Log in to your Expo account:
   ```bash
   npx eas-cli@latest login
   ```
2. Build the installable Android APK:
   ```bash
   npx eas-cli@latest build --profile preview --platform android
   ```
3. Download the generated `.apk` from the EAS build link and install it on your Android device.

---

## Backup & Restore Instructions

1. Open **Home → Settings (gear icon) → Backup, Export & Reset**.
2. **Export CSV**: Generates `spendly-transactions-YYYY-MM-DD.csv` and opens the native share sheet.
3. **Export Full Backup (JSON)**: Generates `spendly-backup-YYYY-MM-DD.json` containing all categories, payment methods, transactions, budgets, and settings.
4. **Restore from JSON Backup**: Pick a `.json` backup file. Spendly validates the file structure and foreign-key integrity before offering to export your current data and atomically replacing the local database.

---

## Known Limitations

- **Biometric App Lock vs. Database Encryption**: Biometric lock restricts access to the Spendly UI on launch and resume; it does not encrypt the underlying SQLite `.db` file on disk.
- **No Cloud Sync**: Uninstalling Spendly deletes locally stored SQLite data unless you export a JSON backup beforehand.
- **Local Verification Environment**: In this development environment, TypeScript (`tsc --noEmit`), ESLint (`expo lint`), Drizzle migration generation, and Vitest unit tests were run locally; physical Android APK compilation via EAS Build or Android Studio requires an Expo account / local Android SDK toolchain.
