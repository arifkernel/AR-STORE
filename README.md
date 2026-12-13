
<div align="center">

# ⚡ AR STORE

### Discover. Shop. Elevate.

A Next-Generation Full-Stack E-Commerce Platform

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Cloudinary](https://img.shields.io/badge/Cloudinary-3448C5?style=for-the-badge&logo=cloudinary&logoColor=white)

![CodSoft](https://img.shields.io/badge/CodSoft-Level%203%20Task%201-8B5CF6?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-In%20Development-F59E0B?style=for-the-badge)

</div>

---

## 📖 About the Project

AR STORE is a modern full-stack e-commerce
platform built using the MERN stack.

It provides a premium shopping experience
with a futuristic dark interface, smooth
animations, product discovery, customer
accounts, shopping cart management,
checkout and an administrative dashboard.

This project is being developed for the
CodSoft Web Development Internship.

- **Level:** 3
- **Task:** 1
- **Project:** E-Commerce Website

---

## ✨ Features

### 🛍️ Shopping Experience

- Modern animated homepage
- Product browsing and search
- Category and brand filtering
- Price filtering and sorting
- Product details and image gallery
- New arrivals
- Wishlist management
- Shopping cart management
- Responsive user interface
- Dark futuristic theme

### 👤 Customer Account

- User registration and authentication
- JWT-based authentication
- Customer profile management
- Profile picture upload
- Saved delivery addresses
- Password management
- Order history
- Order tracking
- Order cancellation
- Downloadable PNG order receipts

### 💳 Checkout

- Secure checkout workflow
- Cash on Delivery
- Shipping cost calculation
- Free shipping on eligible orders
- Stock availability validation
- Order receipt generation
- Online payment integration planned

### ⭐ Ratings and Reviews

- Verified purchase eligibility
- Product star ratings
- Customer comments
- Review editing and deletion
- Automatic average rating calculation
- Admin review moderation

Review submission is currently undergoing
debugging and integration testing.

### 🛡️ Admin Dashboard

- Dashboard overview
- Product creation and editing
- Product image management
- Inventory management
- Stock monitoring
- Customer management
- Order management
- Delivery status updates
- Review moderation
- Sales analytics
- Revenue tracking
- CSV report export

---

## 🛠️ Technology Stack

| Technology | Purpose |
|------------|---------|
| React | Frontend |
| Vite | Frontend build tool |
| JavaScript | Programming language |
| CSS | Styling and responsive design |
| Framer Motion | Animations |
| Zustand | State management |
| React Router | Client-side routing |
| Axios | API communication |
| Recharts | Dashboard analytics |
| Lucide React | Icons |
| Node.js | Backend runtime |
| Express.js | REST API framework |
| MongoDB | Database |
| Mongoose | Database modeling |
| JWT | Authentication |
| bcryptjs | Password hashing |
| Cloudinary | Image storage |
| Multer | File uploads |
| Sharp | Image processing |

---

## 📂 Project Structure

```text
AR-Store/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── store/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
│
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB Atlas account
- Cloudinary account
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/arifkernel/CODSOFT_TASK1.git
cd CODSOFT_TASK1
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example`
as a reference.

```env
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Start the backend server:

```bash
npx nodemon server.js
```

Backend URL:

```text
http://localhost:5000
```

### 3. Frontend Setup

Open a separate terminal.

```bash
cd frontend
npm install
```

Create a `.env` file:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

### 4. Admin Account Setup

From the backend directory, run:

```bash
node scripts/createAdmin.js
```

Follow the terminal instructions to
create an administrator account.

Admin dashboard:

```text
http://localhost:5173/admin
```

---

## 🔐 Security Features

- JWT authentication
- Password hashing
- Role-based access control
- Protected customer routes
- Protected admin routes
- Input validation
- API rate limiting
- CORS configuration
- Environment variable protection
- File upload validation
- Server-side stock validation

Final security and integration testing
are currently pending.

---

## 🎨 Design Philosophy

AR STORE combines a futuristic visual
identity with a modern shopping experience.

| Design Element | Color |
|----------------|-------|
| Primary Background | `#08090F` |
| Surface | `#141420` |
| Primary Purple | `#8B5CF6` |
| Accent Pink | `#D946EF` |
| Primary Text | `#F8FAFC` |

The interface features glass-inspired
components, gradient accents, responsive
layouts and smooth animations.

---

## 🌐 Deployment

| Service | Platform | Status |
|---------|----------|--------|
| Frontend | Vercel | Planned |
| Backend | Render | Planned |
| Database | MongoDB Atlas | Configured |
| Image Storage | Cloudinary | Configured |

Live website link will be added
after deployment.

---

## 📌 Development Roadmap

- [x] Backend architecture
- [x] Database integration
- [x] User authentication
- [x] Product management
- [x] Shopping cart
- [x] Wishlist
- [x] Checkout
- [x] Cash on Delivery
- [x] Customer account
- [x] Order management
- [x] Admin dashboard
- [x] Sales analytics
- [x] GitHub repository
- [ ] Review functionality debugging
- [ ] Online payment integration
- [ ] Final application testing
- [ ] Production deployment

---

## 👨‍💻 Developer

<div align="center">

### Arif Rahaman

Full-Stack Developer | Computer Science Student

[![GitHub](https://img.shields.io/badge/GitHub-arifkernel-181717?style=for-the-badge&logo=github)](https://github.com/arifkernel)

[![Portfolio](https://img.shields.io/badge/Portfolio-Visit%20Website-8B5CF6?style=for-the-badge&logo=googlechrome&logoColor=white)](https://thearifrahaman.dpdns.org/)

[![Instagram](https://img.shields.io/badge/Instagram-Connect-E4405F?style=for-the-badge&logo=instagram&logoColor=white)](https://www.instagram.com/arif___rahaman/)

</div>

---

## 🎓 Internship

**Organization:** CodSoft

**Domain:** Web Development

**Level:** 3

**Task:** 1 — E-Commerce Website

---

<div align="center">

### ⭐ If you like this project, consider giving it a star!

**Designed & Developed by Arif Rahaman**

⚡ AR STORE — Discover. Shop. Elevate.

</div>
