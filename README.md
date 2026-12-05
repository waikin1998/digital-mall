# Digital Mall

Chinese storefront published from main with GitHub Pages. Catalog values remain a reference snapshot; checkout and payment gateways are not connected.

Google sign-in uses Firebase Authentication. Each verified user can initialize and read their own zero wallet; all balance mutations and ledger writes are denied to web clients. Deploy `backend/firestore.rules` before enabling customer wallet use.

Owner-only bookkeeping and daily Sheet backup live in a private bound Apps Script project. This public repository contains no administrative credentials, customer exports, or account passwords. The backup must be owner-authorized and its last successful batch checked in the private spreadsheet before operational use.
