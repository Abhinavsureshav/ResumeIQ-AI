import re
from collections import Counter

STOP_WORDS = set("""
a an the is are was were be been being
and or but if of at by for with about
to from in on as it its this that
these those you your we our they their
have has had will would can could
should must may job role candidate
looking seeking required preferred
""".split())


def tokenize(text):
    words = re.findall(
        r"[a-zA-Z0-9][a-zA-Z0-9+#.-]*",
        text.lower()
    )

    return [
        word.rstrip(".") for word in words
        if word.rstrip(".") not in STOP_WORDS
        and len(word.rstrip(".")) > 1
    ]


def calculate_ats_score(resume_text, job_description):

    resume_words = set(tokenize(resume_text))
    job_words = tokenize(job_description)

    keyword_counts = Counter(job_words)

    job_keywords = {
        word for word, count
        in keyword_counts.most_common(40)
    }

    matched = resume_words & job_keywords
    missing = job_keywords - resume_words

    if job_keywords:
        keyword_score = round(
            len(matched) / len(job_keywords) * 100,
            2
        )
    else:
        keyword_score = None

    return {
        "ats_score": keyword_score,
        "keyword_score": keyword_score,
        "matched_keywords": sorted(matched),
        "missing_keywords": sorted(missing),
        "total_keywords": len(job_keywords),
        "matched_count": len(matched),
        "scoring_method": "keyword_baseline"
    }


def calculate_format_score(resume_text):

    sections = {
        "skills": r"(?im)^\s*(technical skills|skills)\s*:?\s*$",
        "education": r"(?im)^\s*(education|academic qualifications)\s*:?\s*$",
        "experience": r"(?im)^\s*(experience|work experience|internships?)\s*:?\s*$",
        "projects": r"(?im)^\s*(projects|academic projects)\s*:?\s*$",
        "summary": r"(?im)^\s*(summary|objective|profile|professional summary)\s*:?\s*$"
    }

    detected = []
    missing = []

    for section, pattern in sections.items():
        if re.search(pattern, resume_text):
            detected.append(section)
        else:
            missing.append(section)

    score = 0

    if "skills" in detected:
        score += 25

    if "education" in detected:
        score += 20

    if "experience" in detected or "projects" in detected:
        score += 25

    if "summary" in detected:
        score += 10

    if len(resume_text.split()) >= 100:
        score += 20

    return {
        "format_score": score,
        "detected_sections": detected,
        "missing_sections": missing
    }


def calculate_hybrid_score(resume_text, job_description, ai_result):

    keyword_result = calculate_ats_score(
        resume_text,
        job_description
    )

    format_result = calculate_format_score(resume_text)

    criteria = {
        "technical_skill_score": (
            ai_result.get("technical_skill_score"), 35
        ),
        "semantic_score": (
            ai_result.get("semantic_score"), 25
        ),
        "keyword_score": (
            keyword_result["keyword_score"], 15
        ),
        "experience_score": (
            ai_result.get("experience_score"), 10
        ),
        "format_score": (
            format_result["format_score"], 10
        ),
        "education_score": (
            ai_result.get("education_score"), 5
        )
    }

    weighted_sum = 0
    total_weight = 0
    breakdown = {}

    for name, (score, weight) in criteria.items():

        if score is None:
            breakdown[name] = None
            continue

        if isinstance(score, bool) or not isinstance(score, (int, float)):
            raise ValueError("Invalid AI score: " + name)

        if not 0 <= score <= 100:
            raise ValueError("Score outside valid range: " + name)

        weighted_sum += score * weight
        total_weight += weight
        breakdown[name] = score

    final_score = round(
        weighted_sum / total_weight, 2
    ) if total_weight else 0

    if final_score >= 80:
        rating = "Strong Match"
    elif final_score >= 60:
        rating = "Moderate Match"
    elif final_score >= 40:
        rating = "Weak Match"
    else:
        rating = "Poor Match"

    return {
        "ats_score": final_score,
        "rating": rating,
        "score_breakdown": breakdown,
        "matched_keywords": keyword_result["matched_keywords"],
        "missing_keywords": keyword_result["missing_keywords"],
        "matched_skills": ai_result.get("matched_skills", []),
        "missing_skills": ai_result.get("missing_skills", []),
        "strengths": ai_result.get("strengths", []),
        "weaknesses": ai_result.get("weaknesses", []),
        "recommendations": ai_result.get("recommendations", []),
        "summary": ai_result.get("summary", ""),
        "format_analysis": format_result,
        "scoring_method": "hybrid_ai_v1"
    }

STOP_WORDS.update("""
all both each every any some such
other another more most less many
much also including include includes
company ltd limited inc corporation
title responsibilities qualifications
requirements essential desirable
advantageous beneficial preferred
current future new existing
world role position opportunity
ability knowledge experience skills
strong good excellent relevant
working work candidate candidates
team teams manager management
function provides provide support
conditions sites customers
products product equipment
related duties assigned
""".split())


STOP_WORDS.update("""
able into whilst while within
number date version description
reports report staff fellow
leading maintaining developing
december january february march
april may june july august
september october november
requires require
""".split())


def tokenize(text):

    words = re.findall(
        r"[a-zA-Z][a-zA-Z0-9+#.-]*",
        text.lower()
    )

    return [
        word.rstrip(".") for word in words
        if word.rstrip(".") not in STOP_WORDS
        and len(word.rstrip(".")) > 1
    ]
