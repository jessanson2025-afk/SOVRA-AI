from fastapi import (
    FastAPI,
    UploadFile,
    File,
    HTTPException,
    Depends
)

from fastapi.middleware.cors import CORSMiddleware

from pydantic import BaseModel, Field

from pathlib import Path

import shutil
import bcrypt

from sqlalchemy.orm import Session

from jose import jwt, JWTError

from rag import ask_sovra, reload_documents

from database import Base, engine, SessionLocal
from models import Organization, User


# =========================================================
# JWT CONFIGURATION
# =========================================================

SECRET_KEY = "sovra-super-secret-key-change-later"

ALGORITHM = "HS256"

ACCESS_TOKEN_EXPIRE_MINUTES = 60


# =========================================================
# FASTAPI APP
# =========================================================

app = FastAPI()


# Create database tables
Base.metadata.create_all(bind=engine)


# =========================================================
# CORS
# =========================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================================================
# DATABASE DEPENDENCY
# =========================================================

def get_db():
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


# =========================================================
# PASSWORD FUNCTIONS
# =========================================================

def hash_password(password: str) -> str:

    hashed = bcrypt.hashpw(
        password.encode("utf-8"),
        bcrypt.gensalt()
    )

    return hashed.decode("utf-8")


def verify_password(
    password: str,
    hashed_password: str
) -> bool:

    try:
        return bcrypt.checkpw(
            password.encode("utf-8"),
            hashed_password.encode("utf-8")
        )
    except ValueError:
        # Invalid bcrypt hash format
        return False


# =========================================================
# JWT FUNCTIONS
# =========================================================

def create_access_token(user_id: int, organization_id: int):

    payload = {
        "sub": str(user_id),
        "organization_id": organization_id
    }

    token = jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    return token


# =========================================================
# REQUEST MODELS
# =========================================================

class ChatMessage(BaseModel):

    role: str
    content: str


class ChatRequest(BaseModel):

    question: str

    history: list[ChatMessage] = Field(
        default_factory=list
    )


class RegisterRequest(BaseModel):

    organization: str
    name: str
    email: str
    password: str


class LoginRequest(BaseModel):

    organizationId: int
    email: str
    password: str


# =========================================================
# ROOT
# =========================================================

@app.get("/")
def home():

    return {
        "message": "SOVRA backend is running"
    }


# =========================================================
# REGISTER
# =========================================================

@app.post("/register")
def register(
    request: RegisterRequest,
    db: Session = Depends(get_db)
):

    # Check whether organization already exists
    existing_organization = (
        db.query(Organization)
        .filter(
            Organization.name == request.organization
        )
        .first()
    )

    if existing_organization:

        return {
            "success": False,
            "message": "Organization already exists."
        }


    # Create organization
    organization = Organization(
        name=request.organization
    )

    db.add(organization)

    db.commit()

    db.refresh(organization)


    # Check whether email already exists
    existing_user = (
        db.query(User)
        .filter(
            User.email == request.email
        )
        .first()
    )

    if existing_user:

        db.delete(organization)

        db.commit()

        return {
            "success": False,
            "message": "Email already registered."
        }


    # Hash password
    hashed_password = hash_password(
        request.password
    )


    # Create user
    user = User(
        organization_id=organization.id,
        name=request.name,
        email=request.email,
        password=hashed_password
    )

    db.add(user)

    db.commit()

    db.refresh(user)


    return {
        "success": True,
        "message": "Registration successful.",
        "organizationId": organization.id,
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email
        }
    }


# =========================================================
# LOGIN
# =========================================================

@app.post("/login")
def login(
    request: LoginRequest,
    db: Session = Depends(get_db)
):

    # Find user inside organization
    user = (
        db.query(User)
        .filter(
            User.id != None,
            User.organization_id == request.organizationId,
            User.email == request.email
        )
        .first()
    )


    # User doesn't exist
    if not user:

        raise HTTPException(
            status_code=401,
            detail="Invalid organization credentials."
        )


    # Verify password
    if not verify_password(
        request.password,
        user.password
    ):

        raise HTTPException(
            status_code=401,
            detail="Invalid organization credentials."
        )


    # Create JWT
    token = create_access_token(
        user.id,
        user.organization_id
    )


    return {
        "success": True,
        "message": "Login successful.",
        "organizationId": user.organization_id,

        "token": token,
        "tokenType": "bearer",

        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email
        }
    }


# =========================================================
# AUTHENTICATED USER
# =========================================================

@app.get("/me")
def get_current_user(
    authorization: str = "",
    db: Session = Depends(get_db)
):

    # Check Authorization header
    if not authorization:

        raise HTTPException(
            status_code=401,
            detail="Authentication required."
        )


    # Expected:
    # Authorization: Bearer <token>

    if not authorization.startswith("Bearer "):

        raise HTTPException(
            status_code=401,
            detail="Invalid authorization header."
        )


    token = authorization.split(
        " ",
        1
    )[1]


    # Decode JWT
    try:

        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM]
        )

        user_id = payload.get("sub")
        organization_id = payload.get(
            "organization_id"
        )


        if not user_id or not organization_id:

            raise HTTPException(
                status_code=401,
                detail="Invalid token."
            )


    except JWTError:

        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token."
        )


    # Find user
    user = (
        db.query(User)
        .filter(
            User.id == int(user_id),
            User.organization_id == int(
                organization_id
            )
        )
        .first()
    )


    if not user:

        raise HTTPException(
            status_code=401,
            detail="User not found."
        )


    return {
        "success": True,
        "organizationId": user.organization_id,
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email
        }
    }


# =========================================================
# DOCUMENTS
# =========================================================

DOCUMENTS_DIR = (
    Path(__file__).parent / "documents"
)

DOCUMENTS_DIR.mkdir(
    exist_ok=True
)


@app.get("/documents")
def get_documents():

    files = []


    for file in DOCUMENTS_DIR.iterdir():

        if file.is_file():

            files.append({
                "name": file.name,
                "size": file.stat().st_size
            })


    return {
        "documents": files
    }


# =========================================================
# UPLOAD DOCUMENT
# =========================================================

@app.post("/upload")
async def upload_document(
    file: UploadFile = File(...)
):

    if not file.filename:

        return {
            "success": False,
            "message": "No file selected"
        }


    allowed_extensions = {
        ".pdf",
        ".txt"
    }


    extension = Path(
        file.filename
    ).suffix.lower()


    if extension not in allowed_extensions:

        return {
            "success": False,
            "message": (
                "Only PDF and TXT files are supported"
            )
        }


    destination = (
        DOCUMENTS_DIR /
        Path(file.filename).name
    )


    with destination.open("wb") as buffer:

        shutil.copyfileobj(
            file.file,
            buffer
        )


    try:

        reload_documents()

    except Exception as error:

        print(
            "Indexing error:",
            error
        )

        return {
            "success": False,
            "message": (
                f"File uploaded but indexing "
                f"failed: {error}"
            )
        }


    return {
        "success": True,
        "message": (
            f"{file.filename} "
            "uploaded and indexed"
        ),
        "filename": file.filename
    }


# =========================================================
# CHAT
# =========================================================

@app.post("/chat")
def chat(
    request: ChatRequest
):

    history = []


    for message in request.history:

        history.append({
            "role": message.role,
            "content": message.content
        })


    result = ask_sovra(
        request.question,
        history
    )


    return {
        "answer": result["answer"],
        "source": result["source"]
    }