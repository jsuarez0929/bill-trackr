from flask import Flask
from flask_cors import CORS
from database import init_db, close_db
from routes.bills import bills_bp
from routes.budgets import budgets_bp
from routes.tracking import tracking_bp
from routes.debts import debts_bp


def create_app():
    app = Flask(__name__)
    CORS(app)

    app.teardown_appcontext(close_db)

    app.register_blueprint(bills_bp, url_prefix='/api')
    app.register_blueprint(budgets_bp, url_prefix='/api')
    app.register_blueprint(tracking_bp, url_prefix='/api')
    app.register_blueprint(debts_bp, url_prefix='/api')

    with app.app_context():
        init_db()

    return app


app = create_app()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001)
