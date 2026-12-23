# PizzaHub

PizzaHub is a pizza ordering platform where customers browse and order menu items, vendors manage menus and orders, and admins manage users and menu submissions.

## Live Website

https://pizza-hub-client-inky.vercel.app

## Repositories

- **Client:** https://github.com/jobayerh99/pizza-hub-client
- **Server:** https://github.com/jobayerh99/pizza-hub-server

## Important Features

- Customer, Vendor, and Admin authentication with role-based dashboards.
- Browse, search, filter, sort, and view pizza menu items.
- Vendors can create and manage menu items and upload images.
- Admins can manage users and menu submissions.
- Customers can place orders, view order history, and cancel eligible pending orders.
- Vendors can manage incoming orders.
- Stripe Checkout for Vendor Premium upgrades.
- Responsive interface with dark/light theme.

## Technology Stack

**Client**
- Next.js
- React
- Tailwind CSS
- shadcn/ui
- Better Auth
- Sonner
- Lucide React

**Server**
- Node.js
- Express.js
- MongoDB Native Driver
- `@better-auth/mongo-adapter`
- `better-auth`
- `jose`
- `stripe`
- `multer`

**Other services:** Stripe for payments, ImgBB for image hosting, and MongoDB for database storage.

## Installation and Local Setup

### Requirements

- Node.js
- npm
- MongoDB
- Stripe and ImgBB credentials

### 1. Clone the repositories

```bash
git clone https://github.com/jobayerh99/pizza-hub-client.git
git clone https://github.com/jobayerh99/pizza-hub-server.git
```

### 2. Install dependencies

Client:

```bash
cd pizza-hub-client
npm install
```

Server (open another terminal):

```bash
cd pizza-hub-server
npm install
```

### 3. Configure environment variables

Create `.env.local` in the client folder and `.env` in the server folder. Add the required variables listed below and provide your own credentials.

**Client — `.env.local`**

```env
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=
BETTER_AUTH_JWT_ISSUER=
BETTER_AUTH_JWT_AUDIENCE=
MONGODB_URI=
MONGODB_DATABASE=
NEXT_PUBLIC_SERVER_URL=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

**Server — `.env`**

```env
NODE_ENV=
PORT=
MONGODB_URI=
MONGODB_DATABASE=
FRONTEND_URL=
CLIENT_URL=
AUTH_ISSUER=
AUTH_JWKS_URL=
AUTH_AUDIENCE=
AUTH_JWT_ALGORITHM=
AUTH_USER_COLLECTION=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
STRIPE_PRICE_ID=
IMGBB_API_KEY=
```

### 4. Run locally

Start the server using the script defined in its `package.json` (commonly `npm run dev`).

Start the client in another terminal:

```bash
cd pizza-hub-client
npm run dev
```

Open the local client URL shown in the terminal, usually `http://localhost:3000`.
