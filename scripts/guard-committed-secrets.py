#!/usr/bin/env python3
"""Fail CI when a known credential variable is assigned a literal secret."""
from __future__ import annotations
import re
import subprocess
import sys
from pathlib import Path

SECRET_NAMES = (
    "JWT_SECRET", "ADMIN_PASSCODE", "DOC_HASH_SALT", "INTASEND_SECRET_KEY",
    "INTASEND_WEBHOOK_CHALLENGE", "INTASEND_WEBHOOK_SECRET", "STORAGE_SECRET",
    "SQL_ADMIN_PASSWORD", "RESEND_API_KEY", "TELEGRAM_BOT_TOKEN",
    "TWITTER_API_SECRET", "TWITTER_ACCESS_TOKEN_SECRET",
    "FACEBOOK_PAGE_ACCESS_TOKEN", "AFRICASTALKING_API_KEY",
)
NAMES = "|".join(map(re.escape, SECRET_NAMES))
SOURCE_ASSIGNMENT = re.compile(
    rf"(?<![A-Za-z0-9_])(?P<name>{NAMES})\s*(?:=|:)\s*"
    r"(?P<quote>['\"])(?P<value>[^'\"\r\n]{8,})(?P=quote)"
)
DOTENV_ASSIGNMENT = re.compile(
    rf"^\s*(?:export\s+)?(?P<name>{NAMES})\s*=\s*"
    r"(?P<value>[A-Za-z0-9+/_.=-]{12,})\s*(?:#.*)?$"
)
PLACEHOLDER_PREFIXES = ("REPLACE_WITH_", "MY_TEST_ONLY_")
PLACEHOLDER_WORDS = (
    "placeholder", "your_key", "your-key", "changeme", "change_me",
    "dummy", "fake_value", "example_value",
)

def is_placeholder(value: str) -> bool:
    normalized = value.strip().lower()
    return (
        any(value.startswith(prefix) for prefix in PLACEHOLDER_PREFIXES)
        or any(word in normalized for word in PLACEHOLDER_WORDS)
    )

def find_literals(path: str, content: str) -> list[tuple[int, str]]:
    findings: list[tuple[int, str]] = []
    is_env_file = Path(path).name.startswith(".env") and path != ".env.example"
    for line_number, line in enumerate(content.splitlines(), start=1):
        match = SOURCE_ASSIGNMENT.search(line)
        value = match.group("value") if match else None
        name = match.group("name") if match else None
        if is_env_file:
            dotenv_match = DOTENV_ASSIGNMENT.search(line)
            if dotenv_match:
                value = dotenv_match.group("value")
                name = dotenv_match.group("name")
        if value and name and not is_placeholder(value):
            findings.append((line_number, name))
    return findings

def self_test() -> None:
    assert find_literals("src/test.ts", "process.env.INTASEND_SECRET_KEY = FAKE_INTASEND_KEY;") == []
    assert find_literals("src/test.ts", "process.env.INTASEND_SECRET_KEY = 'MY_TEST_ONLY_FAKE_KEY_123';") == []
    source_assignment = "const c = { " + "RESEND_API_KEY" + ": " + chr(39) + "actual-looking-key-12345" + chr(39) + " };"
    assert find_literals("src/app.ts", source_assignment) == [(1, "RESEND_API_KEY")]
    assert find_literals(".env.production", "INTASEND_SECRET_KEY=actual-looking-key-12345") == [(1, "INTASEND_SECRET_KEY")]
    assert find_literals(".env.example", "INTASEND_SECRET_KEY=actual-looking-key-12345") == []

def main() -> int:
    self_test()
    tracked = subprocess.check_output(["git", "ls-files", "-z"], text=True).split("\0")
    findings: list[tuple[str, int, str]] = []
    for path in filter(None, tracked):
        if path == ".env.example":
            continue
        try:
            content = Path(path).read_text(encoding="utf-8")
        except (UnicodeDecodeError, OSError):
            continue
        findings.extend((path, line, name) for line, name in find_literals(path, content))
    if findings:
        print("::error::Possible committed credential literal detected:")
        for path, line, name in findings:
            print(f"{path}:{line}: assigned literal for {name}")
        return 1
    print("Secret-guard self-tests passed.")
    print("No committed credential literals found for the known secret variables.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
