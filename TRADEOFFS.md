# Trade-Offs and Design Reasoning

## Storage and Performance Impact

**1. How does table size change over time with soft deletes accumulating?**
In a hard-delete scenario, database size remains proportional to active records. With soft deletes, every removed record is retained forever. If LedgerApp processes 10,000 transactions per month, and users delete an average of 5% of their transaction history (500 records), we are storing 500 "dead" records every month. Over 5 years, this accumulates to 30,000 soft-deleted rows just for transactions. This causes index fragmentation and bloat, directly increasing storage costs and sequential scan times across the entire table.

**2. What query performance problem does the partial index solve?**
The partial index (`CREATE INDEX idx_tablename_active ON tablename(id) WHERE deleted_at IS NULL;`) optimizes all of our active queries. Without it, a query like `SELECT * FROM transactions WHERE account_id = $1 AND deleted_at IS NULL` might require the database engine to scan and filter through thousands of soft-deleted rows to find the active ones. The partial index maintains a much smaller, highly efficient B-Tree of only active records, drastically speeding up lookups and avoiding full table scans over "dead" data.

**3. At what data volume does soft delete performance become a concern without this index?**
Without a partial index, soft delete performance becomes a concern when the ratio of deleted records to active records becomes significant, typically crossing the 20-30% threshold. For example, if a table has 1,000,000 records but 400,000 of them are soft-deleted, every active query is unnecessarily scanning and discarding 400,000 rows. In PostgreSQL, without the partial index, these queries could start seeing degraded performance (moving from sub-millisecond to multi-millisecond or worse, depending on memory and disk IO) past the 500,000 row mark if the deleted proportion is high.

## Design Reasoning

### When Soft Delete is the Right Call
In LedgerApp, retaining deleted records is critical for:
1. **Financial Auditing**: When an account is closed or a transaction is "deleted" by the user, we cannot actually lose the record of money movement. Financial auditors need to trace every credit and debit to prevent fraud. Soft deleting ensures the user no longer sees the record, but the system retains the historical ledger.
2. **Accidental Deletion Recovery**: If a customer accidentally deletes their account, customer support can easily restore the data by simply updating `deleted_at` to `NULL`. With hard deletes, restoring this would require pulling backups which is time-consuming and risks data loss of concurrent transactions.

### When Hard Delete is Still Appropriate
Hard deletion is still appropriate for transient security data, such as Session Tokens or One-Time Password (OTP) codes (if added to LedgerApp in the future). Under privacy regulations like GDPR, if a user requests a full "Right to be Forgotten", and there is no superseding financial regulation requiring the retention of their data, a hard delete of their PII (Personally Identifiable Information) in the `users` table might be technically and legally necessary.

### Compliance Scenarios
**Scenario:** An anti-money laundering (AML) investigation requires reviewing the full transaction history of a specific user (`user_id = 42`) who recently deleted their account and all associated data.
**Solution:** Because LedgerApp uses soft deletes, the investigator can run a query against the admin audit route or directly query the database: 
`SELECT * FROM transactions WHERE account_id IN (SELECT id FROM accounts WHERE user_id = 42) AND deleted_at IS NOT NULL;`
This satisfies the regulatory requirement because the soft-deleted records provide cryptographic or historical evidence of the exact amounts, types, and descriptions of the deleted transactions that would have otherwise been permanently lost.
