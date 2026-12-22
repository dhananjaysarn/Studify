"""Optional malware scan of uploads with ClamAV (clamd). Off unless CLAMD_HOST is set.

 CLAMD_HOST / CLAMD_PORT (default 3310)   where clamd listens
 CLAMD_FAIL_CLOSED=true                   refuse uploads when the scanner cannot be reached (default: allow, and log a warning)
"""
import logging
import os
import socket
import struct

log = logging.getLogger(__name__)


class Infected(ValueError):
    """Message is safe to show to the student."""


def enabled() -> bool:
    return bool(os.getenv("CLAMD_HOST", "").strip())


def scan(data: bytes) -> None:
    if not enabled():
        return
    host, port = os.getenv("CLAMD_HOST").strip(), int(os.getenv("CLAMD_PORT", "3310") or 3310)
    try:
        with socket.create_connection((host, port), timeout=10) as s:
            s.sendall(b"zINSTREAM\0")
            for i in range(0, len(data), 64 * 1024):
                chunk = data[i:i + 64 * 1024]
                s.sendall(struct.pack("!I", len(chunk)) + chunk)
            s.sendall(struct.pack("!I", 0))
            reply = b""
            while not reply.endswith(b"\0") and len(reply) < 1024:
                part = s.recv(1024)
                if not part:
                    break
                reply += part
    except OSError as exc:
        if os.getenv("CLAMD_FAIL_CLOSED", "").lower() in ("1", "true", "yes"):
            raise Infected("Files cannot be checked for viruses right now. Please try again later.") from exc
        log.warning("Virus scanner unreachable (%s); upload allowed", exc)
        return
    text = reply.rstrip(b"\0").decode("utf-8", "replace")
    if text.endswith("FOUND"):
        log.warning("Upload blocked by virus scanner: %s", text)
        raise Infected("This file was blocked because it looks like a virus or other malware.")
