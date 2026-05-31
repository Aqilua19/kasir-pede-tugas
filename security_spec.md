# Security Specification for Boulangerie Heritage

## Data Invariants
1. A transaction cannot be created without a valid list of items and a positive amount.
2. Product stock cannot be updated below zero (validated on client, but rules enforce positive values if possible).
3. Only authenticated users can access the system.
4. Business profile can only be modified by authorized staff (for now, any authenticated user for simplicity, but in a real app, it would be restricted).

## The Dirty Dozen Payloads
1. **Unauthenticated Read**: Attempt to read `/products` without auth.
2. **Identity Spoofing**: Attempt to create a transaction with a fake `userId`.
3. **Price Manipulation**: Attempt to update product price to `0.01` as a non-admin.
4. **Stock Exhaustion**: Attempt to set stock to a massive negative number.
5. **Junk ID**: Attempt to create a product with an ID of 1MB string.
6. **Malicious Transaction**: Transaction with `amount: -100`.
7. **No-Item Transaction**: Transaction with `cartItems: []`.
8. **Field Injection**: Update product with `isVerified: true` (shadow field).
9. **Settings Hijack**: Update business email to a malicious phishing address.
10. **Material Sabotage**: Set material quantity to `-999`.
11. **Timestamp Spoofing**: Provide a non-server timestamp for `date`.
12. **Cross-User Access**: Read another branch's transactions (if multi-tenant).

## Validation Plans
- `isValidProduct(data)`: Check required fields, types, and string sizes.
- `isValidTransaction(data)`: Check amount > 0, items length > 0.
- `isValidMaterial(data)`: Check quantity >= 0.
- `isValidProfile(data)`: Check email format and phone.
