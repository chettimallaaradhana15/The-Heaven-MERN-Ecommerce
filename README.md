# The Heaven — MERN E-commerce

A reconstructed portfolio implementation of an e-commerce application using MongoDB, Express, React, and Node.js.

## Features
- Product catalogue backed by MongoDB.
- User registration and login with bcrypt password hashing and JWT sessions.
- Role-aware API middleware for admin-only product creation/deletion.
- React shopping cart with quantity tracking.
- Stripe Checkout session endpoint (requires your own Stripe test key).
- Optional Cloudinary credentials are reserved in the environment template for a future image-upload feature.

## Requirements
- Node.js 18+
- MongoDB local instance or MongoDB Atlas database
- Stripe test account/key for payment checkout

## Run the backend
```bash
cd server
npm install
cp .env.example .env
# Edit .env and set MONGODB_URI and a long random JWT_SECRET.
npm run dev
```

## Run the frontend (new terminal)
```bash
cd client
npm install
npm run dev
```
Open the Vite URL shown in the terminal (normally http://localhost:5173).

## Create an admin user
For safety, registration creates normal user accounts only. To test admin-only product routes, promote a user manually in MongoDB:
```javascript
db.users.updateOne({ email: "your-email@example.com" }, { $set: { role: "admin" } })
```
Then log in again to receive a token with the admin role. Use an API client to POST `/api/products` with the token.

## Important notes
- Never commit `.env`, API keys, or database credentials.
- Stripe checkout is disabled until `STRIPE_SECRET_KEY` is configured.
- Cloudinary upload is not implemented in this starter; product image URLs can be stored in MongoDB.
- This is a recreated learning/portfolio version, not the exact original project source. Review and test the code before describing it in an interview.
