import json
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, roc_auc_score, confusion_matrix
 
rng = np.random.default_rng(42)
N = 5000
 
# 1) Simulate vendors -------------------------------------------------------
ratio = np.clip(rng.normal(0.35, 0.18, N), 0.05, 1.2)            # weekly installment / weekly profit
late_count = rng.binomial(5, np.clip(ratio * 0.5, 0, 0.9))        # late payments among last 5
avg_late_days = np.where(late_count > 0, rng.gamma(2, 1.5, N), 0) # average days late
sales_trend = np.clip(rng.normal(0, 0.2, N), -0.8, 0.8)           # -0.3 = sales fell 30%
sales_cv = np.clip(rng.normal(0.35, 0.15, N), 0.05, 1.0)          # day-to-day variability
active_loans = rng.integers(1, 4, N)                              # 1 to 3
 
# 2) Hidden "business rules" that decide who misses the next payment ---------
z = (-3.8 + 4.0 * ratio + 0.55 * late_count + 0.08 * avg_late_days
     - 2.0 * sales_trend + 1.5 * sales_cv + 0.3 * (active_loans - 1))
p_miss = 1 / (1 + np.exp(-z))
y = rng.binomial(1, p_miss)                                       # 1 = missed next payment
 
FEATURES = ["ratio", "late_count", "avg_late_days", "sales_trend", "sales_cv", "active_loans"]
X = np.column_stack([ratio, late_count, avg_late_days, sales_trend, sales_cv, active_loans])
 
# 3) Train / test ----------------------------------------------------------
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
scaler = StandardScaler().fit(X_tr)
model = LogisticRegression(max_iter=1000).fit(scaler.transform(X_tr), y_tr)
 
prob = model.predict_proba(scaler.transform(X_te))[:, 1]
pred = (prob >= 0.5).astype(int)
print("Rows:", N, "| share who missed a payment:", round(y.mean(), 3))
print("Accuracy:", round(accuracy_score(y_te, pred), 3))
print("ROC-AUC :", round(roc_auc_score(y_te, prob), 3))
print("Confusion matrix [[TN FP],[FN TP]]:\n", confusion_matrix(y_te, pred))
for n, c in zip(FEATURES, model.coef_[0]):
    print(f"  {n:14s} coef = {c:+.3f}")
 
# 4) Export for the Node.js backend ----------------------------------------
json.dump({
    "features": FEATURES,
    "mean": scaler.mean_.tolist(),
    "scale": scaler.scale_.tolist(),
    "coef": model.coef_[0].tolist(),
    "intercept": float(model.intercept_[0]),
}, open("risk_model.json", "w"), indent=2)
print("Saved risk_model.json")
 