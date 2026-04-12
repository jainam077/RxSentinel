import torch
import torch.nn.functional as F
from torch_geometric.nn import SAGEConv
from torch_geometric.data import Data
import psycopg2
import psycopg2.extras
import numpy as np
import pickle
import os

DB = {
    "dbname": "rxsentinel",
    "user": "jainam",
    "host": "localhost",
    "port": "5432"
}

# ── 1. Load data from PostgreSQL ──────────────────────────
def load_graph_data():
    print("Connecting to database...")
    conn = psycopg2.connect(**DB)
    cur = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)

    # Load drugs
    print("Loading drugs...")
    cur.execute("""
        SELECT drug_id, molecular_weight, approval_status, type
        FROM Drug
        WHERE drug_id IS NOT NULL
        LIMIT 5000
    """)
    drugs = cur.fetchall()
    print(f"  Loaded {len(drugs)} drugs")

    # Load interactions
    print("Loading interactions...")
    cur.execute("""
        SELECT drug_id_1, drug_id_2, severity
        FROM Interaction
        WHERE drug_id_1 IN (SELECT drug_id FROM Drug LIMIT 5000)
          AND drug_id_2 IN (SELECT drug_id FROM Drug LIMIT 5000)
        LIMIT 50000
    """)
    interactions = cur.fetchall()
    print(f"  Loaded {len(interactions)} interactions")

    cur.close()
    conn.close()
    return drugs, interactions

# ── 2. Build node features ────────────────────────────────
def build_features(drugs):
    # Map drug_id to index
    drug_ids  = [d['drug_id'] for d in drugs]
    id_to_idx = {did: i for i, did in enumerate(drug_ids)}

    # Approval status encoding
    status_map = {
        'approved': 0, 'investigational': 1,
        'experimental': 2, 'illicit': 3,
        'withdrawn': 4
    }
    # Type encoding
    type_map = {
        'small molecule': 0, 'biotech': 1
    }

    features = []
    for d in drugs:
        mw     = float(d['molecular_weight']) if d['molecular_weight'] else 0.0
        mw     = min(mw / 1000.0, 1.0)  # normalize
        status = status_map.get(str(d['approval_status']).lower(), 2)
        dtype  = type_map.get(str(d['type']).lower(), 0)

        # One-hot encode status (5 classes)
        status_vec = [0.0] * 5
        status_vec[status] = 1.0

        # One-hot encode type (2 classes)
        type_vec = [0.0] * 2
        type_vec[dtype] = 1.0

        feat = [mw] + status_vec + type_vec  # 8 features total
        features.append(feat)

    return torch.tensor(features, dtype=torch.float), id_to_idx, drug_ids

# ── 3. Build edge index ───────────────────────────────────
def build_edges(interactions, id_to_idx):
    severity_map = {'major': 2, 'moderate': 1, 'minor': 0}
    
    edge_src, edge_dst, edge_labels = [], [], []

    for row in interactions:
        i1 = id_to_idx.get(row['drug_id_1'])
        i2 = id_to_idx.get(row['drug_id_2'])
        if i1 is None or i2 is None:
            continue
        edge_src.append(i1)
        edge_dst.append(i2)
        edge_src.append(i2)
        edge_dst.append(i1)
        label = severity_map.get(str(row['severity']).lower(), 0)
        edge_labels.append(label)
        edge_labels.append(label)

    edge_index = torch.tensor([edge_src, edge_dst], dtype=torch.long)
    return edge_index, edge_labels

# ── 4. GNN Model ──────────────────────────────────────────
class DrugGNN(torch.nn.Module):
    def __init__(self, in_channels, hidden_channels, out_channels):
        super().__init__()
        self.conv1 = SAGEConv(in_channels, hidden_channels)
        self.conv2 = SAGEConv(hidden_channels, hidden_channels)
        self.conv3 = SAGEConv(hidden_channels, out_channels)

    def forward(self, x, edge_index):
        x = self.conv1(x, edge_index)
        x = F.relu(x)
        x = F.dropout(x, p=0.3, training=self.training)
        x = self.conv2(x, edge_index)
        x = F.relu(x)
        x = self.conv3(x, edge_index)
        return x

class InteractionPredictor(torch.nn.Module):
    def __init__(self, embedding_dim):
        super().__init__()
        self.gnn = DrugGNN(8, 64, embedding_dim)
        # Binary: interacts or not
        self.classifier = torch.nn.Sequential(
            torch.nn.Linear(embedding_dim * 2, 64),
            torch.nn.ReLU(),
            torch.nn.Dropout(0.3),
            torch.nn.Linear(64, 32),
            torch.nn.ReLU(),
            torch.nn.Linear(32, 1),
        )

    def forward(self, x, edge_index, idx1, idx2):
        embeddings = self.gnn(x, edge_index)
        e1 = embeddings[idx1]
        e2 = embeddings[idx2]
        pair = torch.cat([e1, e2], dim=-1)
        return torch.sigmoid(self.classifier(pair))

# ── 5. Train ──────────────────────────────────────────────
def train():
    drugs, interactions = load_graph_data()
    x, id_to_idx, drug_ids = build_features(drugs)
    edge_index, _ = build_edges(interactions, id_to_idx)

    n = len(drugs)
    model = InteractionPredictor(embedding_dim=32)
    optimizer = torch.optim.Adam(model.parameters(), lr=0.001)
    criterion = torch.nn.BCELoss()

    # Positive pairs (known interactions)
    pos_pairs = []
    for row in interactions:
        i1 = id_to_idx.get(row['drug_id_1'])
        i2 = id_to_idx.get(row['drug_id_2'])
        if i1 is not None and i2 is not None:
            pos_pairs.append((i1, i2, 1.0))

    # Negative pairs (random non-interacting pairs)
    interaction_set = set(
        (id_to_idx[r['drug_id_1']], id_to_idx[r['drug_id_2']])
        for r in interactions
        if r['drug_id_1'] in id_to_idx and r['drug_id_2'] in id_to_idx
    )
    neg_pairs = []
    np.random.seed(42)
    while len(neg_pairs) < len(pos_pairs):
        i1 = np.random.randint(0, n)
        i2 = np.random.randint(0, n)
        if i1 != i2 and (i1, i2) not in interaction_set:
            neg_pairs.append((i1, i2, 0.0))

    all_pairs = pos_pairs + neg_pairs
    np.random.shuffle(all_pairs)

    print(f"\nTraining on {len(pos_pairs)} positive + {len(neg_pairs)} negative pairs")
    print("Starting training...\n")

    model.train()
    for epoch in range(1, 51):
        total_loss = 0
        batch_size = 512
        np.random.shuffle(all_pairs)

        for i in range(0, len(all_pairs), batch_size):
            batch = all_pairs[i:i+batch_size]
            idx1   = torch.tensor([p[0] for p in batch], dtype=torch.long)
            idx2   = torch.tensor([p[1] for p in batch], dtype=torch.long)
            labels = torch.tensor([p[2] for p in batch], dtype=torch.float).unsqueeze(1)

            optimizer.zero_grad()
            preds = model(x, edge_index, idx1, idx2)
            loss  = criterion(preds, labels)
            loss.backward()
            optimizer.step()
            total_loss += loss.item()

        if epoch % 10 == 0:
            print(f"  Epoch {epoch:3d} | Loss: {total_loss:.4f}")

    # ── Save model and metadata ───────────────────────────
    os.makedirs('saved_model', exist_ok=True)
    torch.save(model.state_dict(), 'saved_model/model.pt')

    metadata = {
        'id_to_idx': id_to_idx,
        'drug_ids':  drug_ids,
        'x':         x,
        'edge_index':edge_index,
    }
    with open('saved_model/metadata.pkl', 'wb') as f:
        pickle.dump(metadata, f)

    print("\nModel saved to saved_model/")
    return model, metadata

if __name__ == '__main__':
    train()