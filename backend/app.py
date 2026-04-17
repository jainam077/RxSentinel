from flask import Flask, jsonify, request
from flask_cors import CORS
import psycopg2
import psycopg2.extras
import os

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})

def get_db():
    database_url = os.environ.get('DATABASE_URL')
    if database_url:
        conn = psycopg2.connect(database_url, sslmode='require')
    else:
        conn = psycopg2.connect(
            dbname="rxsentinel",
            user="jainam",
            host="localhost",
            port="5432"
        )
    return conn

# Load GNN model
MODEL_LOADED = False
model = None
metadata = None

try:
    import torch
    import pickle
    from gnn_model import InteractionPredictor
    with open('saved_model/metadata.pkl', 'rb') as f:
        metadata = pickle.load(f)
    model = InteractionPredictor(embedding_dim=32)
    model.load_state_dict(torch.load('saved_model/model.pt', map_location='cpu'))
    model.eval()
    MODEL_LOADED = True
    print("GNN model loaded successfully.")
except Exception as e:
    MODEL_LOADED = False
    print(f"Model not loaded: {e}")

@app.route('/api/health', methods=['GET'])
def health():
    try:
        conn = get_db()
        conn.close()
        return jsonify({"status": "RxSentinel backend is running and database is connected!"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/drugs', methods=['GET'])
def get_drugs():
    try:
        conn = get_db()
        cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
        search = request.args.get('search', '')
        cur.execute("""
            SELECT * FROM Drug
            WHERE name ILIKE %s OR drug_id ILIKE %s
            ORDER BY
                CASE WHEN LOWER(name) = LOWER(%s) THEN 0
                     WHEN LOWER(name) ILIKE LOWER(%s) THEN 1
                     ELSE 2 END,
                name
            LIMIT 100
        """, (f'%{search}%', f'%{search}%', search, f'{search}%'))
        drugs = cur.fetchall()
        cur.close()
        conn.close()
        return jsonify(list(drugs))
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/drugs/<drug_id>', methods=['GET'])
def get_drug(drug_id):
    try:
        conn = get_db()
        cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
        cur.execute("SELECT * FROM Drug WHERE drug_id = %s", (drug_id,))
        drug = cur.fetchone()
        cur.close()
        conn.close()
        if drug is None:
            return jsonify({"error": "Drug not found"}), 404
        return jsonify(dict(drug))
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/drugs', methods=['POST'])
def insert_drug():
    try:
        data = request.get_json()
        conn = get_db()
        cur = conn.cursor()
        cur.execute("""
            INSERT INTO Drug (drug_id, name, type, description,
                              molecular_weight, approval_status, half_life, toxicity)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            data['drug_id'], data['name'], data.get('type'),
            data.get('description'), data.get('molecular_weight'),
            data.get('approval_status'), data.get('half_life'), data.get('toxicity')
        ))
        conn.commit()
        cur.close()
        conn.close()
        return jsonify({"message": "Drug inserted successfully"}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/drugs/<drug_id>', methods=['PUT'])
def update_drug(drug_id):
    try:
        data = request.get_json()
        conn = get_db()
        cur = conn.cursor()
        cur.execute("""
            UPDATE Drug SET name=%s, type=%s, approval_status=%s
            WHERE drug_id=%s
        """, (data['name'], data.get('type'), data.get('approval_status'), drug_id))
        conn.commit()
        cur.close()
        conn.close()
        return jsonify({"message": "Drug updated successfully"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/drugs/<drug_id>', methods=['DELETE'])
def delete_drug(drug_id):
    try:
        conn = get_db()
        cur = conn.cursor()
        cur.execute("DELETE FROM Drug WHERE drug_id = %s", (drug_id,))
        conn.commit()
        cur.close()
        conn.close()
        return jsonify({"message": "Drug deleted successfully"})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/interactions/<drug_id>', methods=['GET'])
def get_interactions(drug_id):
    try:
        conn = get_db()
        cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
        cur.execute("""
            SELECT i.interaction_id, i.severity, i.description,
                   d1.name as drug1_name, d2.name as drug2_name
            FROM Interaction i
            JOIN Drug d1 ON i.drug_id_1 = d1.drug_id
            JOIN Drug d2 ON i.drug_id_2 = d2.drug_id
            WHERE i.drug_id_1 = %s OR i.drug_id_2 = %s
        """, (drug_id, drug_id))
        results = cur.fetchall()
        cur.close()
        conn.close()
        return jsonify(list(results))
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/stats', methods=['GET'])
def get_stats():
    try:
        conn = get_db()
        cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
        cur.execute("""
            SELECT approval_status, COUNT(*) as count
            FROM Drug
            GROUP BY approval_status
            ORDER BY count DESC
        """)
        results = cur.fetchall()
        cur.close()
        conn.close()
        return jsonify(list(results))
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/predict', methods=['POST'])
def predict():
    if not MODEL_LOADED:
        return jsonify({"error": "Model not loaded on server"}), 500
    try:
        import torch
        data      = request.get_json()
        drug_id_1 = data['drug_id_1']
        drug_id_2 = data['drug_id_2']
        id_to_idx  = metadata['id_to_idx']
        x          = metadata['x']
        edge_index = metadata['edge_index']
        if drug_id_1 not in id_to_idx:
            return jsonify({"error": f"{drug_id_1} not in model graph"}), 404
        if drug_id_2 not in id_to_idx:
            return jsonify({"error": f"{drug_id_2} not in model graph"}), 404
        idx1 = torch.tensor([id_to_idx[drug_id_1]], dtype=torch.long)
        idx2 = torch.tensor([id_to_idx[drug_id_2]], dtype=torch.long)
        with torch.no_grad():
            prob = model(x, edge_index, idx1, idx2).item()
        risk = "High" if prob >= 0.7 else "Moderate" if prob >= 0.4 else "Low"
        return jsonify({
            "drug_id_1":   drug_id_1,
            "drug_id_2":   drug_id_2,
            "probability": round(prob, 4),
            "risk_level":  risk,
            "percentage":  f"{round(prob * 100, 1)}%"
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 7860))
    app.run(debug=False, host='0.0.0.0', port=port)