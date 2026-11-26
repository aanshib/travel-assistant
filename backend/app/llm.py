import time

from crewai import LLM
from app import config

_cached = None  # (llm, provider_name)
_backup_since = None   # when we switched to Groq because Gemini failed mid-run
BACKUP_MINUTES = 10    # after this long we try Gemini again


def _gemini() -> LLM:
    return LLM(
        model=f"gemini/{config.GEMINI_MODEL}",
        api_key=config.GEMINI_API_KEY,
        temperature=0.3,
    )


def _groq() -> LLM:
    return LLM(
        model=f"groq/{config.GROQ_MODEL}",
        api_key=config.GROQ_API_KEY,
        temperature=0.3,
    )


def _works(llm: LLM) -> bool:
    """Send a tiny test message to see if this LLM is reachable right now."""
    try:
        llm.call("Reply with the single word: ok")
        return True
    except Exception as e:
        print(f"[llm] provider check failed: {str(e)[:150]}")
        return False


def get_llm_with_name():
    """Return (llm, provider_name). Tries Gemini first, then Groq."""
    global _cached, _backup_since
    if _backup_since is not None and time.time() - _backup_since > BACKUP_MINUTES * 60:
        _cached, _backup_since = None, None     # try Gemini again
        print("[llm] backup period over, trying Gemini again")
    if _cached:
        return _cached

    provider = config.LLM_PROVIDER
    has_gemini = bool(config.GEMINI_API_KEY)
    has_groq = bool(config.GROQ_API_KEY)

    if provider == "groq":
        if not has_groq:
            raise RuntimeError("GROQ_API_KEY is missing in backend/.env")
        _cached = (_groq(), "groq")
    elif provider == "gemini":
        if not has_gemini:
            raise RuntimeError("GEMINI_API_KEY is missing in backend/.env")
        _cached = (_gemini(), "gemini")
    else:  # auto
        if not (has_gemini or has_groq):
            raise RuntimeError("Add GEMINI_API_KEY or GROQ_API_KEY to backend/.env")
        if has_gemini:
            g = _gemini()
            if _works(g):
                _cached = (g, "gemini")
        if _cached is None and has_groq:
            q = _groq()
            if _works(q):
                _cached = (q, "groq")
        if _cached is None:
            raise RuntimeError("No LLM is reachable right now (Gemini and Groq both failed)")
    print(f"[llm] using provider: {_cached[1]}")
    return _cached


def get_llm() -> LLM:
    return get_llm_with_name()[0]


def switch_to_backup() -> bool:
    """Gemini failed in the middle of a run: take over with Groq (if it is set up
    and reachable). Returns True if we switched. Used for BACKUP_MINUTES minutes."""
    global _cached, _backup_since
    if _cached and _cached[1] == "groq":
        return False                            # already on the backup
    if not config.GROQ_API_KEY or config.LLM_PROVIDER == "gemini":
        return False
    q = _groq()
    if not _works(q):
        return False
    _cached, _backup_since = (q, "groq"), time.time()
    print("[llm] Gemini keeps failing -> switched to Groq")
    return True
