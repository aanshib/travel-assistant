# Deploy to Hugging Face Spaces (free, Gradio SDK)
The Docker SDK is paid, so we use the free Gradio SDK. `app.py` just starts our own server
(website + API on one link). The website is built on your computer by `make_space.ps1`
(Node must be installed).

## 1. Put your redesigned frontend in place
Unzip your redesigned frontend and replace the `frontend` folder in `travel-assistant`
(it must contain `package.json` and `package-lock.json`).

## 2. Create the Space
1. Sign up at https://huggingface.co
2. New -> Space -> name `tripledger` -> SDK **Gradio** -> **Blank** -> CPU basic (free) -> Create.
3. Space -> Settings -> **Variables and secrets**.

Secrets (hidden):
- `GEMINI_API_KEY`  your Gemini key
- `GROQ_API_KEY`    your Groq key
- `AUTH_SECRET`     run: `python -c "import secrets;print(secrets.token_hex(32))"` and paste the output
- `DEMO_PASSWORD`   any password, 8+ characters (for the demo login)

Variables:
- `GEMINI_MODEL`  = gemini-3.5-flash-lite
- `GROQ_MODEL`    = openai/gpt-oss-20b
- `LLM_PROVIDER`  = auto
- `DEMO_EMAIL`    = demo@tripledger.app
- `DEMO_NAME`     = Demo Traveller

## 3. Build the Space folder (PowerShell, from `travel-assistant`)
```
.\deploy\make_space.ps1
```
This builds the website, then makes `..\tripledger-space` with only the files the server needs (no .env, no venv, no database).

## 4. Push it
Create a write token: huggingface.co -> Settings -> Access Tokens -> New token (Write).
```
cd ..\tripledger-space
git init
git branch -M main
git remote add space https://huggingface.co/spaces/YOUR_USERNAME/tripledger
git add .
git commit -m "Deploy Tripledger"
git push space main
```
Username = your HF username, password = the write token.
Later updates: run `make_space.ps1` again, then `git add .`, `git commit`, `git push space main`.

## 5. Open it
Space page -> wait for "Building" to become "Running" (5-10 minutes the first time).
Log in with `DEMO_EMAIL` / `DEMO_PASSWORD`.

## Know this before the viva
- The free disk is wiped on restart, so accounts and saved plans vanish. The demo account is recreated automatically.
- A free Space sleeps when idle. Open it a few minutes before the demo.
- Anyone with the link can sign up and use your API quota. After the viva, pause the Space or make it private (Settings).
- Never commit `.env` or `.auth_secret`; the script already leaves them out.
- If the build fails, open the Space "Logs" tab and send me the last 30 lines.
