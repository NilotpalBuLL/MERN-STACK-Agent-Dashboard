from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr, field_validator
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
import pandas as pd
import io

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

SECRET_KEY = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 1440  # 24 hours

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


# ==================== MODELS ====================

class UserBase(BaseModel):
    email: EmailStr
    name: str
    mobile: Optional[str] = None

class UserCreate(UserBase):
    password: str
    role: str = "agent"  # admin or agent

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(UserBase):
    model_config = ConfigDict(extra="ignore")
    id: str
    role: str
    created_at: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

class AgentCreate(BaseModel):
    name: str
    email: EmailStr
    mobile: str
    password: str
    
    @field_validator('mobile')
    def validate_mobile(cls, v):
        # Remove spaces and special characters for validation
        cleaned = ''.join(filter(str.isdigit, v.replace('+', '')))
        if len(cleaned) < 10:
            raise ValueError('Mobile number must be at least 10 digits')
        return v

class Agent(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    email: EmailStr
    mobile: str
    created_at: str

class DistributionItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    agent_id: str
    agent_name: str
    agent_email: str
    first_name: str
    phone: str
    notes: Optional[str] = None
    batch_id: str
    uploaded_at: str

class UploadResponse(BaseModel):
    message: str
    total_records: int
    agents_count: int
    distributions: dict


# ==================== UTILITY FUNCTIONS ====================

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user is None:
        raise credentials_exception
    return User(**user)

async def get_admin_user(current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user


# ==================== INITIALIZATION ====================

@app.on_event("startup")
async def startup_event():
    # Create default admin if not exists
    admin_exists = await db.users.find_one({"email": "admin@example.com"})
    if not admin_exists:
        admin_user = {
            "id": str(uuid.uuid4()),
            "email": "admin@example.com",
            "password_hash": get_password_hash("adminpassword"),
            "name": "Admin User",
            "mobile": None,
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(admin_user)
        logger.info("Default admin user created")


# ==================== AUTH ROUTES ====================

@api_router.post("/auth/login", response_model=Token)
async def login(user_login: UserLogin):
    user = await db.users.find_one({"email": user_login.email}, {"_id": 0})
    
    if not user or not verify_password(user_login.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    
    access_token = create_access_token(data={"sub": user["id"]})
    
    user_obj = User(
        id=user["id"],
        email=user["email"],
        name=user["name"],
        mobile=user.get("mobile"),
        role=user["role"],
        created_at=user["created_at"]
    )
    
    return Token(
        access_token=access_token,
        token_type="bearer",
        user=user_obj
    )

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user


# ==================== AGENT ROUTES ====================

@api_router.post("/agents", response_model=Agent)
async def create_agent(
    agent: AgentCreate,
    current_user: User = Depends(get_admin_user)
):
    # Check if agent already exists
    existing = await db.users.find_one({"email": agent.email})
    if existing:
        raise HTTPException(status_code=400, detail="Agent with this email already exists")
    
    agent_doc = {
        "id": str(uuid.uuid4()),
        "email": agent.email,
        "name": agent.name,
        "mobile": agent.mobile,
        "password_hash": get_password_hash(agent.password),
        "role": "agent",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(agent_doc)
    
    return Agent(
        id=agent_doc["id"],
        name=agent_doc["name"],
        email=agent_doc["email"],
        mobile=agent_doc["mobile"],
        created_at=agent_doc["created_at"]
    )

@api_router.get("/agents", response_model=List[Agent])
async def get_agents(current_user: User = Depends(get_admin_user)):
    agents = await db.users.find({"role": "agent"}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return [Agent(**agent) for agent in agents]


# ==================== CSV UPLOAD & DISTRIBUTION ====================

@api_router.post("/upload-csv", response_model=UploadResponse)
async def upload_csv(
    file: UploadFile = File(...),
    current_user: User = Depends(get_admin_user)
):
    # Validate file extension
    filename = file.filename.lower()
    if not (filename.endswith('.csv') or filename.endswith('.xlsx') or filename.endswith('.xls')):
        raise HTTPException(
            status_code=400,
            detail="Invalid file format. Only CSV, XLSX, and XLS files are accepted."
        )
    
    # Read file content
    contents = await file.read()
    
    # Parse file based on extension
    try:
        if filename.endswith('.csv'):
            df = pd.read_csv(io.BytesIO(contents))
        else:
            df = pd.read_excel(io.BytesIO(contents))
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Error reading file: {str(e)}")
    
    # Validate required columns
    required_columns = ['FirstName', 'Phone']
    missing_columns = [col for col in required_columns if col not in df.columns]
    if missing_columns:
        raise HTTPException(
            status_code=400,
            detail=f"Missing required columns: {', '.join(missing_columns)}"
        )
    
    # Filter out rows with missing FirstName or Phone
    valid_df = df[df['FirstName'].notna() & df['Phone'].notna()].copy()
    
    if len(valid_df) == 0:
        raise HTTPException(
            status_code=400,
            detail="No valid records found. FirstName and Phone are required."
        )
    
    # Get all agents
    agents = await db.users.find({"role": "agent"}, {"_id": 0}).to_list(1000)
    
    if len(agents) == 0:
        raise HTTPException(
            status_code=400,
            detail="No agents available. Please create agents first."
        )
    
    # Distribute records equally among agents
    total_records = len(valid_df)
    agents_count = len(agents)
    batch_id = str(uuid.uuid4())
    
    records_per_agent = total_records // agents_count
    remainder = total_records % agents_count
    
    distribution_counts = {}
    current_index = 0
    
    for i, agent in enumerate(agents):
        # Calculate how many records this agent gets
        agent_records = records_per_agent + (1 if i < remainder else 0)
        
        # Get the slice of records for this agent
        agent_data = valid_df.iloc[current_index:current_index + agent_records]
        
        # Save to database
        for _, row in agent_data.iterrows():
            distribution_doc = {
                "id": str(uuid.uuid4()),
                "agent_id": agent["id"],
                "agent_name": agent["name"],
                "agent_email": agent["email"],
                "first_name": str(row['FirstName']),
                "phone": str(row['Phone']),
                "notes": str(row.get('Notes', '')) if pd.notna(row.get('Notes')) else None,
                "batch_id": batch_id,
                "uploaded_at": datetime.now(timezone.utc).isoformat()
            }
            await db.distributions.insert_one(distribution_doc)
        
        distribution_counts[agent["name"]] = agent_records
        current_index += agent_records
    
    return UploadResponse(
        message="CSV uploaded and distributed successfully",
        total_records=total_records,
        agents_count=agents_count,
        distributions=distribution_counts
    )


# ==================== DISTRIBUTION ROUTES ====================

@api_router.get("/distributions", response_model=List[DistributionItem])
async def get_all_distributions(current_user: User = Depends(get_admin_user)):
    distributions = await db.distributions.find({}, {"_id": 0}).to_list(10000)
    return [DistributionItem(**dist) for dist in distributions]

@api_router.get("/distributions/my-lists", response_model=List[DistributionItem])
async def get_my_distributions(current_user: User = Depends(get_current_user)):
    distributions = await db.distributions.find(
        {"agent_id": current_user.id},
        {"_id": 0}
    ).to_list(10000)
    return [DistributionItem(**dist) for dist in distributions]

@api_router.get("/distributions/agent/{agent_id}", response_model=List[DistributionItem])
async def get_agent_distributions(
    agent_id: str,
    current_user: User = Depends(get_admin_user)
):
    distributions = await db.distributions.find(
        {"agent_id": agent_id},
        {"_id": 0}
    ).to_list(10000)
    return [DistributionItem(**dist) for dist in distributions]


# ==================== MISC ROUTES ====================

@api_router.get("/")
async def root():
    return {"message": "Agent Manager API"}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
