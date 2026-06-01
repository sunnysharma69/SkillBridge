import React, { useState, useEffect } from 'react';
import { translations } from '../utils/languages';
import { 
  CheckCircle, Play, Mic, Star, Calendar, Clock, DollarSign, Award, MapPin, Loader2, AlertCircle
} from 'lucide-react';

const QUIZ_QUESTIONS = {
  Electrician: [
    {
      q: "Which wire is generally used for grounding (earth) in standard Indian wiring?",
      options: ["Black", "Red", "Green or Green-Yellow", "Blue"],
      correct: 2
    },
    {
      q: "What does MCB stand for in electrical panels?",
      options: ["Main Circuit Breaker", "Miniature Circuit Breaker", "Maximum Current Breaker", "Medium Circuit Box"],
      correct: 1
    },
    {
      q: "What tool is used to test the presence of electrical voltage safely?",
      options: ["Pliers", "Hammer", "Neon Phase Tester / Multimeter", "Screw Driver"],
      correct: 2
    }
  ],
  Plumber: [
    {
      q: "Which sealant tape is wrapped around pipe threads to prevent water leaks?",
      options: ["Teflon (PTFE) Tape", "Electrical Tape", "Duct Tape", "Cellophane Tape"],
      correct: 0
    },
    {
      q: "What tool is primarily used for gripping and turning heavy iron pipes?",
      options: ["Hacksaw", "Pipe Wrench", "Plunger", "Allen Key"],
      correct: 1
    },
    {
      q: "Which valve controls the main water supply entering a house?",
      options: ["Gate Valve / Stopcock", "Float Valve", "Check Valve", "Safety Valve"],
      correct: 0
    }
  ],
  Carpenter: [
    {
      q: "Which type of wood is highly durable and resistant to termites, commonly used in India?",
      options: ["Teak Wood (Sagwan)", "Pine Wood", "MDF Board", "Particle Board"],
      correct: 0
    },
    {
      q: "What is used to join two pieces of wood flush at a 90-degree angle?",
      options: ["Nails only", "Miter Joint & Wood Glue", "Solder", "Teflon Tape"],
      correct: 1
    }
  ],
  Tutor: [
    {
      q: "Which teaching methodology focuses on student participation and experiential learning?",
      options: ["Rote learning", "Active/Constructivist learning", "Passive lecturing"],
      correct: 1
    }
  ],
  Technician: [
    {
      q: "Which component in an air conditioner is responsible for cooling the air?",
      options: ["Compressor", "Evaporator Coil", "Condenser Coil", "Expansion Valve"],
      correct: 1
    }
  ]
};

const SAMPLE_PITCHES = {
  Electrician: "I have 5 years of experience in domestic wiring. I can install MCBs, inspect short circuits, repair inverters, install ceiling fans, and do single-phase or three-phase line troubleshooting. I follow standard safety precautions using insulated tools.",
  Plumber: "Experienced in fixing water leakage, tap repairs, clogged drainage lines, copper and PVC pipe jointing, and installing bathroom sanitary fittings. I have experience with water pump installations and pressure valves.",
  Carpenter: "Specialized in furniture assembly, modular kitchen installation, door lock repairs, wooden polishing, cabinet building, and plywood works. I use professional drills and saws to deliver clean miter joints.",
  Tutor: "I provide personalized tuition in Mathematics and Physics for high school CBSE and state board students. I teach in English and Marathi, explaining complex concepts through practical everyday examples.",
  Technician: "Expert in repairing home appliances, specializing in refrigerator compressor issues, washing machine tub suspension, inverter AC installation, and microwave circuit maintenance."
};

export default function WorkerDashboard({ worker, refreshWorker, lang }) {
  const t = translations[lang] || translations.en;
  
  // States
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [availability, setAvailability] = useState(worker.workerProfile?.availability ?? true);
  
  // Verification states
  const [showVerifyWizard, setShowVerifyWizard] = useState(false);
  const [selectedSkill, setSelectedSkill] = useState(worker.workerProfile?.skills?.[0] || 'Electrician');
  const [currentQuizStep, setCurrentQuizStep] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [isQuizDone, setIsQuizDone] = useState(false);
  const [pitchText, setPitchText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [aiVerifying, setAiVerifying] = useState(false);
  const [aiReport, setAiReport] = useState(null);

  useEffect(() => {
    fetchBookings();
  }, [worker._id]);

  const fetchBookings = async () => {
    setLoadingBookings(true);
    try {
      const res = await fetch(`/api/bookings/worker/${worker._id}`);
      if (res.ok) {
        const data = await res.json();
        setBookings(data);
      }
    } catch (err) {
      console.error("Error fetching bookings:", err);
    } finally {
      setLoadingBookings(false);
    }
  };

  const toggleAvailability = async () => {
    const newAvail = !availability;
    setAvailability(newAvail);
    try {
      await fetch(`/api/users/${worker._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ availability: newAvail })
      });
      refreshWorker();
    } catch (err) {
      console.error(err);
    }
  };

  const updateBookingStatus = async (bookingId, status) => {
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        fetchBookings();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Quiz helper
  const handleAnswerSelect = (optionIdx) => {
    setQuizAnswers({ ...quizAnswers, [currentQuizStep]: optionIdx });
  };

  const handleNextQuestion = () => {
    const questions = QUIZ_QUESTIONS[selectedSkill] || QUIZ_QUESTIONS.Electrician;
    if (currentQuizStep < questions.length - 1) {
      setCurrentQuizStep(currentQuizStep + 1);
    } else {
      setIsQuizDone(true);
    }
  };

  const simulateSpeechToText = () => {
    setIsRecording(true);
    setTimeout(() => {
      setIsRecording(false);
      const text = SAMPLE_PITCHES[selectedSkill] || "I am a skilled service provider with years of experience. I do quality work and guarantee customer satisfaction.";
      setPitchText(text);
    }, 2500);
  };

  const submitAIEvaluation = async () => {
    setAiVerifying(true);
    setAiReport(null);

    // Calculate score
    const questions = QUIZ_QUESTIONS[selectedSkill] || QUIZ_QUESTIONS.Electrician;
    let correctCount = 0;
    questions.forEach((q, idx) => {
      if (quizAnswers[idx] === q.correct) correctCount++;
    });
    const quizPct = (correctCount / questions.length) * 100;

    try {
      const res = await fetch('/api/proxy/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: worker._id,
          skillCategory: selectedSkill,
          pitchText: pitchText,
          quizScore: quizPct
        })
      });
      if (res.ok) {
        const result = await res.json();
        setAiReport(result.aiReport);
        refreshWorker();
      }
    } catch (err) {
      console.error("AI verify error:", err);
    } finally {
      setAiVerifying(false);
    }
  };

  const resetWizard = () => {
    setCurrentQuizStep(0);
    setQuizAnswers({});
    setIsQuizDone(false);
    setPitchText('');
    setAiReport(null);
    setShowVerifyWizard(false);
  };

  const currentQuestions = QUIZ_QUESTIONS[selectedSkill] || QUIZ_QUESTIONS.Electrician;
  const currentQuestion = currentQuestions[currentQuizStep];

  return (
    <div className="dashboard-panel">
      {/* Overview Stats */}
      <div className="panel-section">
        <h3 className="panel-section-title">
          <Award className="text-accent" /> {t.verifyTitle}
        </h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '1rem' }}>
          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t.verifiedTier}</p>
            <h4 style={{ fontSize: '1.8rem', color: `var(--tier-${worker.workerProfile?.verificationTier?.toLowerCase() || 'none'})`, marginTop: '4px' }}>
              {worker.workerProfile?.verificationTier !== 'None' ? worker.workerProfile?.verificationTier : 'None'}
            </h4>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t.verificationScore}</p>
            <h4 style={{ fontSize: '1.8rem', color: 'var(--accent-blue)', marginTop: '4px' }}>
              {worker.workerProfile?.verificationScore ?? 0} <span style={{ fontSize: '1rem', color: 'var(--text-dim)' }}>/100</span>
            </h4>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t.availability}</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '12px' }}>
              <span className={`badge ${availability ? 'verified' : 'none'}`}>
                {availability ? t.available : t.busy}
              </span>
              <button className="glass-btn" style={{ padding: '4px 8px', fontSize: '0.75rem' }} onClick={toggleAvailability}>
                Toggle
              </button>
            </div>
          </div>
        </div>

        {worker.workerProfile?.verified ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(16, 185, 129, 0.05)', padding: '0.8rem', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.2)', fontSize: '0.85rem' }}>
            <CheckCircle className="text-green" style={{ color: 'var(--accent-green)' }} size={20} />
            <div>
              <strong>Skill Verified & Trust Established.</strong> High ranking leads to increased lead volume.
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', background: 'rgba(245, 158, 11, 0.05)', padding: '1rem', borderRadius: '12px', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem' }}>
              <AlertCircle style={{ color: 'var(--tier-gold)' }} size={20} />
              <span><strong>Your Profile is Not Yet Verified.</strong> Complete the quick AI assessment to display trust badges to customers.</span>
            </div>
            <button className="glass-btn primary" style={{ width: 'fit-content' }} onClick={() => setShowVerifyWizard(true)}>
              {t.btnVerifyNow}
            </button>
          </div>
        )}
      </div>

      {/* Verification Wizard Modal */}
      {showVerifyWizard && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '800px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <div>
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.3rem' }}>{t.verifyTitle}</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t.verifySubtitle}</p>
              </div>
              <button className="glass-btn" onClick={resetWizard}>Cancel</button>
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
              {worker.workerProfile?.skills?.map(skill => (
                <button 
                  key={skill} 
                  className={`chip ${selectedSkill === skill ? 'active' : ''}`}
                  onClick={() => { setSelectedSkill(skill); setCurrentQuizStep(0); setQuizAnswers({}); setIsQuizDone(false); }}
                >
                  {skill}
                </button>
              ))}
            </div>

            <div className="verify-grid">
              {/* Part 1: Interactive Knowledge Assessment */}
              <div className="quiz-card">
                <h4 style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.95rem', marginBottom: '1rem', color: 'var(--accent-blue)' }}>
                  Step 1: Skill Knowledge Quiz
                </h4>
                
                {!isQuizDone ? (
                  <div>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginBottom: '8px' }}>
                      Question {currentQuizStep + 1} of {currentQuestions.length}
                    </p>
                    <p style={{ fontSize: '0.9rem', marginBottom: '1rem', fontWeight: 500 }}>
                      {currentQuestion?.q}
                    </p>
                    
                    {currentQuestion?.options.map((opt, idx) => (
                      <button 
                        key={idx} 
                        className={`quiz-option ${quizAnswers[currentQuizStep] === idx ? 'selected' : ''}`}
                        onClick={() => handleAnswerSelect(idx)}
                      >
                        {opt}
                      </button>
                    ))}

                    <button 
                      className="glass-btn primary" 
                      style={{ width: '100%', marginTop: '1rem' }}
                      disabled={quizAnswers[currentQuizStep] === undefined}
                      onClick={handleNextQuestion}
                    >
                      Next Question
                    </button>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '1.5rem 0' }}>
                    <CheckCircle style={{ color: 'var(--accent-green)', margin: '0 auto 12px' }} size={40} />
                    <h5 style={{ fontSize: '1rem', marginBottom: '4px' }}>Quiz Answered</h5>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Answers saved for final evaluation.</p>
                  </div>
                )}
              </div>

              {/* Part 2: Interactive Audio/Pitch Analysis */}
              <div className="pitch-card">
                <h4 style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.95rem', marginBottom: '1rem', color: 'var(--accent-saffron)' }}>
                  Step 2: Practical Voice Assessment
                </h4>

                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                  Record a 15-second speech introducing your skills, experience, tools you own, and languages spoken. Or write it directly.
                </p>

                <button 
                  className={`pitch-record-btn ${isRecording ? 'recording' : ''}`}
                  disabled={isRecording}
                  onClick={simulateSpeechToText}
                >
                  {isRecording ? (
                    <>
                      <Loader2 className="animate-spin" size={24} />
                      <span>Recording speech in regional language...</span>
                    </>
                  ) : (
                    <>
                      <Mic size={24} />
                      <span>Click to Speak (Simulate Audio Pitch)</span>
                    </>
                  )}
                </button>

                <textarea
                  className="glass-input"
                  style={{ minHeight: '100px', marginTop: '1rem', fontSize: '0.85rem' }}
                  placeholder="Describe your capabilities in English, Hindi, Marathi..."
                  value={pitchText}
                  onChange={(e) => setPitchText(e.target.value)}
                />
              </div>
            </div>

            {/* AI Review Trigger */}
            <div style={{ marginTop: '2rem', borderTop: '1px solid var(--border-glass)', paddingTop: '1.5rem', display: 'flex', justifyContent: 'flex-end', gap: '1rem', alignItems: 'center' }}>
              {aiVerifying && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  <Loader2 className="animate-spin" size={16} /> Evaluating skills using NLP verification...
                </div>
              )}
              <button 
                className="glass-btn primary"
                disabled={!isQuizDone || !pitchText || aiVerifying}
                onClick={submitAIEvaluation}
              >
                Submit for AI Verification
              </button>
            </div>

            {/* AI Evaluation Report Summary */}
            {aiReport && (
              <div style={{ marginTop: '1.5rem', padding: '1.2rem', borderRadius: '12px', background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--border-glass)' }}>
                <h4 style={{ fontSize: '1rem', color: 'var(--accent-blue)', marginBottom: '8px' }}>AI Verification Result</h4>
                <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '8px' }}>
                  <div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Score: </span>
                    <strong style={{ fontSize: '1.1rem' }}>{aiReport.score}</strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Rank Tier: </span>
                    <span className={`badge ${aiReport.tier.toLowerCase()}`}>{aiReport.tier}</span>
                  </div>
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                  <strong>{t.aiFeedback}</strong> {aiReport.feedback}
                </p>
                <button className="glass-btn" style={{ marginTop: '1rem', padding: '4px 12px' }} onClick={resetWizard}>
                  Close Assessment
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Booking List */}
      <div className="panel-section">
        <h3 className="panel-section-title">
          <Calendar className="text-blue" style={{ color: 'var(--accent-blue)' }} /> {t.activeBookings}
        </h3>

        {loadingBookings ? (
          <div style={{ display: 'flex', gap: '8px', color: 'var(--text-muted)' }}>
            <Loader2 className="animate-spin" /> Loading active bookings...
          </div>
        ) : bookings.length === 0 ? (
          <p style={{ color: 'var(--text-dim)', fontSize: '0.85rem' }}>{t.noBookings}</p>
        ) : (
          <div className="booking-card-row">
            {bookings.map(b => (
              <div key={b._id} className="booking-item">
                <div className="booking-details">
                  <h4>{b.service}</h4>
                  <p style={{ fontSize: '0.75rem', margin: '4px 0' }}>{b.description}</p>
                  <p style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span><strong>Customer:</strong> {b.customer?.name}</span>
                    <span><strong>Rate:</strong> ₹{b.price}</span>
                  </p>
                  <p style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                    <MapPin size={12} /> {b.address}
                  </p>
                </div>
                <div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-end' }}>
                    <span className={`badge ${b.status === 'completed' ? 'verified' : b.status === 'pending' ? 'none' : 'role-badge'}`}>
                      {t[`status${b.status.charAt(0).toUpperCase() + b.status.slice(1)}`]}
                    </span>
                    
                    <div className="booking-actions" style={{ marginTop: '8px' }}>
                      {b.status === 'pending' && (
                        <button 
                          className="glass-btn primary" 
                          style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                          onClick={() => updateBookingStatus(b._id, 'accepted')}
                        >
                          Accept Book
                        </button>
                      )}
                      {b.status === 'accepted' && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Scheduled</span>
                      )}
                      {b.status === 'pending' && (
                        <button 
                          className="glass-btn" 
                          style={{ padding: '4px 10px', fontSize: '0.75rem', color: '#ef4444' }}
                          onClick={() => updateBookingStatus(b._id, 'cancelled')}
                        >
                          Decline
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
