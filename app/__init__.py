"""
App factory. This wires up Flask, the database, and login management.
You shouldn't need to change this file.
"""

import os
from time import time

from flask import Flask, flash, redirect, request, session, url_for
from flask_login import LoginManager, current_user, logout_user

from app.models import db, bcrypt, User


def create_app():
    app = Flask(__name__)

    app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "dev-key-change-me")
    app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get(
        "DATABASE_URL", "sqlite:///astrolink.db"
    )
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    db.init_app(app)
    bcrypt.init_app(app)

    login_manager = LoginManager()
    login_manager.login_view = "auth.login"
    login_manager.login_message = None
    login_manager.init_app(app)

    @login_manager.user_loader
    def load_user(user_id):
        user = db.session.get(User, int(user_id))
        if user is None:
            session.clear()
            return None

        # If the user get kick out, we want to make sure they can't use their old session to access the app.
        if user.employment_status == "left":
            session.clear()  # Clear the session to log the user out
            flash("Your account has been deactivated. Please contact an administrator to reactivate it.", "danger")
            return None
        if session.get("session_version") != user.session_version:
            session.clear()
            record_audit_event(
                event_type="logout",
                outcome="success",
                actor_user_id=user.id,
                reason_code="session_expired",
            )
            flash("Your session has expired. Please log in again.", "danger")
            return None
        
        return user

    # Auth routes (login, register, logout) — provided for you
    from app.auth import auth_bp, record_audit_event
    app.register_blueprint(auth_bp)

    # Your routes go here — register new blueprints below
    # Example:
    #   from app.your_feature import your_bp
    #   app.register_blueprint(your_bp)

    from app.commands import commands_bp
    app.register_blueprint(commands_bp)

    with app.app_context():
        db.create_all()

    @app.before_request
    def enforce_idle_timeout():
        if request.endpoint == "static" or not current_user.is_authenticated:
            return

        now = int(time())
        last_activity = session.get("last_activity", now)
        if now - last_activity >= 60 * 60:
            user_id = current_user.id
            logout_user()
            session.clear()
            record_audit_event(
                event_type="logout",
                outcome="success",
                actor_user_id=user_id,
                reason_code="session_expired",
            )
            flash("You were logged out due to inactivity.", "info")
            return redirect(url_for("auth.login"))

        session["last_activity"] = now

    return app
