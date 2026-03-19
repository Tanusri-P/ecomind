# 🌱 EcoMind — AI-Powered Environmental Sustainability & Smart Waste Management Platform

> A full-stack, production-grade platform combining AI + Environment + Real-time + Gamification

---

## 🧩 Tech Stack

| Layer        | Technology                              |
|-------------|------------------------------------------|
| Frontend     | React 18, React Router, Chart.js, Leaflet |
| Backend      | Node.js, Express 4                       |
| Database     | MongoDB (Mongoose ODM)                   |
| Real-time    | Socket.io                                |
| Auth         | JWT (role-based: user/collector/admin)   |
| AI Chat      | OpenAI GPT-3.5-turbo (with fallback)     |
| AQI          | WAQI API (with demo fallback)            |
| Maps         | Leaflet + OpenStreetMap (free, no key)   |
| PDF Reports  | PDFKit                                   |

---

## 📁 Folder Structure

```
ecomind/
├── backend/
│   ├── config/          # DB connection
│   ├── controllers/     # Business logic
│   ├── middleware/       # Auth middleware
│   ├── models/          # Mongoose schemas
│   ├── routes/          # Express routes
│   ├── socket/          # Socket.io logic
│   ├── utils/           # Gamification, notifications
│   ├── server.js
│   └── .env.example
└── frontend/
    ├── public/
    └── src/
        ├── components/common/   # Layout, Sidebar
        ├── context/             # Auth, Socket context
        ├── pages/               # All page components
        ├── styles/              # Global CSS
        ├── utils/               # API service
        └── App.js
```

---

## ⚡ Quick Setup

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas)
- npm or yarn

---

### 1. Clone / Extract the project

```bash
cd ecomind
```

### 2. Backend Setup

```bash
cd backend
npm install

# Copy environment file
cp .env.example .env
# Edit .env with your values (see below)

npm run dev   # starts on port 5000
```

### 3. Frontend Setup

```bash
cd frontend
npm install

cp .env.example .env
# Edit .env if needed

npm start     # starts on port 3000
```

---

## 🔐 Environment Variables

### backend/.env

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/ecomind
JWT_SECRET=your_super_secret_key_here
JWT_EXPIRE=7d

# OpenAI — for real AI responses (optional, has fallback)
OPENAI_API_KEY=sk-...

# WAQI AQI API — https://aqicn.org/api/ (free tier available)
AQI_API_KEY=your_waqi_token
AQI_API_URL=https://api.waqi.info/feed

CLIENT_URL=http://localhost:3000
NODE_ENV=development
```

### frontend/.env

```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000
```

---

## 🧑‍💻 Creating Demo Accounts

After starting the backend, manually register or use the seed script:

```bash
# In a new terminal, with backend running:
cd backend
node -e "
const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./models/User');
const GameState = require('./models/GameState');

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  // Admin
  const admin = await User.create({ name: 'Admin', email: 'admin@demo.com', password: 'demo1234', role: 'admin' });
  
  // User
  const user = await User.create({ name: 'Eco User', email: 'user@demo.com', password: 'demo1234', role: 'user' });
  await GameState.create({ user: user._id });
  
  // Collector (pre-approved)
  await User.create({ name: 'Raj Collector', email: 'collector@demo.com', password: 'demo1234', role: 'collector', isApproved: true, 'collectorInfo.vehicleType': 'Van', 'collectorInfo.isAvailable': true });
  
  console.log('Demo accounts created!');
  process.exit(0);
}).catch(e => { console.error(e); process.exit(1); });
"
```

---

## 👥 User Roles

| Role       | Access                                                               |
|-----------|----------------------------------------------------------------------|
| `user`    | Dashboard, Carbon Tracker, AQI, Waste Request, EcoLife Game, Chat, Reports |
| `collector` | Dashboard, Pickup Management, Map View, Availability Toggle         |
| `admin`   | Analytics, User Management, Collector Approval, Announcements        |

---

## 🌐 API Endpoints

### Auth
| Method | Endpoint             | Description         |
|--------|----------------------|---------------------|
| POST   | /api/auth/register   | Register user       |
| POST   | /api/auth/login      | Login               |
| GET    | /api/auth/me         | Get current user    |
| PUT    | /api/auth/profile    | Update profile      |
| PUT    | /api/auth/password   | Change password     |

### Waste
| Method | Endpoint                       | Role      |
|--------|--------------------------------|-----------|
| POST   | /api/waste/request             | user      |
| GET    | /api/waste/my-requests         | user      |
| GET    | /api/waste/available           | collector |
| PUT    | /api/waste/:id/accept          | collector |
| PUT    | /api/waste/:id/status          | collector |
| PUT    | /api/waste/:id/rate            | user      |

### Carbon
| Method | Endpoint               | Description          |
|--------|------------------------|----------------------|
| POST   | /api/carbon/log        | Log carbon entry     |
| GET    | /api/carbon/history    | Get history          |
| GET    | /api/carbon/stats      | Get statistics       |

### AQI
| Method | Endpoint              | Description          |
|--------|-----------------------|----------------------|
| GET    | /api/aqi/city/:city   | AQI by city          |
| GET    | /api/aqi/geo          | AQI by coordinates   |

### Other
- `POST /api/chat/message` — AI chat message  
- `GET /api/game/state` — EcoLife game state  
- `GET /api/reports/monthly` — PDF report download  
- `GET /api/notifications` — User notifications  
- `GET /api/admin/analytics` — Admin dashboard  

---

## 🔌 Real-time Socket Events

| Event                    | Direction       | Description                    |
|--------------------------|-----------------|--------------------------------|
| `request_status_update`  | Server → User   | Pickup status changed          |
| `new_pickup_request`     | Server → Collector | New nearby request          |
| `points_update`          | Server → User   | Eco points awarded             |
| `level_up`               | Server → User   | Level up notification          |
| `collector_location_update` | Server → User | Real-time collector location  |
| `new_announcement`       | Server → All    | Admin announcement             |
| `update_location`        | Collector → Server | Collector GPS update        |

---

## 🎮 Gamification System

| Action               | Points Earned |
|----------------------|---------------|
| Log carbon entry     | 5–50 pts      |
| Complete waste pickup| 100 pts       |
| Use AI chat          | 5 pts         |
| Complete challenge   | 20–100 pts    |

| Level         | Points Required |
|--------------|----------------|
| Beginner      | 0              |
| Eco Warrior   | 500            |
| Eco Hero      | 2,000          |
| Earth Guardian| 5,000          |

---

## 🚀 Production Deployment

### Backend (e.g. Railway/Render)
```bash
# Set environment variables in dashboard
# Start command: node server.js
```

### Frontend (e.g. Vercel/Netlify)
```bash
npm run build
# Deploy the build/ folder
# Set REACT_APP_API_URL to your backend URL
```

### MongoDB Atlas
Replace `MONGODB_URI` with your Atlas connection string.

---

## 💡 Feature Notes

- **AI Chat**: Works out of the box with smart fallback responses. Add `OPENAI_API_KEY` for full GPT responses.
- **AQI**: Add `AQI_API_KEY` from [waqi.info](https://aqicn.org/api/) for real data. Demo mode returns realistic random values.
- **Maps**: Leaflet + OpenStreetMap — fully free, no API key required.
- **PDF Reports**: Fully functional, no external service needed (uses PDFKit).
- **Socket.io**: Connects automatically on login. Real-time tracking works across tabs.

---

## 🌿 Built with care for the planet
