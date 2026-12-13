# Entry point for a free Hugging Face Space (Gradio SDK). It does not use Gradio:
# it just starts our own server, which serves the website and the API on port 7860.
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
BACKEND = os.path.join(HERE, "backend")
os.chdir(BACKEND)
sys.path.insert(0, BACKEND)

import uvicorn  # noqa: E402
from server import root  # noqa: E402

if __name__ == "__main__":
    uvicorn.run(root, host="0.0.0.0", port=int(os.getenv("PORT", "7860")))
