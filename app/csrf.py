from hmac import compare_digest
from secrets import token_urlsafe

from flask import abort, request, session


def command_csrf_token():
    if "command_csrf_token" not in session:
        session["command_csrf_token"] = token_urlsafe(32)
    return session["command_csrf_token"]


def require_command_csrf():
    expected = session.get("command_csrf_token")
    submitted = request.form.get("csrf_token", "")
    if not expected or not compare_digest(expected.encode(), submitted.encode()):
        abort(400, description="Invalid form token.")
