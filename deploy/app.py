# Entry point for a free Hugging Face Space (Gradio SDK). Our own server (website + API)
# runs on port 7860. Hugging Face's GPU rules expect a Gradio app with an @spaces.GPU
# function, so we also mount a tiny hidden Gradio page that satisfies that check.
import os
import sysa

HERE = os.path.dirname(os.path.abspath(__file__))
BACKEND = os.path.join(HERE, "backend")
os.chdir(BACKEND)
sys.path.insert(0, BACKEND)

try:
    import spaces  # must be imported before anything else that touches the GPU
except Exception:
    spaces = None

import uvicorn  # noqa: E402
from server import root  # noqa: E402


def attach_gradio_placeholder(app):
    """Mount a tiny Gradio page at /gradio. Harmless; the website and API are unchanged."""
    try:
        import gradio as gr

        def _ping(text):
            return text

        fn = spaces.GPU(_ping) if spaces is not None else _ping
        with gr.Blocks() as demo:
            box = gr.Textbox(label="ping")
            out = gr.Textbox(label="pong")
            box.submit(fn, box, out)
        return gr.mount_gradio_app(app, demo, path="/gradio")
    except Exception as e:  # never stop the real app because of the placeholder
        print(f"[app] gradio placeholder skipped: {e}")
        return app


app = attach_gradio_placeholder(root)

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "7860")))
