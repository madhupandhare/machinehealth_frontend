"""
cloud/api/app.py
-----------------
Flask application factory.
In production: Nginx serves React and proxies /api/* here.
In development: Flask serves the React build directly for non-API routes.
"""
import logging
import os
import sys
sys.path.insert(0, ".")

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

from flask import Flask, send_from_directory, jsonify
from cloud.api.routes import api_bp

# Path to the React production build
REACT_BUILD = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "../../dashboard/react_build"
)


def create_app() -> Flask:
    app = Flask(__name__, static_folder=None)
    app.config["JSON_SORT_KEYS"] = False

    # ── API blueprint (/api/*)  ───────────────────────────────────────
    app.register_blueprint(api_bp)

    # ── Serve React build (development fallback) ──────────────────────
    # In production, Nginx handles this. In dev (no Nginx), Flask does it.
    if os.path.isdir(REACT_BUILD):
        @app.route("/", defaults={"path": ""})
        @app.route("/<path:path>")
        def serve_react(path):
            # Don't interfere with /api/* (handled by blueprint)
            if path.startswith("api/"):
                return jsonify({"error": "not found"}), 404
            # Serve the file if it exists
            full_path = os.path.join(REACT_BUILD, path)
            if path and os.path.isfile(full_path):
                return send_from_directory(REACT_BUILD, path)
            # Fall back to index.html for React Router
            return send_from_directory(REACT_BUILD, "index.html")
    else:
        @app.route("/")
        def index():
            return jsonify({
                "message": "IMHM API is running. React build not found.",
                "hint": "Run 'npm run build' in imhm-frontend/ and copy build/ to dashboard/react_build/",
                "api": "/api/machines"
            })

    return app


if __name__ == "__main__":
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
    )
    port = int(os.environ.get("FLASK_PORT", 5000))
    app  = create_app()
    app.run(host="0.0.0.0", port=port, debug=False, threaded=True)
