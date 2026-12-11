import os
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from core.config import settings
from routers import book
from db.database import create_tables



create_tables()

app = FastAPI(
  title="Rebook",
  description="Website to buy and sell second hand books",
  version="0.1.0",
  docs_url="/docs",
  redoc_url="/redoc"
  )

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
## Makes files in ./uploads accessible via http://localhost:8000/uploads/<filename>
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Allow certain url to access the backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(book.router,prefix=settings.API_PREFIX)
app.include_router(book.auth_router,prefix=settings.API_PREFIX)

# To run it from this python file
if __name__ == "__main__":
  import uvicorn
  uvicorn.run("main:app", host="0.0.0", port=8000, reload=True)



