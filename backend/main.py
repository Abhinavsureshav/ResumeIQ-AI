import re
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Request
from fastapi import Depends
from pydantic import BaseModel
from auth import (
    authenticate_user,
    create_guest_session,
    register_user,
    verify_api_key,
)
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from resume_parser import extract_resume
from ats_engine import calculate_format_score
from requirement_engine import extract_requirements, calculate_requirement_score
from groq import RateLimitError, APIConnectionError, APIStatusError

app = FastAPI(
    title="ResumeIQ AI",
    description="AI Powered Resume Analyzer",
    version="1.0.0"
)

limiter = Limiter(key_func=get_remote_address)

app.state.limiter = limiter

app.add_exception_handler(
    RateLimitExceeded,
    _rate_limit_exceeded_handler
)

MAX_FILE_SIZE = 5 * 1024 * 1024
EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


@app.get("/")
def home():
    return {
        "message": "ResumeIQ AI Backend Running",
        "status": "success"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/auth/register")
@limiter.limit("5/minute;20/day")
def auth_register(request: Request, body: RegisterRequest):
    name = body.name.strip()
    email = body.email.strip().lower()
    if len(name) < 2 or len(name) > 80:
        raise HTTPException(status_code=400, detail="Name must be between 2 and 80 characters")
    if not EMAIL_REGEX.match(email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address")
    if len(body.password) < 6 or len(body.password) > 128:
        raise HTTPException(status_code=400, detail="Password must be between 6 and 128 characters")
    return register_user(name, email, body.password)


@app.post("/auth/login")
@limiter.limit("10/minute;50/day")
def auth_login(request: Request, body: LoginRequest):
    email = body.email.strip().lower()
    if not EMAIL_REGEX.match(email) or not body.password:
        raise HTTPException(status_code=400, detail="Valid email and password are required")
    return authenticate_user(email, body.password)


@app.post("/auth/guest")
@limiter.limit("10/minute;40/day")
def auth_guest(request: Request):
    return create_guest_session()


@app.get("/auth/me")
def auth_me(identity: dict = Depends(verify_api_key)):
    return {
        "status": "success",
        **identity
    }


def read_resume(file):

    filename = file.filename or ""

    if not filename.lower().endswith((".pdf", ".docx")):
        raise HTTPException(
            status_code=400,
            detail="Only PDF and DOCX files are supported"
        )

    content = file.file.read(MAX_FILE_SIZE + 1)

    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="Maximum file size is 5 MB"
        )

    try:
        text = extract_resume(filename, content)
    except Exception:
        raise HTTPException(
            status_code=422,
            detail="Unable to read resume file"
        )

    if not text.strip():
        raise HTTPException(
            status_code=422,
            detail="No readable text found"
        )

    return text


@app.post("/extract", dependencies=[Depends(verify_api_key)])
@limiter.limit("10/minute")
def extract(request: Request, file: UploadFile = File(...)):

    text = read_resume(file)

    return {
        "filename": file.filename,
        "status": "success",
        "word_count": len(text.split()),
        "extracted_text": text
    }


@app.post("/analyze", dependencies=[Depends(verify_api_key)])
@limiter.limit("3/minute;20/day")
def analyze(
    request: Request,
    file: UploadFile = File(...),
    job_description: str = Form(""),
    jd_file: UploadFile = File(None),
    consent: bool = Form(False)
):

    if not consent:
        raise HTTPException(
            status_code=400,
            detail="Consent for external AI processing is required"
        )

    if jd_file is not None and jd_file.filename:
        job_description = read_resume(jd_file)

    job_description = job_description.strip()

    if len(job_description) < 30:
        raise HTTPException(
            status_code=400,
            detail="Job description is too short"
        )

    if len(job_description) > 15000:
        raise HTTPException(
            status_code=400,
            detail="Job description is too long"
        )

    resume_text = read_resume(file)

    if len(resume_text) > 30000:
        raise HTTPException(
            status_code=400,
            detail="Resume text exceeds analysis limit"
        )

    try:
        ai_result = extract_requirements(
            resume_text,
            job_description
        )

        result = calculate_requirement_score(
            resume_text,
            ai_result
        )

        result["format_analysis"] = calculate_format_score(
            resume_text
        )

    except RateLimitError:
        raise HTTPException(
            status_code=429,
            detail="AI rate limit reached. Try again later."
        )

    except APIConnectionError:
        raise HTTPException(
            status_code=503,
            detail="Unable to connect to AI service"
        )

    except APIStatusError:
        raise HTTPException(
            status_code=502,
            detail="AI service returned an error"
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Resume analysis failed"
        )

    return {
        "status": "success",
        "filename": file.filename,
        "word_count": len(resume_text.split()),
        **result
    }
