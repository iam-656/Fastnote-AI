import os
import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

MODEL_PATH = os.path.join(os.path.dirname(__file__), "model.joblib")

# Dummy data just to bootstrap the model if it doesn't exist
DUMMY_DATA = [
    {"text": "I will send you the report by tomorrow.", "label": 1},
    {"text": "Please schedule a meeting for next week.", "label": 1},
    {"text": "John is going to fix the bug.", "label": 1},
    {"text": "Can you review my pull request?", "label": 1},
    {"text": "Let's follow up on this later.", "label": 1},
    {"text": "The weather is really nice today.", "label": 0},
    {"text": "I think the project went well.", "label": 0},
    {"text": "Thank you everyone for joining.", "label": 0},
    {"text": "That's a good point.", "label": 0},
    {"text": "We discussed the architecture in the last session.", "label": 0},
]

class ActionItemModel:
    def __init__(self):
        self.pipeline = None

    def train_model(self, data: list[dict]):
        texts = [item["text"] for item in data]
        labels = [item["label"] for item in data]

        self.pipeline = Pipeline([
            ('tfidf', TfidfVectorizer(stop_words='english', max_features=1000)),
            ('clf', LogisticRegression(random_state=42))
        ])

        self.pipeline.fit(texts, labels)
        print(f"[ML] Model trained on {len(data)} samples.")

    def save_model(self):
        if self.pipeline:
            joblib.dump(self.pipeline, MODEL_PATH)
            print(f"[ML] Model saved to {MODEL_PATH}.")

    def load_model(self):
        if os.path.exists(MODEL_PATH):
            self.pipeline = joblib.load(MODEL_PATH)
            print(f"[ML] Model loaded from {MODEL_PATH}.")
        else:
            print("[ML] Model not found. Training on dummy data...")
            self.train_model(DUMMY_DATA)
            self.save_model()

    def predict(self, text: str) -> dict:
        if not self.pipeline:
            self.load_model()
            
        # predict_proba returns [[prob_0, prob_1]]
        probs = self.pipeline.predict_proba([text])[0]
        prob_action = probs[1]
        
        is_action_item = bool(prob_action >= 0.5)
        
        return {
            "is_action_item": is_action_item,
            "confidence": round(float(prob_action), 4)
        }

action_item_model = ActionItemModel()
# Initialize on startup
action_item_model.load_model()
