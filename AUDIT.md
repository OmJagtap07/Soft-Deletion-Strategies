# Pre-Refactor Audit

This document lists every hard `DELETE` statement in the LedgerApp codebase and explains what data is permanently lost.

## 1. Users Deletion
- **File**: `routes/users.js`
- **Line Number**: 44
- **Table Affected**: `users`
- **What is lost**: Primary account holder information, including their name and email, is permanently erased from the system. Due to `ON DELETE CASCADE` in the schema, all associated accounts and transactions are also wiped out.

## 2. Accounts Deletion
- **File**: `routes/accounts.js`
- **Line Number**: 43
- **Table Affected**: `accounts`
- **What is lost**: A user's bank account details (checking or savings) and the balance are permanently removed. Due to `ON DELETE CASCADE` in the schema, all transactions linked to this account are also erased.

## 3. Transactions Deletion
- **File**: `routes/transactions.js`
- **Line Number**: 43
- **Table Affected**: `transactions`
- **What is lost**: Individual financial movement history (credit or debit) and the corresponding amount are permanently lost, leaving no trace of the activity.

## Note on Exclusions
- Session tokens, one-time codes, or temporary cache records are not present in the current schema. All existing tables (`users`, `accounts`, `transactions`) require soft deletion as they hold core financial and identifying data essential for compliance and auditing.
