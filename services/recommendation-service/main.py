from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sklearn.neighbors import NearestNeighbors
import pandas as pd
import requests
import os

app = FastAPI(title="recommendation-service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

LOAN_SERVICE_URL = os.getenv("LOAN_SERVICE_URL", "http://loan-service:3003")
BOOK_SERVICE_URL = os.getenv("BOOK_SERVICE_URL", "http://book-service:3001")

trained_data = {
    "matrix": None,
    "users": [],
    "books": [],
    "model": None,
    "loans_df": pd.DataFrame(),
    "books_df": pd.DataFrame()
}

def load_data():
    loans = requests.get(f"{LOAN_SERVICE_URL}/loans", timeout=10).json()
    books = requests.get(f"{BOOK_SERVICE_URL}/books", timeout=10).json()
    loans_df = pd.DataFrame(loans)
    books_df = pd.DataFrame(books)
    return loans_df, books_df

def train_model():
    loans_df, books_df = load_data()
    if loans_df.empty or books_df.empty:
        trained_data["loans_df"] = loans_df
        trained_data["books_df"] = books_df
        trained_data["matrix"] = None
        trained_data["model"] = None
        return {"status": "fallback", "message": "Not enough data"}

    borrowed = loans_df[loans_df["status"].isin(["borrowed", "returned", "late"])].copy()
    if borrowed.empty:
        trained_data["loans_df"] = loans_df
        trained_data["books_df"] = books_df
        trained_data["matrix"] = None
        trained_data["model"] = None
        return {"status": "fallback", "message": "No valid loans"}

    borrowed["value"] = 1
    pivot = borrowed.pivot_table(index="user_id", columns="book_id", values="value", fill_value=0)

    if pivot.shape[0] < 2 or pivot.shape[1] < 2:
        trained_data["loans_df"] = loans_df
        trained_data["books_df"] = books_df
        trained_data["matrix"] = pivot
        trained_data["model"] = None
        trained_data["users"] = list(pivot.index)
        trained_data["books"] = list(pivot.columns)
        return {"status": "fallback", "message": "Not enough users/books for KNN"}

    model = NearestNeighbors(metric="cosine", algorithm="brute", n_neighbors=min(3, len(pivot)))
    model.fit(pivot)

    trained_data["matrix"] = pivot
    trained_data["users"] = list(pivot.index)
    trained_data["books"] = list(pivot.columns)
    trained_data["model"] = model
    trained_data["loans_df"] = loans_df
    trained_data["books_df"] = books_df

    return {"status": "trained", "users": pivot.shape[0], "books": pivot.shape[1]}

@app.on_event("startup")
def startup_event():
    try:
        train_model()
    except Exception:
        pass

@app.get("/health")
def health():
    return {"service": "recommendation-service", "status": "ok"}

@app.post("/train")
def train():
    return train_model()

@app.get("/recommendations/{user_id}")
def recommendations(user_id: int, limit: int = 5):
    try:
        if trained_data["books_df"].empty:
            train_model()

        books_df = trained_data["books_df"]
        loans_df = trained_data["loans_df"]

        if books_df.empty:
            return {"user_id": user_id, "recommendations": []}

        user_loans = loans_df[loans_df["user_id"] == user_id]["book_id"].tolist() if not loans_df.empty else []

        if trained_data["model"] is not None and user_id in trained_data["matrix"].index:
            pivot = trained_data["matrix"]
            user_vector = pivot.loc[[user_id]]
            distances, indices = trained_data["model"].kneighbors(user_vector)

            neighbor_ids = [pivot.index[i] for i in indices[0] if pivot.index[i] != user_id]
            neighbor_loans = loans_df[loans_df["user_id"].isin(neighbor_ids)]["book_id"].value_counts()

            rec_ids = [bid for bid in neighbor_loans.index if bid not in user_loans][:limit]
        else:
            popular = loans_df["book_id"].value_counts() if not loans_df.empty else pd.Series(dtype="int64")
            rec_ids = [bid for bid in popular.index if bid not in user_loans][:limit]

            if not rec_ids:
                rec_ids = books_df["id"].tolist()[:limit]

        rec_books = books_df[books_df["id"].isin(rec_ids)].to_dict(orient="records")
        return {"user_id": user_id, "recommendations": rec_books}
    except Exception as e:
        return {"user_id": user_id, "recommendations": [], "error": str(e)}
