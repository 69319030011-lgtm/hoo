/**
 * Security Rules Verification Suite for SmartStock
 * Documents the Dirty Dozen adversarial test cases against firestore.rules.
 */

export const DIRTY_DOZEN_TESTS = [
  {
    name: '1. Unauthenticated access denied',
    auth: null,
    operation: 'get',
    path: '/users/u1/products/p1',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Unverified email access denied',
    auth: { uid: 'u1', token: { email_verified: false } },
    operation: 'create',
    path: '/users/u1/products/p1',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Cross-tenant read denied',
    auth: { uid: 'u2', token: { email_verified: true } },
    operation: 'list',
    path: '/users/u1/products',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Identity spoofing on create denied',
    auth: { uid: 'u1', token: { email_verified: true } },
    operation: 'create',
    path: '/users/u1/products/p1',
    payload: { ownerId: 'u2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Shadow field injection denied',
    auth: { uid: 'u1', token: { email_verified: true } },
    operation: 'create',
    path: '/users/u1/products/p1',
    payload: { isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Negative stock creation denied',
    auth: { uid: 'u1', token: { email_verified: true } },
    operation: 'create',
    path: '/users/u1/products/p1',
    payload: { stock: -5 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Invalid category enum denied',
    auth: { uid: 'u1', token: { email_verified: true } },
    operation: 'create',
    path: '/users/u1/products/p1',
    payload: { category: 'UnknownCategory' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Oversized string/ID resource poisoning denied',
    auth: { uid: 'u1', token: { email_verified: true } },
    operation: 'create',
    path: '/users/u1/products/' + 'a'.repeat(200),
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Client-forged createdAt timestamp denied',
    auth: { uid: 'u1', token: { email_verified: true } },
    operation: 'create',
    path: '/users/u1/products/p1',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Immutable ownerId/createdAt update denied',
    auth: { uid: 'u1', token: { email_verified: true } },
    operation: 'update',
    path: '/users/u1/products/p1',
    payload: { ownerId: 'u2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Orphaned stock movement referencing missing product denied',
    auth: { uid: 'u1', token: { email_verified: true } },
    operation: 'create',
    path: '/users/u1/movements/m1',
    payload: { productId: 'non_existent_product' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Stock movement update or delete denied',
    auth: { uid: 'u1', token: { email_verified: true } },
    operation: 'delete',
    path: '/users/u1/movements/m1',
    expected: 'PERMISSION_DENIED',
  },
];
