import math
import re
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Optional

app = FastAPI(title="SkillBridge India AI Service", version="1.0.0")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Request Models
class VerificationRequest(BaseModel):
  skill_category: str
  pitch_text: str
  quiz_score: float

class WorkerData(BaseModel):
  id: str
  name: str
  skills: List[str]
  experience: float
  rate: float
  rating: float
  verified: bool
  verificationTier: str
  bio: str
  address: str
  lat: float
  lng: float
  language: str

class MatchingRequest(BaseModel):
  query: str
  customer_location: str
  language: str
  workers: List[WorkerData]

class TranslationRequest(BaseModel):
  audio_text: str
  source_lang: str

# Technical Skill Keyword Dictionary for verification NLP
TECH_KEYWORDS = {
  "plumber": ["leak", "pipe", "clog", "drain", "faucet", "tap", "sink", "toilet", "connector", "joint", "pressure", "valve", "copper", "pvc", "threading"],
  "electrician": ["wiring", "circuit", "voltage", "amperage", "fuse", "breaker", "multimeter", "grounding", "short", "switch", "socket", "inverter", "light", "mcb", "phase"],
  "carpenter": ["wood", "plywood", "hinge", "saw", "drill", "screw", "joint", "door", "window", "cabinet", "polish", "furniture", "glue", "frame", "veneer"],
  "tutor": ["teach", "lesson", "math", "science", "english", "grade", "curriculum", "exam", "syllabus", "student", "homework", "concept", "study", "learning"],
  "technician": ["appliance", "compressor", "refrigerator", "washing machine", "repair", "maintenance", "ac", "hvac", "thermostat", "capacitor", "wiring", "cooling"]
}

# Regional Language translation bank for voice helper simulations
TRANSLATIONS = {
  "mr": {  # Marathi
    "माझ्या घरात पाण्याचा नळ गळत आहे प्लंबर पाहिजे": "Water tap leaking in my house, need a plumber",
    "घरातील लाईट गेली आहे वायरमन ला बोलवा": "Power went out in house, call an electrician",
    "दारे आणि खिडक्या दुरुस्त करायच्या आहेत सुतार हवा": "Doors and windows need repair, need a carpenter",
    "माझ्या मुलाला गणितासाठी शिक्षक हवा आहे": "Need a teacher for my child's math subject"
  },
  "hi": {  # Hindi
    "नल से पानी टपक रहा है प्लंबर बुलाओ": "Water is leaking from tap, call a plumber",
    "बिजली का बोर्ड खराब हो गया है शॉर्ट सर्किट हुआ है": "Switchboard is broken, there is a short circuit",
    "नया अलमारी बनाना है लकड़ी का काम है": "Need to build a new cupboard, woodworking needed",
    "दसवीं कक्षा के विज्ञान के लिए ट्यूटर चाहिए": "Need a tutor for 10th grade science"
  },
  "ta": {  # Tamil
    "குழாய் தண்ணீர் கசிகிறது பிளம்பர் வேண்டும்": "Tap leaking water, need a plumber",
    "மின்சார பலகை வேலை செய்யவில்லை எலக்ட்ரீஷியன்": "Switchboard not working, electrician",
    "வீட்டு கதவு பழுதுபார்க்க வேண்டும் தச்சர் தேவை": "House door needs repair, carpenter needed"
  },
  "bn": {  # Bengali
    "কল দিয়ে জল পড়ছে প্লাম্বার ডাকুন": "Water leaking from tap, call a plumber",
    "বাড়িতে বিদ্যুৎ নেই ইলেকট্রিশিয়ান চাই": "No electricity at home, need an electrician",
    "ঘরের খাট মেরামত করতে হবে কাঠমিস্ত্রি দরকার": "Bed needs repair, need a carpenter"
  }
}

@app.get("/health")
def health_check():
  return {"status": "AI service is up and running"}

@app.post("/api/ai/verify-skill")
def verify_skill(request: VerificationRequest):
  skill_lower = request.skill_category.lower()
  pitch_lower = request.pitch_text.lower()
  
  # 1. NLP Keyword matching score
  keywords = TECH_KEYWORDS.get(skill_lower, [])
  matched_keywords = [kw for kw in keywords if kw in pitch_lower]
  
  # Calculate pitch score based on content depth & technical terms
  keyword_score = min(100.0, len(matched_keywords) * 15.0)
  length_score = min(100.0, len(request.pitch_text) / 2.0)
  pitch_score = (keyword_score * 0.7) + (length_score * 0.3)
  
  # 2. Combined evaluation: 40% Quiz + 60% Pitch
  final_score = round((request.quiz_score * 0.4) + (pitch_score * 0.6), 1)
  
  # Determine verification tier
  if final_score >= 85:
    tier = "Gold"
    feedback = f"Outstanding verification score! Demonstrates comprehensive domain knowledge, including technical terms like {', '.join(matched_keywords[:4])}."
  elif final_score >= 70:
    tier = "Silver"
    feedback = f"Strong knowledge verified. Good proficiency shown. Discussing technical elements like {', '.join(matched_keywords[:3])} is excellent."
  elif final_score >= 50:
    tier = "Bronze"
    feedback = "Passable understanding. Recommended to review standard techniques to improve score."
  else:
    tier = "None"
    feedback = "Verification failed. The description did not display sufficient technical terminology or the quiz score was too low. Please retake."

  return {
    "score": final_score,
    "tier": tier,
    "verified": final_score >= 50,
    "matched_keywords": matched_keywords,
    "feedback": feedback
  }

@app.post("/api/ai/match-workers")
def match_workers(request: MatchingRequest):
  if not request.workers:
    return {"matches": []}

  query_lower = request.query.lower()
  
  # 1. Compute Semantic Score using Pure Python TF-IDF and Cosine Similarity
  # Create descriptions for workers representing their attributes
  documents = []
  for w in request.workers:
    skills_str = " ".join(w.skills)
    doc = f"{w.name} {skills_str} {w.bio} {w.address} {w.language}"
    documents.append(doc)
  
  # Add the customer query as the last document
  documents.append(request.query)
  
  # Pure Python TF-IDF implementation
  try:
    def tokenize(text):
      # Lowercase and split on words, filter out short words
      words = re.findall(r'\b[a-zA-Z0-9]{2,}\b', text.lower())
      # Simple stop words filter
      stop_words = {'and', 'the', 'in', 'of', 'to', 'for', 'with', 'who', 'is', 'at', 'near', 'who', 'speaks', 'has'}
      return [w for w in words if w not in stop_words]

    tokenized_docs = [tokenize(doc) for doc in documents]
    vocab = set(word for doc in tokenized_docs for word in doc)
    
    # Document frequency
    df = {}
    for word in vocab:
      df[word] = sum(1 for doc in tokenized_docs if word in doc)
      
    # IDF with smoothing
    num_docs = len(documents)
    idf = {}
    for word in vocab:
      idf[word] = math.log((1 + num_docs) / (1 + df[word])) + 1
      
    # TF-IDF vectors
    vectors = []
    for doc in tokenized_docs:
      tf = {}
      for word in doc:
        tf[word] = tf.get(word, 0) + 1
      
      vector = {}
      val_sum = 0
      for word in vocab:
        tf_val = tf.get(word, 0) / max(1, len(doc))
        tfidf_val = tf_val * idf[word]
        vector[word] = tfidf_val
        val_sum += tfidf_val ** 2
        
      # Normalize
      norm = math.sqrt(val_sum)
      if norm > 0:
        for word in vocab:
          vector[word] /= norm
      vectors.append(vector)
      
    # Cosine Similarity between query (last vector) and each worker (other vectors)
    query_vector = vectors[-1]
    similarities = []
    for i in range(len(request.workers)):
      worker_vector = vectors[i]
      sim = sum(worker_vector.get(word, 0) * query_vector.get(word, 0) for word in vocab)
      similarities.append(sim)
  except Exception as e:
    print("TF-IDF calculation error:", e)
    similarities = [0.0] * len(request.workers)

  matches = []
  for i, worker in enumerate(request.workers):
    # Base similarity score (0 to 100)
    semantic_score = float(similarities[i]) * 100.0
    
    # Let's adjust score based on heuristic rules
    score = semantic_score
    reasons = []
    
    # Match service categories
    category_match = False
    for skill in worker.skills:
      if skill.lower() in query_lower:
        category_match = True
        
    if category_match:
      score += 40
      reasons.append("Exact skill match found")
    else:
      # Partial match check
      for skill in worker.skills:
        # Check sub-words
        if any(part in query_lower for part in skill.lower().split()):
          score += 20
          reasons.append("Related skill category match")
          break

    # Proximity matching simulation (customer_location context)
    # If customer location keyword is in worker address
    loc_lower = request.customer_location.lower()
    if loc_lower in worker.address.lower():
      score += 15
      reasons.append("Located in your search area")
    else:
      # Simulate distance calculation - let's add minor random variations or coordinates proximity
      # Mumbai center is lat: 19.0760, lng: 72.8777
      # If they are within 0.05 lat/lng, they are nearby
      reasons.append("Available locally")

    # Language support
    if request.language == worker.language:
      score += 10
      reasons.append("Speaks your language")

    # Verified rating boost
    if worker.verified:
      tier_boost = {"Gold": 15, "Silver": 10, "Bronze": 5}.get(worker.verificationTier, 0)
      score += tier_boost
      reasons.append(f"AI Verified: {worker.verificationTier} Tier")

    # User Rating boost
    rating_boost = (worker.rating - 3.0) * 5  # e.g., 5.0 rating gives +10, 4.0 gives +5
    score += max(0, rating_boost)

    # Normalize final score between 0 and 100
    final_score = min(100.0, max(0.0, round(score, 1)))

    matches.append({
      "worker_id": worker.id,
      "score": final_score,
      "details": {
        "score": final_score,
        "reasons": reasons[:3] # return top 3 reasons
      }
    })

  # Sort by score descending
  matches.sort(key=lambda x: x["score"], reverse=True)
  return {"matches": matches}

@app.post("/api/ai/translate-voice")
def translate_voice(request: TranslationRequest):
  text_clean = request.audio_text.strip().replace("?", "").replace(",", "").replace(".", "")
  lang_bank = TRANSLATIONS.get(request.source_lang, {})
  
  # Exact or closest substring match
  english_translation = "Unknown speech intent. Please write in English or Hindi."
  confidence = 0.5
  detected_intent = "unknown"

  for regional, eng in lang_bank.items():
    if text_clean in regional or regional in text_clean:
      english_translation = eng
      confidence = 0.95
      break
      
  # Determine intent
  english_lower = english_translation.lower()
  if "plumber" in english_lower:
    detected_intent = "plumbing_service"
  elif "electrician" in english_lower:
    detected_intent = "electrical_service"
  elif "carpenter" in english_lower:
    detected_intent = "carpenter_service"
  elif "tutor" in english_lower or "teacher" in english_lower:
    detected_intent = "tutor_service"
  elif "ac" in english_lower or "repair" in english_lower:
    detected_intent = "technician_service"

  # Fallback dynamic mock if not in translation bank
  if detected_intent == "unknown":
    # Let's mock a translator
    english_translation = f"[Translated from {request.source_lang.upper()}]: {request.audio_text}"
    detected_intent = "general_search"
    confidence = 0.75

  return {
    "translated_text": english_translation,
    "english_translation": english_translation,
    "detected_intent": detected_intent,
    "confidence": confidence
  }
