import pandas as pd
from pathlib import Path

input_path = Path("ml/data/loans.csv")
output_path = Path("ml/data/processed_loans.csv")

df = pd.read_csv(input_path)
df = df[df["status"].isin(["borrowed", "returned", "late"])].copy()
df["value"] = 1
output_path.parent.mkdir(parents=True, exist_ok=True)
df.to_csv(output_path, index=False)
print("Preprocess terminé")
