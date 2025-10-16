# Here are your Instructions
---

## 🧩 1. Folder Structure 

Your final project folder should look like this:

```
mern-agent-distributor/
│
├── backend/          # Express.js + Node.js code
│   ├── server.js
│   ├── package.json
│   ├── routes/
│   ├── models/
│   ├── controllers/
│   ├── middleware/
│   └── .env
│
├── frontend/         # React.js (or Next.js) code
│   ├── src/
│   ├── package.json
│   ├── public/
│   └── .env
│
├── .gitignore
└── README.md
```

---

## ⚙️ 2. `.env` File (for backend)

Create this inside your **backend** folder:

**`backend/.env`**

```
PORT=5000
MONGO_URI=mongodb://localhost:27017/mern_agent_db
JWT_SECRET=supersecretjwtkey
NODE_ENV=development
```

> 🧠 Use your real MongoDB Atlas connection string if hosting online.

---

## 🧰 3. How to Run the Application

### 🖥️ Backend Setup (Node + Express)

```bash
# go to backend folder
cd backend

# install dependencies
npm install

# run server
npm run dev
```

> The server should start on:
> 👉 `http://localhost:5000`

(Default if using nodemon or script `"dev": "nodemon server.js"`)

---

### 💻 Frontend Setup (React / Next.js)

```bash
# open new terminal
cd frontend

# install dependencies
npm install

# start frontend
npm start
```

> The frontend runs on 👉 `http://localhost:3000`
> It will automatically talk to your backend if you’ve set the API base URL.

---

### ⚙️ Frontend `.env`

Create `frontend/.env`:

```
REACT_APP_API_URL=http://localhost:5000
```

---

## 🪣 4. MongoDB Setup

You can use:

* Local MongoDB (`mongodb://localhost:27017/mern_agent_db`)
* or [MongoDB Atlas](https://www.mongodb.com/atlas/database)
  Just replace the connection string in `.env`.

---

## 🧾 5. Validation & Error Handling (summary)

Make sure your backend includes:

* **Joi / express-validator** for validation
* Proper **try/catch** blocks in controllers
* Centralized **error middleware** (e.g., `errorHandler.js`)

Example error middleware:

```js
const errorHandler = (err, req, res, next) => {
  console.error(err.stack);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Server Error',
  });
};
module.exports = errorHandler;
```

---

## 🗃️ 6. .gitignore File (for MERN)

Create `.gitignore` at project root:

```gitignore
# Node modules
node_modules/

# Logs
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Build output
build/
dist/

# Env files
.env
.env.local
.env.development
.env.production

# IDE / OS files
.vscode/
.idea/
.DS_Store
Thumbs.db
```

---
