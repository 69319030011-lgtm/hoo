# SmartStock Security Specification

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every workspace metadata document, product, and stock movement lives under `/users/{userId}/...` and may only be read or written by the authenticated, email-verified user whose `request.auth.uid == userId` and `data.ownerId == userId`.
2. **No Shadow Fields**: Every document creation enforces exact key allowlists (`hasAll` + `hasOnly`), and every update enforces `affectedKeys().hasOnly(...)` combined with full `isValidProduct` / `isValidWorkspaceMeta` validation.
3. **Immutable Audit Ledger**: Stock movement records (`/users/{userId}/movements/{movementId}`) are append-only (`update` and `delete` are denied) and must reference an existing product via `existsAfter(...)`.
4. **Non-Negative Stock & Positive Movement Quantities**: `Product.stock >= 0`, `Product.minStock >= 0`, `StockMovement.qty >= 1`, `StockMovement.balanceAfter >= 0`.
5. **Server Timestamp Integrity**: `createdAt` and `updatedAt` must equal `request.time`, and `createdAt` + `ownerId` are immutable after creation.
6. **ID Poisoning & Resource Exhaustion Prevention**: All document IDs (`userId`, `metaId`, `productId`, `movementId`) must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` chars; all strings have strict `.size()` bounds.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Product Read/Write**: `auth = null` attempting `get` or `create` on `/users/u1/products/p1`.
2. **Unverified Email Access**: `auth = { uid: 'u1', token: { email_verified: false } }` attempting `create` on `/users/u1/products/p1`.
3. **Cross-Tenant Read**: `u2` attempting `get` or `list` on `/users/u1/products`.
4. **Identity Spoofing on Create**: `u1` creating `/users/u1/products/p1` with `ownerId: 'u2'`.
5. **Shadow / Ghost Field Injection**: `u1` creating `/users/u1/products/p1` with extra `isAdmin: true`.
6. **Negative Stock Creation**: `u1` creating `/users/u1/products/p1` with `stock: -5`.
7. **Invalid Category Enum**: `u1` creating `/users/u1/products/p1` with `category: 'UnknownCategory'`.
8. **1MB String Resource Exhaustion**: `u1` creating `/users/u1/products/p1` with a 2000-char `name` or 500-char `productId`.
9. **Client-Forged Timestamp**: `u1` creating `/users/u1/products/p1` with a client-supplied `Date` instead of `request.time`.
10. **Immortal Field Tampering on Update**: `u1` updating `/users/u1/products/p1` attempting to alter `ownerId` or `createdAt`.
11. **Orphaned Stock Movement**: `u1` creating `/users/u1/movements/m1` referencing a non-existent `productId: 'non_existent'`.
12. **Movement History Tampering**: `u1` attempting to `update` or `delete` `/users/u1/movements/m1`.
