# Sasto Jutta full-stack store

A full-stack ecommerce starter built from your original Sasto Jutta website. It uses Node.js, Express, MongoDB/Mongoose, Google Identity Services, JWT in an HTTP-only cookie, and Multer image uploads.

## Features

- Google sign-in; customer accounts are created on first sign-in.
- Admin access controlled by the `ADMIN_EMAILS` allow-list in `.env`.
- Admin dashboard at `/admin.html` to upload, list and delete second-hand shoes.
- Product search, category filters and sorting use MongoDB data.
- Server-validated checkout and Cash on Delivery orders.
- Customer order history API and admin order status management.
- Stock is checked and decremented on order placement.

## Requirements

- Node.js 20+
- MongoDB local instance or MongoDB Atlas database
- Google OAuth web client ID

## Setup

1. Extract this ZIP and open the project folder in VS Code.
2. Open a terminal in the project folder and run:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env`.
4. Set `MONGODB_URI`, a long random `JWT_SECRET`, `GOOGLE_CLIENT_ID`, and `ADMIN_EMAILS`.
5. In Google Cloud Console, create an OAuth 2.0 Client ID of type **Web application**. Add `http://localhost:5000` to **Authorized JavaScript origins**. Copy the client ID into `.env`.
6. Start MongoDB (if using local MongoDB).
7. Start the app:

   ```bash
   npm start
   ```

8. Open `http://localhost:5000`. Sign in with Google.
9. Sign in with the email listed in `ADMIN_EMAILS`, then open `http://localhost:5000/admin.html` to upload your real inventory.

## Important configuration

- `ADMIN_EMAILS` accepts comma-separated Google email addresses. Only those accounts receive the admin role. Keep `.env` private.
- Uploaded product photos are stored in `uploads/`. For production hosting, use persistent storage or replace local uploads with Cloudinary/S3.
- The app currently supports **Cash on Delivery**. It does not claim to collect online payments. Khalti/eSewa require merchant credentials and their server-side payment verification callbacks before going live.
- Set `CLIENT_URL` to your deployed website origin. Use HTTPS in production.
- Do not deploy with the example JWT secret or development settings.
- This is a starter implementation. Before public launch, add rate limiting, stronger request validation, email/SMS notifications, backups, image moderation, CSRF protection appropriate to your deployment, and a proper customer order-history UI.
- The product upload endpoint accepts JPG, PNG and WEBP up to 5 MB.

## Main API routes

| Method | Route | Access | Purpose |
|---|---|---|---|
| GET | `/api/products` | Public | List/search/filter products |
| POST | `/api/auth/google` | Public | Verify Google credential and sign in |
| GET | `/api/auth/me` | Signed in | Current account |
| POST | `/api/auth/logout` | Public | Clear session cookie |
| POST | `/api/products` | Admin | Upload a product with `multipart/form-data` |
| PUT | `/api/products/:id` | Admin | Update product |
| DELETE | `/api/products/:id` | Admin | Delete product |
| POST | `/api/orders` | Signed in | Place COD order |
| GET | `/api/orders/mine` | Signed in | Customer order history |
| GET | `/api/orders/admin/all` | Admin | View all orders |
| PATCH | `/api/orders/:id/status` | Admin | Update order status |

## Product upload fields

`name`, `brand`, `type`, `price`, `size`, `condition`, `description`, `stock`, and `image` (file).

For second-hand inventory, photograph the exact pair and accurately describe its condition, size and any visible wear.
