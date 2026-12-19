"""Train on the scikit-learn digits corpus. Only coefficients and evaluation data leave Python."""
import json
from pathlib import Path
import numpy as np
from sklearn.datasets import load_digits
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix
from sklearn.model_selection import train_test_split

x, y = load_digits(return_X_y=True)
train, test, labels, target = train_test_split(
    x / 16, y, random_state=42, stratify=y, test_size=0.2
)
model = LogisticRegression(max_iter=1000).fit(train, labels)
weights = model.coef_.round(6)
bias = model.intercept_.round(6)
pred = (test @ weights.T + bias).argmax(axis=1)
examples = [test[target == i][0].tolist() for i in range(10)]
data = dict(weights=weights.tolist(), bias=bias.tolist(), samples=examples,
            matrix=confusion_matrix(target, pred).tolist(), correct=int(sum(pred == target)),
            count=len(test), train=len(train))
Path(__file__).with_name("model.json").write_text(json.dumps(data))
print(data['correct'],data['count'])
