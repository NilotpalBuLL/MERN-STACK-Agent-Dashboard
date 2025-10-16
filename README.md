````markdown
# MERN Agent Distribution App

A full-stack MERN application that allows an **Admin** to log in, **create agents**, and **upload CSV files** to distribute lists equally among agents.

---

## 🚀 Features
- Admin Login (JWT Authentication)
- Agent Creation and Management
- CSV Upload (FirstName, Phone, Notes)
- CSV Validation (only `.csv`, `.xlsx`, `.xls`)
- Automatic Task Distribution Among 5 Agents
- Data stored in MongoDB
- Frontend Dashboard to view distributed lists

---

## 🛠️ Tech Stack
**Frontend:** React.js  
**Backend:** Node.js + Express.js  
**Database:** MongoDB  
**Authentication:** JWT  

---

## ⚙️ Setup Instructions

### Clone the repository
```bash
git clone https://github.com/your-username/mern-agent-distributor.git
cd mern-agent-distributor
````

## 🧩 Folder Structure

```
Agent-App/
│
├── backend/
│   ├── models/
│   ├── routes/
│   ├── controllers/
│   ├── middleware/
│   └── server.js
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
│
└── README.md
```

---

## ✅ Validation Rules

* Only `.csv`, `.xlsx`, `.xls` accepted for upload
* CSV must include: `FirstName`, `Phone`, `Notes`
* Items distributed equally among 5 agents (remainder distributed sequentially)

---

## 🔒 Default Admin

You can create an admin manually in MongoDB or via a signup endpoint:

```
Email: admin@example.com
Password: admin123
```

---

