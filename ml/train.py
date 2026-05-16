import pandas as pd
import joblib
from sklearn.neighbors import NearestNeighbors
from pathlib import Path

input_path = Path("ml/data/processed_loans.csv")
model_path = Path("ml/model.pkl")

df = pd.read_csv(input_path)
pivot = df.pivot_table(index="user_id", columns="book_id", values="value", fill_value=0)

if pivot.shape[0] >= 2 and pivot.shape[1] >= 2:
    model = NearestNeighbors(metric="cosine", algorithm="brute", n_neighbors=min(3, len(pivot)))
    model.fit(pivot)
    joblib.dump({"model": model, "pivot": pivot}, model_path)
    print("Modèle entraîné")
else:
    joblib.dump({"model": None, "pivot": pivot}, model_path)
    print("Données insuffisantes, modèle fallback sauvegardé")
