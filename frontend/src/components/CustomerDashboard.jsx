import React, { useState, useEffect } from 'react';
import { translations } from '../utils/languages';
import { 
  Search, Mic, Star, MapPin, Compass, ShieldAlert, Award, Calendar, 
  ChevronRight, Sparkles, Loader2, Heart, CheckCircle2, MessageSquare
} from 'lucide-react';

const CATEGORIES = ["All", "Plumber", "Electrician", "Carpenter", "Tutor", "Technician"];

const VOICE_SUGGESTIONS = [
  { text: "माझ्या घरात पाण्याचा नळ गळत आहे प्लंबर पाहिजे", lang: "mr", label: "Marathi Plumber Query" },
  { text: "नल से पानी टपक रहा है प्लंबर बुलाओ", lang: "hi", label: "Hindi Plumber Query" },
  { text: "घरातील लाईट गेली आहे वायरमन ला बोलवा", lang: "mr", label: "Marathi Power Outage" },
  { text: "दसवीं कक्षा के विज्ञान के लिए ट्यूटर चाहिए", lang: "hi", label: "Hindi Science Tutor" },
  { text: "குழாய் தண்ணீர் கசிகிறது பிளம்பர் வேண்டும்", lang: "ta", label: "Tamil Leak Query" },
  { text: "বাড়িতে বিদ্যুৎ নেই ইলেকট্রিশিয়ান চাই", lang: "bn", label: "Bengali Electrician Query" }
];

export default function CustomerDashboard({ customer, refreshUser, lang }) {
  const t = translations[lang] || translations.en;

  // Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [workers, setWorkers] = useState([]);
  const [rankedMatches, setRankedMatches] = useState([]);
  const [searching, setSearching] = useState(false);
  
  // Voice Simulation States
  const [isListening, setIsListening] = useState(false);
  const [voiceResult, setVoiceResult] = useState(null);
  
  // Booking States
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bookingDesc, setBookingDesc] = useState('');
  const [bookingHours, setBookingHours] = useState(2);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(true);

  // Review states
  const [reviewBooking, setReviewBooking] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    fetchWorkers();
    fetchCustomerBookings();
  }, [customer._id]);

  // Handle search triggers
  useEffect(() => {
    handleSearch();
  }, [selectedCategory]);

  const fetchWorkers = async () => {
    try {
      const res = await fetch('/api/workers');
      if (res.ok) {
        const data = await res.json();
        setWorkers(data);
        // Initial match query is empty
        runAIPrioritizedMatching(data, '', 'Mumbai');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCustomerBookings = async () => {
    setLoadingBookings(true);
    try {
      const res = await fetch(`/api/bookings/customer/${customer._id}`);
      if (res.ok) {
        const data = await res.json();
        setBookings(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingBookings(false);
    }
  };

  const runAIPrioritizedMatching = async (workerList, query, location) => {
    setSearching(true);
    try {
      const res = await fetch('/api/proxy/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: query || selectedCategory !== 'All' ? `${query} ${selectedCategory}` : query,
          customerLocation: location || customer.address,
          language: lang,
          workers: workerList
        })
      });
      if (res.ok) {
        const data = await res.json();
        setRankedMatches(data.matches);
      }
    } catch (err) {
      console.error("Matching error:", err);
    } finally {
      setSearching(false);
    }
  };

  const handleSearch = (e) => {
    if (e) e.preventDefault();
    runAIPrioritizedMatching(workers, searchQuery, customer.address);
  };

  // Voice recognition helper simulation
  const handleVoiceSimulation = async (suggestion) => {
    setIsListening(true);
    setVoiceResult(null);

    // Mimic transcription delay
    setTimeout(async () => {
      setIsListening(false);
      try {
        const res = await fetch('/api/proxy/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioText: suggestion.text,
            sourceLang: suggestion.lang
          })
        });
        if (res.ok) {
          const data = await res.json();
          setVoiceResult(data);
          setSearchQuery(data.translated_text);
          // Run search automatically with translated terms
          runAIPrioritizedMatching(workers, data.translated_text, customer.address);
        }
      } catch (err) {
        console.error(err);
      }
    }, 1500);
  };

  // Booking handlers
  const openBookingModal = (workerObj) => {
    setSelectedWorker(workerObj);
    setShowBookingForm(true);
    setBookingDesc('');
  };

  const submitBooking = async () => {
    setBookingSubmitting(true);
    const hourlyRate = selectedWorker.workerProfile?.rate || 300;
    const finalPrice = hourlyRate * bookingHours;

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: customer._id,
          workerId: selectedWorker._id,
          service: selectedWorker.workerProfile?.skills?.[0] || 'General Maintenance',
          description: bookingDesc,
          price: finalPrice,
          address: customer.address,
          scheduledDate: new Date()
        })
      });
      if (res.ok) {
        setShowBookingForm(false);
        fetchCustomerBookings();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setBookingSubmitting(false);
    }
  };

  const markBookingComplete = async (bookingId) => {
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'completed' })
      });
      if (res.ok) {
        const bookingData = await res.json();
        setReviewBooking(bookingData); // Open review modal
        fetchCustomerBookings();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const submitReview = async () => {
    setSubmittingReview(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: reviewBooking._id,
          customerId: customer._id,
          workerId: reviewBooking.worker?._id || reviewBooking.worker,
          rating: reviewRating,
          comment: reviewComment
        })
      });
      if (res.ok) {
        setReviewBooking(null);
        setReviewComment('');
        setReviewRating(5);
        fetchCustomerBookings();
        fetchWorkers(); // Refresh rating averages
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="dashboard-panel">
      {/* Category selector chips */}
      <div className="category-scroller">
        {CATEGORIES.map(cat => (
          <button 
            key={cat} 
            className={`chip ${selectedCategory === cat ? 'active' : ''}`}
            onClick={() => setSelectedCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Semantic Search Box */}
      <div className="panel-section">
        <div className="search-container">
          <form onSubmit={handleSearch} className="search-bar-row">
            <input 
              type="text" 
              className="glass-input" 
              placeholder={t.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button type="submit" className="glass-btn primary" disabled={searching}>
              <Search size={18} /> Search
            </button>
          </form>

          {/* Voice Translator Simulation Panel */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '8px' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t.voiceAssistant}:</span>
            <div className="voice-suggestion-tags">
              {VOICE_SUGGESTIONS.map((sug, idx) => (
                <span 
                  key={idx} 
                  className="suggestion-tag"
                  onClick={() => handleVoiceSimulation(sug)}
                >
                  🎤 {sug.label} ({sug.lang.toUpperCase()})
                </span>
              ))}
            </div>
          </div>

          {isListening && (
            <p className="listening-overlay-text">
              {t.voiceListening}
            </p>
          )}

          {voiceResult && (
            <div style={{ marginTop: '8px', padding: '10px', background: 'rgba(244, 117, 33, 0.06)', borderLeft: '3px solid var(--accent-saffron)', borderRadius: '4px', fontSize: '0.8rem' }}>
              <Sparkles size={14} className="text-accent" style={{ display: 'inline', marginRight: '6px', color: 'var(--accent-saffron)' }} />
              <strong>{t.voiceResult}</strong> "{voiceResult.english_translation}" (Confidence: {Math.round(voiceResult.confidence * 100)}%)
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '2rem' }}>
        {/* Ranked matches column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <h3 className="panel-section-title" style={{ margin: 0 }}>
            <Compass className="text-blue" style={{ color: 'var(--accent-blue)' }} /> Match Directory ({rankedMatches.length} Professionals)
          </h3>

          {searching ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0', gap: '10px', color: 'var(--text-muted)' }}>
              <Loader2 className="animate-spin" /> Matching providers using AI similarity...
            </div>
          ) : rankedMatches.length === 0 ? (
            <div style={{ textSelf: 'center', textAlign: 'center', color: 'var(--text-dim)', padding: '3rem' }}>
              No matches found. Try searching another category or query.
            </div>
          ) : (
            <div className="worker-cards-container">
              {rankedMatches.map(({ worker: w, score, matchDetails }) => (
                <div key={w._id} className={`worker-card ${w.workerProfile?.verificationTier === 'Gold' ? 'verified-gold' : ''}`}>
                  <div>
                    <div className="worker-card-header">
                      <div className="worker-card-meta">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.05rem', fontWeight: 600 }}>{w.name}</h4>
                          {w.workerProfile?.verified && (
                            <span className={`badge ${w.workerProfile?.verificationTier?.toLowerCase()}`}>
                              {w.workerProfile?.verificationTier}
                            </span>
                          )}
                        </div>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          📍 {w.address}
                        </p>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Match Score</span>
                        <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-green)' }}>
                          {score}%
                        </div>
                      </div>
                    </div>

                    <div className="rating-row" style={{ margin: '8px 0' }}>
                      <Star size={14} fill="currentColor" />
                      <span>{w.workerProfile?.rating} ({w.workerProfile?.ratingsCount} reviews)</span>
                      <span style={{ color: 'var(--text-dim)', margin: '0 4px' }}>•</span>
                      <span style={{ color: 'var(--text-muted)' }}>{w.workerProfile?.experience} yrs exp</span>
                    </div>

                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', minHeight: '36px', lineClamp: '2', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', marginBottom: '10px' }}>
                      {w.workerProfile?.bio || "No biography provided."}
                    </p>

                    <div className="worker-skills-list" style={{ marginBottom: '10px' }}>
                      {w.workerProfile?.skills?.map(sk => (
                        <span key={sk} className="worker-skill-tag">{sk}</span>
                      ))}
                    </div>

                    {matchDetails?.reasons && (
                      <div className="match-reason-box">
                        <strong>Match Reasons:</strong> {matchDetails.reasons.join(', ')}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-glass)', paddingTop: '10px', marginTop: '10px' }}>
                    <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>
                      ₹{w.workerProfile?.rate} <span style={{ fontSize: '0.75rem', fontWeight: 400, color: 'var(--text-muted)' }}>{t.rateHour}</span>
                    </div>
                    <button className="glass-btn primary" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={() => openBookingModal(w)}>
                      {t.btnBook}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Map column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <h3 className="panel-section-title" style={{ margin: 0 }}>
            <MapPin className="text-accent" style={{ color: 'var(--accent-saffron)' }} /> {t.location} Proximity Map
          </h3>
          
          <div className="map-placeholder-box">
            {/* Interactive dot for customer location */}
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 10 }}>
              <div className="map-pin-pulse"></div>
              <div style={{ width: '12px', height: '12px', background: '#3b82f6', border: '2px solid #fff', borderRadius: '50%', position: 'relative' }}></div>
              <span style={{ position: 'absolute', top: '15px', left: '-25px', fontSize: '0.7rem', color: '#fff', background: 'rgba(0,0,0,0.6)', padding: '2px 6px', borderRadius: '4px', whiteSpace: 'nowrap' }}>
                You (Mumbai Center)
              </span>
            </div>

            {/* Dots representing workers */}
            {rankedMatches.map(({ worker: w }, index) => {
              // Calculate semi-random relative positions around center to look like geographic distribution
              const offsetLat = (w.lat - 19.0760) * 1500;
              const offsetLng = (w.lng - 72.8777) * 1500;
              
              const topVal = 50 + offsetLat;
              const leftVal = 50 + offsetLng;

              const pinColor = w.workerProfile?.verificationTier === 'Gold' ? 'var(--tier-gold)' : 
                               w.workerProfile?.verificationTier === 'Silver' ? 'var(--tier-silver)' : 
                               w.workerProfile?.verificationTier === 'Bronze' ? 'var(--tier-bronze)' : 'var(--text-dim)';

              return (
                <div 
                  key={w._id} 
                  className="map-location-pin" 
                  style={{ top: `${Math.min(90, Math.max(10, 50 + offsetLat))}%`, left: `${Math.min(90, Math.max(10, 50 + offsetLng))}%` }}
                  title={`${w.name} (${w.workerProfile?.skills?.[0]})`}
                  onClick={() => openBookingModal(w)}
                >
                  <MapPin size={24} color={pinColor} fill={pinColor === 'var(--text-dim)' ? 'none' : pinColor} />
                  <span style={{ display: 'none', background: 'rgba(0,0,0,0.85)', color: '#fff', fontSize: '0.65rem', padding: '2px 6px', borderRadius: '4px', whiteSpace: 'nowrap', position: 'absolute', top: '-25px', left: '-20px' }}>
                    {w.name}
                  </span>
                </div>
              );
            })}
          </div>
          <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-glass)', padding: '10px', borderRadius: '8px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            <strong>Visual Key:</strong> <span style={{ color: 'var(--tier-gold)' }}>● Gold verified</span>, <span style={{ color: 'var(--tier-silver)' }}>● Silver verified</span>, <span style={{ color: 'var(--tier-bronze)' }}>● Bronze verified</span>, <span style={{ color: 'var(--text-muted)' }}>● Pending verification</span>. Click map pins to schedule bookings.
          </div>
        </div>
      </div>

      {/* Customer Booking Logs */}
      <div className="panel-section">
        <h3 className="panel-section-title">
          <Calendar className="text-blue" style={{ color: 'var(--accent-blue)' }} /> Active Service Requests
        </h3>

        {loadingBookings ? (
          <div style={{ display: 'flex', gap: '8px', color: 'var(--text-muted)' }}>
            <Loader2 className="animate-spin" /> Loading bookings...
          </div>
        ) : bookings.length === 0 ? (
          <p style={{ color: 'var(--text-dim)', fontSize: '0.85rem' }}>No active bookings requested.</p>
        ) : (
          <div className="booking-card-row">
            {bookings.map(b => (
              <div key={b._id} className="booking-item">
                <div className="booking-details">
                  <h4>{b.service}</h4>
                  <p style={{ fontSize: '0.75rem', margin: '4px 0' }}>{b.description}</p>
                  <p style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span><strong>Professional:</strong> {b.worker?.name}</span>
                    <span><strong>Total price:</strong> ₹{b.price}</span>
                  </p>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                  <span className={`badge ${b.status === 'completed' ? 'verified' : b.status === 'pending' ? 'none' : 'role-badge'}`}>
                    {t[`status${b.status.charAt(0).toUpperCase() + b.status.slice(1)}`]}
                  </span>
                  
                  {b.status === 'accepted' && (
                    <button 
                      className="glass-btn primary" 
                      style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                      onClick={() => markBookingComplete(b._id)}
                    >
                      {t.btnComplete}
                    </button>
                  )}

                  {b.status === 'completed' && b.paymentStatus === 'pending' && (
                    <button 
                      className="glass-btn accent" 
                      style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                      onClick={() => {
                        setReviewBooking(b);
                      }}
                    >
                      Rate Professional
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Booking Form Modal */}
      {showBookingForm && selectedWorker && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', marginBottom: '1rem' }}>
              Book {selectedWorker.name}
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1.2rem' }}>
              Service category: {selectedWorker.workerProfile?.skills?.[0]}. Hourly rate: ₹{selectedWorker.workerProfile?.rate}/hr.
            </p>

            <div className="form-group">
              <label>Service Description & Requirements</label>
              <textarea 
                className="glass-input" 
                rows="3" 
                placeholder="What tasks need attention?" 
                value={bookingDesc} 
                onChange={(e) => setBookingDesc(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Estimated Hours required</label>
              <input 
                type="number" 
                className="glass-input" 
                min="1" 
                max="12" 
                value={bookingHours} 
                onChange={(e) => setBookingHours(parseInt(e.target.value))}
              />
            </div>

            <div style={{ fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              <strong>Estimated Price:</strong> ₹{selectedWorker.workerProfile?.rate * bookingHours}
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button className="glass-btn" onClick={() => setShowBookingForm(false)}>Cancel</button>
              <button className="glass-btn primary" onClick={submitBooking} disabled={bookingSubmitting || !bookingDesc}>
                {bookingSubmitting ? 'Booking...' : 'Confirm Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Dialog Modal */}
      {reviewBooking && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', marginBottom: '8px' }}>
              {t.rateProfessional}
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              How was your service with {reviewBooking.worker?.name || 'the professional'}?
            </p>

            <div className="star-rating-selector">
              {[1, 2, 3, 4, 5].map(val => (
                <Star 
                  key={val} 
                  size={32} 
                  fill={val <= reviewRating ? 'var(--tier-gold)' : 'none'}
                  color={val <= reviewRating ? 'var(--tier-gold)' : 'var(--text-dim)'}
                  onClick={() => setReviewRating(val)}
                />
              ))}
            </div>

            <div className="form-group">
              <label>Write your feedback</label>
              <textarea 
                className="glass-input" 
                rows="3" 
                placeholder="Share your experience (transparent feedback helps verify skill verification accuracy)"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button className="glass-btn" onClick={() => setReviewBooking(null)}>Skip</button>
              <button className="glass-btn primary" onClick={submitReview} disabled={submittingReview}>
                {submittingReview ? 'Submitting...' : t.submitRating}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
