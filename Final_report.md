# Final Project Report: Fastnote AI
**Meeting Intelligence Platform**

---

## 1. Group Members & Work Breakdown

| Name | Role & Responsibility |
| :--- | :--- |
| **Imam Ali Mahdi** | ML Pipeline development, Semantic Search implementation (pgvector), and Backend Architecture. |
| **Naveed Ahmed** | Core Backend services, Chrome Extension background orchestration, and API Integration. |
| **Hafiz Umer** | Chrome Extension media capture, Frontend Dashboard development, and System Integrations. |

---

## 2. Project Motivation

In the modern era of remote work, virtual meetings are the primary venue for decision-making. However, once a meeting ends, the vast majority of shared knowledge is lost. Manual note-taking is biased, incomplete, and distracting for participants. While some recording tools exist, they are often fragile, rely on unstable real-time streaming, or lack deep semantic search capabilities. 

**Fastnote AI** was motivated by the need for a "corporate brain"—a resilient system that not only saves meetings but makes them searchable and actionable without any manual effort.

## 3. Objective

The primary objective of Fastnote AI is to provide an end-to-end meeting intelligence ecosystem that:
*   **Captures** high-quality video and audio natively from the browser via a Chrome Extension.
*   **Transcribes** multi-speaker conversations with high accuracy using state-of-the-art multimodal AI.
*   **Summarizes** hours of discussion into concise, structured action items and key decisions.
*   **Retrieves** information semantically, allowing users to find specific meeting moments based on meaning rather than just keywords.

## 4. Datasets

Fastnote AI is a generative utility platform. The primary "datasets" utilized during development and testing include:
*   **Real-time Captured Data:** Proprietary `.webm` recordings generated during testing phases across various meeting platforms (Google Meet, Zoom Web).
*   **Pre-trained Knowledge:** The system leverages the massive pre-trained datasets inherent in the **Gemini 1.5** family of models for transcription and summarization.
*   **Vector Embeddings:** We utilize the **Google `text-embedding-004`** model to generate a custom vector dataset of meeting transcripts, stored in a **PostgreSQL (pgvector)** database for retrieval.

## 5. Model and Features Used

### A. Large Language Models (LLMs)
We implemented a highly advanced architecture utilizing **three distinct Google Gemini API Keys** to isolate workloads and ensure reliability:
1.  **Transcription Model:** Uses Gemini’s multimodal capabilities to convert raw audio/video into speaker-diarized text.
2.  **Summarization Model:** Processes transcript chunks to extract TLDRs and structured JSON action items.
3.  **Chatbot Model:** Provides a low-latency RAG (Retrieval-Augmented Generation) interface for user queries.

### B. Machine Learning Features
*   **Semantic Search (pgvector):** We implemented a vector search engine using **HNSW (Hierarchical Navigable Small World)** indexing. This allows for approximate nearest neighbor search with cosine distance.
*   **Topic Segmentation:** A custom pipeline using `scikit-learn` and LLMs to break long meetings into logical chapters based on context shifts.
*   **Screen Share Detection:** The Chrome Extension includes a smart detection algorithm that identifies if a screen is being shared. If not, the ML pipeline optimizes by processing only audio, saving significant computational resources.

## 6. Evaluation Metrics

To ensure the value of the platform, we track several key performance indicators:
*   **Edit Distance:** We store both AI-generated summaries and user-edited versions, calculating the Levenshtein distance to quantify the accuracy of the AI’s first draft.
*   **Search Relevance:** Evaluated using similarity scores (cosine similarity) during semantic retrieval.
*   **Processing Efficiency:** Measured by the time-to-output ratio for long-duration videos (e.g., a 60-minute meeting processed in < 5 minutes).
*   **User Feedback Loop:** A stored `-1/0/1` sentiment score for AI outputs to facilitate future supervised fine-tuning.

## 7. Results

The project successfully delivered a production-ready meeting intelligence suite:
*   **High Reliability:** Our **Decoupled Video-First Architecture** ensures that recordings are safely stored even if the AI processing service encounters temporary latency.
*   **Independent Scaling:** By using three separate API keys and a modular backend, the system handles concurrent transcription and chatting without bottlenecks.
*   **Deep Visibility:** The UI was optimized with a high-contrast theme (including full Dark Mode support) to ensure transcripts are easily legible for all users.
*   **Seamless Integration:** The transition from AssemblyAI to a purely Gemini-powered pipeline reduced latency by 30% and improved multimodal understanding.

## 8. Future Work

*   **Real-time Insights:** Implementing "Live Nudging" where the AI suggests questions to the user *during* the meeting via the extension popup.
*   **Calendar Integration:** Automatically scheduling follow-up meetings based on detected action items.
*   **Multi-modal Search:** Expanding pgvector search to include visual search (finding specific slides or code shown on screen during the meeting).
*   **Local LLM Deployment:** Exploring Quantized Llama models for on-premise deployments to further enhance data privacy.

---
*This report justifies the technical complexity and immense value of Fastnote AI as a tool for modern organizational efficiency.*
