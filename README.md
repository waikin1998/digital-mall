# Digital Mall

Chinese storefront published from main with GitHub Pages. Catalog values remain a reference snapshot; checkout and payment gateways are not connected.

Google sign-in and email/password registration use Firebase Authentication. Email accounts must verify their email before using wallets. Each verified user can initialize and read their own zero wallet; all balance mutations and ledger writes are denied to web clients. The deployed access policy is recorded in `backend/firestore.rules`.

Owner-only bookkeeping and daily Sheet backup live in a private bound Apps Script project. This public repository contains no administrative credentials, customer exports, or account passwords. The owner-authorized daily trigger runs the private backup. Check the last successful batch in the private spreadsheet before operational use.
