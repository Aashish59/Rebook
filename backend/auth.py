from datetime import datetime, timedelta, timezone #for login token expiry 
from fastapi import Depends, HTTPException, status#Depends:FastAPI's dependency injection tool (lets one function automatically run another helper function before executing).
from fastapi.security import OAuth2PasswordBearer #A FastAPI security helper that automatically looks for the Authorization: Bearer <token> header in incoming requests and extracts just the <token> string.
from jose import JWTError, jwt #jwt: The library that creates (encodes) and reads (decodes) JSON Web Tokens. JWTError: The error raised if a token is expired, corrupted, or fake.
from passlib.context import CryptContext #The password-hashing manager from the passlib library.
from sqlalchemy.orm import Session 
from db.database import get_db
from models.book import Book, User

SECRET_KEY = "JHADOAFAJFAN@#@$FIIA"
ALGORITHM = "HS256" #The standard cryptographic algorithm (HMAC-SHA256) used to sign and verify the token.
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 hours

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")#Configures passlib to use the bcrypt hashing algorithm (which automatically adds a random "salt" so even two users with the same password get completely different hashes in your database). A "salt" is a random string of characters added to a user's password before it gets hashed, ensuring that identical passwords produce completely different scrambled hashes in your database.
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")#Creates the reusable token-extractor object. (tokenUrl="/auth/login" simply tells FastAPI's automatic /docs page where the login endpoint lives.)


def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)#Takes the plain password typed at login (plain) and compares it against the scrambled database string (hashed). Returns True if they match, False otherwise

def create_access_token(data: dict) -> str: # in Python, a JSON object is represented as a dictionary (dict). #
    to_encode = data.copy() #Makes a fresh copy of {"sub": "5"} so adding the expiration date on the next lines doesn't modify the original dictionary passed into the function.{"sub": "5"} (where "sub" stands for "subject," the standard JWT name for user ID 5).
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)#Creating a token for a user

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):#token: str = Depends(oauth2_scheme): Looks at the incoming request's Authorization header (e.g., "Bearer eyJhbGci..."), strips off "Bearer "
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = db.query(User).filter(User.id == int(user_id)).first()
    if user is None:
        raise credentials_exception
    return user# #returns the user throught their userid token
