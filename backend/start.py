"""Unified launcher for HooshCard API + both Telegram bots on a single container (e.g. Altare)."""
from __future__ import annotations

import os
import signal
import subprocess
import sys
from pathlib import Path


def _run(cmd: list[str], cwd: Path | None = None) -> int:
    print(f"[start] running: {' '.join(cmd)}", flush=True)
    return subprocess.call(cmd, cwd=str(cwd) if cwd else None)


def main() -> None:
    backend_dir = Path(__file__).resolve().parent
    bot_dir = backend_dir.parent / "bot"
    port = os.environ.get("PORT", "8000")

    # 1. Database migrations & idempotent seed
    if _run([sys.executable, "-m", "alembic", "upgrade", "head"], cwd=backend_dir) != 0:
        raise SystemExit("alembic upgrade head failed")
    _run([sys.executable, "-m", "app.cli", "seed"], cwd=backend_dir)

    # 2. Optionally launch both Telegram bots when tokens are configured
    bot_proc: subprocess.Popen | None = None
    has_bot_token = bool(os.environ.get("BOT_TOKEN") or os.environ.get("ADMIN_BOT_TOKEN"))
    if has_bot_token and bot_dir.exists():
        print("[start] Telegram bot token(s) detected; installing bot dependencies...", flush=True)
        install_rc = _run([sys.executable, "-m", "pip", "install", "-q", str(bot_dir)], cwd=backend_dir)
        if install_rc == 0:
            bot_env = os.environ.copy()
            bot_env.setdefault("API_URL", f"http://127.0.0.1:{port}")
            bot_env.setdefault("BOT_MODE", "polling")
            bot_proc = subprocess.Popen(
                [sys.executable, "-m", "app.run_both"],
                cwd=str(bot_dir),
                env=bot_env,
            )
            print(f"[start] Both Telegram bots launched (pid={bot_proc.pid})", flush=True)
        else:
            print("[start] WARNING: bot dependency install failed; continuing with API only.", flush=True)

    # 3. Run FastAPI server in foreground
    api_proc = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", port],
        cwd=str(backend_dir),
    )

    def _shutdown(signum, _frame) -> None:
        print(f"[start] Received signal {signum}; shutting down...", flush=True)
        for proc in (bot_proc, api_proc):
            if proc is not None and proc.poll() is None:
                proc.terminate()

    signal.signal(signal.SIGTERM, _shutdown)
    signal.signal(signal.SIGINT, _shutdown)

    exit_code = api_proc.wait()
    if bot_proc is not None and bot_proc.poll() is None:
        bot_proc.terminate()
        try:
            bot_proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            bot_proc.kill()
    raise SystemExit(exit_code)


if __name__ == "__main__":
    main()
