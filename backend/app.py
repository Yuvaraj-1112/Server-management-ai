from flask import Flask, jsonify
import json
import os
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

@app.route("/data", methods=["GET"])
def get_data():
    if not os.path.exists("prediction_output.json"):
        return jsonify({"error": "Run ai_ml_prediction.py first!"}), 404
    with open("prediction_output.json", "r") as f:
        data = json.load(f)
    return jsonify(data)

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
