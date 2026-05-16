import json
import joblib
from pathlib import Path

model_data = joblib.load("ml/model.pkl")
pivot = model_data["pivot"]

metrics = {
    "n_users": int(pivot.shape[0]),
    "n_books": int(pivot.shape[1]),
    "model_ready": model_data["model"] is not None
}

Path("ml/metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
print("Évaluation terminée")
