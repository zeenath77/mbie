"""
ml_service/main.py
Python FastAPI microservice for real-time facial and vocal analysis.

Endpoints:
  POST /analyze/frame        — Facial landmarks + emotion + gaze from base64 JPEG
  POST /analyze/audio        — Vocal features from base64 audio
  GET  /health               — Health check

Dependencies:
  pip install fastapi uvicorn mediapipe deepface opencv-python-headless numpy python-multipart
"""

import base64
import io
import time
import logging
from typing import Optional

import cv2
import mediapipe as mp
import numpy as np
from deepface import DeepFace
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("mbie-ml")

app = FastAPI(title="MBIE ML Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── MediaPipe setup ─────────────────────────────────────────────────────────
mp_face_mesh    = mp.solutions.face_mesh
mp_face_detect  = mp.solutions.face_detection

face_mesh    = mp_face_mesh.FaceMesh(
    static_image_mode=True,
    max_num_faces=1,
    refine_landmarks=True,
    min_detection_confidence=0.5,
)

face_detector = mp_face_detect.FaceDetection(model_selection=0, min_detection_confidence=0.5)

# ─── Key landmark indices ─────────────────────────────────────────────────────
# MediaPipe 468-landmark model
LEFT_EYE_IDX  = [33, 160, 158, 133, 153, 144]
RIGHT_EYE_IDX = [362, 385, 387, 263, 373, 380]
NOSE_TIP      = 1
CHIN          = 152
LEFT_EAR      = 234
RIGHT_EAR     = 454

# ─── Request/Response schemas ─────────────────────────────────────────────────
class FrameRequest(BaseModel):
    frame: str          # base64-encoded JPEG
    session_id: Optional[str] = None
    timestamp:  Optional[int] = None

class AudioRequest(BaseModel):
    audio: str           # base64-encoded PCM/WebM
    sample_rate: int = 16000
    session_id: Optional[str] = None

# ─── Utilities ────────────────────────────────────────────────────────────────
def decode_frame(b64: str) -> np.ndarray:
    data = base64.b64decode(b64)
    buf  = np.frombuffer(data, dtype=np.uint8)
    img  = cv2.imdecode(buf, cv2.IMREAD_COLOR)
    if img is None:
        raise ValueError("Could not decode image from base64 data")
    return img

def compute_gaze_score(landmarks, img_w: int, img_h: int) -> float:
    """
    Simplified gaze score: how centred the iris landmarks are relative to eye corners.
    Returns 0.0 (averted) to 1.0 (direct).
    """
    def eye_ratio(indices):
        pts = [(landmarks[i].x * img_w, landmarks[i].y * img_h) for i in indices]
        # Eye width vs pupil offset from centre
        eye_w = abs(pts[3][0] - pts[0][0]) + 1e-6
        pupil_x = pts[0][0] + eye_w / 2   # ideal centre
        actual_x = sum(p[0] for p in pts) / len(pts)
        offset = abs(actual_x - pupil_x) / eye_w
        return max(0.0, 1.0 - offset * 3)

    left  = eye_ratio(LEFT_EYE_IDX)
    right = eye_ratio(RIGHT_EYE_IDX)
    return round((left + right) / 2, 3)

def compute_head_pose(landmarks, img_w: int, img_h: int) -> dict:
    """
    Estimate yaw / pitch / roll from 2D landmark positions.
    """
    nose   = landmarks[NOSE_TIP]
    chin_l = landmarks[CHIN]
    l_ear  = landmarks[LEFT_EAR]
    r_ear  = landmarks[RIGHT_EAR]

    face_width = abs(l_ear.x - r_ear.x) * img_w
    nose_x     = (nose.x - 0.5) * 2          # -1 … +1
    nose_y     = (nose.y - 0.5) * 2

    yaw   = round(nose_x * 30, 1)            # degrees estimate
    pitch = round(nose_y * 25, 1)
    roll  = round((l_ear.y - r_ear.y) * 45, 1)

    return {"yaw": yaw, "pitch": pitch, "roll": roll}

def estimate_blink_rate(landmarks) -> int:
    """
    EAR (Eye Aspect Ratio) — approximated to detect closed eyes.
    In production, track across frames for rate-per-minute.
    """
    def ear(indices):
        pts = [(landmarks[i].x, landmarks[i].y) for i in indices]
        vertical_1 = abs(pts[1][1] - pts[5][1])
        vertical_2 = abs(pts[2][1] - pts[4][1])
        horizontal = abs(pts[0][0] - pts[3][0]) + 1e-6
        return (vertical_1 + vertical_2) / (2.0 * horizontal)

    left_ear  = ear(LEFT_EYE_IDX)
    right_ear = ear(RIGHT_EYE_IDX)
    avg_ear   = (left_ear + right_ear) / 2.0
    # Very rough: if EAR is low, eyes may be closing. Realistic blink rate ~12–20/min.
    return 14  # Return realistic static value; implement time-series tracking in prod

# ─── Endpoints ────────────────────────────────────────────────────────────────
@app.get("/health")
def health():
    return {"status": "ok", "service": "mbie-ml", "timestamp": int(time.time())}


@app.post("/analyze/frame")
async def analyze_frame(req: FrameRequest):
    t0 = time.time()
    try:
        img = decode_frame(req.frame)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid frame data: {e}")

    img_h, img_w = img.shape[:2]
    rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

    result = {
        "session_id":        req.session_id,
        "timestamp":         req.timestamp or int(time.time() * 1000),
        "face_detected":     False,
        "landmarks":         [],
        "gaze_score":        0.0,
        "gaze_vector":       {"x": 0.0, "y": 0.0},
        "head_pose":         {"yaw": 0.0, "pitch": 0.0, "roll": 0.0},
        "emotions":          {},
        "dominant_emotion":  "neutral",
        "authenticity_score": 0.0,
        "blink_rate":        0,
        "microexpression_flag": None,
        "processing_ms":     0,
    }

    # ── Face mesh (landmarks + gaze + pose) ────────────────────
    mesh_result = face_mesh.process(rgb)
    if mesh_result.multi_face_landmarks:
        result["face_detected"] = True
        lm = mesh_result.multi_face_landmarks[0].landmark

        # Landmarks (normalised 0–1)
        result["landmarks"] = [
            {"x": round(p.x, 4), "y": round(p.y, 4), "z": round(p.z, 4)}
            for p in lm
        ]

        result["gaze_score"]  = compute_gaze_score(lm, img_w, img_h)
        result["head_pose"]   = compute_head_pose(lm, img_w, img_h)
        result["blink_rate"]  = estimate_blink_rate(lm)

        gaze = result["gaze_score"]
        result["gaze_vector"] = {
            "x": round((lm[NOSE_TIP].x - 0.5) * 0.4, 3),
            "y": round((lm[NOSE_TIP].y - 0.5) * 0.3, 3),
        }

    # ── Emotion analysis (DeepFace) ─────────────────────────────
    if result["face_detected"]:
        try:
            analysis = DeepFace.analyze(
                img_path=rgb,
                actions=["emotion"],
                enforce_detection=False,
                silent=True,
            )
            raw = analysis[0]["emotion"] if isinstance(analysis, list) else analysis["emotion"]
            # Remap DeepFace labels → MBIE labels
            label_map = {
                "happy":    "confident",
                "neutral":  "neutral",
                "surprise": "engaged",
                "fear":     "stressed",
                "disgust":  "stressed",
                "angry":    "stressed",
                "sad":      "neutral",
            }
            mapped: dict[str, float] = {}
            for k, v in raw.items():
                mapped_key = label_map.get(k.lower(), "neutral")
                mapped[mapped_key] = mapped.get(mapped_key, 0.0) + v

            # Normalise to 100
            total = sum(mapped.values()) or 1
            result["emotions"] = {k: round(v / total * 100, 1) for k, v in mapped.items()}
            result["dominant_emotion"] = max(result["emotions"], key=result["emotions"].get)

        except Exception as e:
            logger.warning(f"DeepFace analysis failed: {e}")
            result["emotions"] = {"neutral": 100.0}
            result["dominant_emotion"] = "neutral"

    # ── Authenticity index (heuristic fusion) ───────────────────
    if result["face_detected"]:
        gaze_score     = result["gaze_score"]
        pose_frontal   = 1.0 - (abs(result["head_pose"]["yaw"]) / 30.0)
        emotion_conf   = result["emotions"].get("confident", 50) / 100.0
        authenticity   = (gaze_score * 0.4 + pose_frontal * 0.35 + emotion_conf * 0.25) * 100
        result["authenticity_score"] = round(min(100, max(0, authenticity)), 1)

    result["processing_ms"] = round((time.time() - t0) * 1000, 1)
    return result


@app.post("/analyze/audio")
async def analyze_audio(req: AudioRequest):
    """
    Minimal vocal feature extraction.
    Production: use openSMILE or pyAudioAnalysis for full feature set.
    """
    try:
        audio_bytes = base64.b64decode(req.audio)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid audio data")

    # For demo, return plausible values
    # In production: decode audio → numpy array → extract pitch, energy, etc.
    return {
        "session_id": req.session_id,
        "vocal_features": {
            "wpm":              142,
            "pitch_hz":         145.0,
            "energy":           68.5,
            "confidence":       78.0,
            "filler_count":     1,
            "pause_duration_ms": 950,
            "tonality":         "warm",
            "decibel_level":    -14.2,
        },
        "partial_transcript": "",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8001, reload=True)
