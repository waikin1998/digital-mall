# Digital Mall

Chinese storefront published from main with GitHub Pages. Category names and layouts are preserved. All inventory and business counts start at zero. Product, merchant, and sponsorship lists are empty; checkout and payment gateways are not connected.

Google sign-in and email/password registration use Firebase Authentication. Email accounts must verify their email before using wallets. Each verified user can initialize and read their own zero wallet; all balance mutations and ledger writes are denied to web clients. The deployed access policy is recorded in `backend/firestore.rules`.

Owner-only bookkeeping and daily Sheet backup live in a private bound Apps Script project. This public repository contains no administrative credentials, customer exports, or account passwords. The owner-authorized daily trigger runs the private backup. Check the last successful batch in the private spreadsheet before operational use.

Sponsorship presentation is retained in `sponsorCard` / `sponsorRail`. `data.js` starts with empty `merchants`, `products`, and `sponsorPlacements.left/right` collections. A future merchant admin can supply placements `{merchantId, productId}`; only products belonging to an active selected merchant render. Merchant cards, price badges, stock badges, and desktop/mobile rails remain available. This is the presentation/data contract, not a completed merchant-management backend.

Tools: TOTP generation, Hide Text encoding/extraction, and Cookie conversion run locally in the browser. Facebook, Twitter/X, TikTok, Threads, Instagram, Gmail checks, Telegram code retrieval, and Hotmail access are not connected to external providers; these pages only organize input and explicitly report that no check/code retrieval occurred. Menu availability labels reflect this. TOTP was checked against all 18 RFC 6238 SHA-1/SHA-256/SHA-512 vectors in both 6- and 8-digit forms; Cookie checks cover JSON/string roundtrip, Base64, replacement, Netscape HttpOnly/session preservation and invalid inputs.


Account UI: successful authentication closes the login dialog. The logged-in avatar opens a grouped menu, and wallet/profile/security pages use the authenticated identity and private wallet stream. Orders, tickets, referrals, and external account-check APIs remain explicitly unavailable until their backend services exist.

Merchant application UI includes a blank product template, local image selection, a same-layout preview, and JSON draft download. It does not submit applications or publish merchandise. Product detail presentation has exactly three tabs: description, purchasing notes, and after-sales. The platform defines uniform terms; merchant input is limited to no after-sales or a whole-number duration from 1 through 24 hours. First-purchase guidance is 1–4 items and at most USD 30. Product related cards select other published products in the same category from active merchants, preferring the same subcategory. All live product/merchant collections remain empty.

Public purchase history is an isolated read adapter, not fabricated reviews. It expects a trusted backend to publish masked buyer alias, paid purchase time, variant and positive integer quantity, without customer email or account credentials. No order endpoint is deployed yet, so no real checkout, purchase history, refund-to-wallet execution, merchant approval or sponsorship administration is claimed by this UI change. The current admin bookkeeping and daily private backup are independent and unchanged.
