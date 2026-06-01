import React, { useState, useEffect } from 'react';
import { translations } from './utils/languages';
import WorkerDashboard from './components/WorkerDashboard';
import CustomerDashboard from './components/CustomerDashboard';
import { 
  Users, UserCheck, Languages, LogOut, ShieldCheck, MapPin, Award, 
  BookOpen, Star, RefreshCw
} from 'lucide-react';

const MOCK_ACCOUNTS = [
  {
    name: "Rajesh Sharma",
    email: "rajesh@gmail.com",
    role: "customer",
    address: "Dadar, Mumbai",
    language: "mr",
    lat: 19.0178,
    lng: 72.8478
  },
  {
    name: "Amit Patel",
    email: "amit@gmail.com",
    role: "customer",
    address: "Bandra, Mumbai",
    language: "hi",
    lat: 19.0596,
    lng: 72.8295
  },
  {
    name: "Manoj Kumar",
    email: "manoj@gmail.com",
    role: "worker",
    address: "Kurla, Mumbai",
    language: "hi",
    lat: 19.0728,
    lng: 72.8826,
    skills: ["Electrician", "Technician"],
    experience: 6,
    rate: 350,
    bio: "Certified electrical solutions expert. Repair switches, fuse boxes, MCBs, inverter installations, and AC technician work. Quick response.",
    verified: true,
    verificationScore: 89,
    verificationTier: "Gold",
    rating: 4.8,
    ratingsCount: 14,
    availability: true
  },
  {
    name: "Ramesh Patil",
    email: "ramesh@gmail.com",
    role: "worker",
    address: "Sion, Mumbai",
    language: "mr",
    lat: 19.0375,
    lng: 72.8633,
    skills: ["Plumber"],
    experience: 4,
    rate: 280,
    bio: "Specialist in resolving water leaks, tap fixing, bathroom fitting upgrades, drainage pipe blocks, and water pump repair. 24/7 service.",
    verified: true,
    verificationScore: 74,
    verificationTier: "Silver",
    rating: 4.5,
    ratingsCount: 9,
    availability: true
  },
  {
    name: "Suresh Naik",
    email: "suresh@gmail.com",
    role: "worker",
    address: "Chembur, Mumbai",
    language: "mr",
    lat: 19.0622,
    lng: 72.8974,
    skills: ["Carpenter"],
    experience: 8,
    rate: 400,
    bio: "Plywood wardrobe construction, door frame repairs, locks, hinges installation, and premium furniture polishing. 100% precision guaranteed.",
    verified: true,
    verificationScore: 56,
    verificationTier: "Bronze",
    rating: 4.2,
    ratingsCount: 18,
    availability: true
  },
  {
    name: "Sunita Rao",
    email: "sunita@gmail.com",
    role: "worker",
    address: "Matunga, Mumbai",
    language: "ta",
    lat: 19.0269,
    lng: 72.8553,
    skills: ["Tutor"],
    experience: 3,
    rate: 300,
    bio: "Home tutor for mathematics, physics, and science (Grade 5 to 10). Speaks Tamil, Hindi, and English fluently. Focus on concepts.",
    verified: false,
    verificationScore: 0,
    verificationTier: "None",
    rating: 4.0,
    ratingsCount: 2,
    availability: true
  }
];

export default function App() {
  const [user, setUser] = useState(null);
  const [language, setLanguage] = useState('en');
  
  // Registration Form States
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regRole, setRegRole] = useState('customer');
  const [regAddress, setRegAddress] = useState('Dadar, Mumbai');
  const [regLang, setRegLang] = useState('en');
  const [regSkill, setRegSkill] = useState('Electrician');
  const [regExp, setRegExp] = useState(2);
  const [regRate, setRegRate] = useState(250);
  const [regBio, setRegBio] = useState('');
  const [regLat, setRegLat] = useState(19.0760);
  const [regLng, setRegLng] = useState(72.8777);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const t = translations[language] || translations.en;

  // Set initial coordinates based on location selection
  useEffect(() => {
    const coords = {
      "Dadar, Mumbai": { lat: 19.0178, lng: 72.8478 },
      "Bandra, Mumbai": { lat: 19.0596, lng: 72.8295 },
      "Kurla, Mumbai": { lat: 19.0728, lng: 72.8826 },
      "Sion, Mumbai": { lat: 19.0375, lng: 72.8633 },
      "Chembur, Mumbai": { lat: 19.0622, lng: 72.8974 },
      "Matunga, Mumbai": { lat: 19.0269, lng: 72.8553 },
    };
    if (coords[regAddress]) {
      setRegLat(coords[regAddress].lat);
      setRegLng(coords[regAddress].lng);
    }
  }, [regAddress]);

  const handleMockLogin = async (mockUser) => {
    setLoading(true);
    setErrorMsg('');
    try {
      // Attempt login
      const loginRes = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: mockUser.email })
      });

      if (loginRes.ok) {
        const loggedUser = await loginRes.json();
        setUser(loggedUser);
        setLanguage(loggedUser.language || 'en');
      } else {
        // If not found in DB (initial startup), register them automatically
        const regRes = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: mockUser.name,
            email: mockUser.email,
            role: mockUser.role,
            language: mockUser.language,
            address: mockUser.address,
            lat: mockUser.lat,
            lng: mockUser.lng,
            skills: mockUser.skills,
            experience: mockUser.experience,
            rate: mockUser.rate,
            bio: mockUser.bio
          })
        });

        if (regRes.ok) {
          const registeredUser = await regRes.json();
          // Update details from AI matching score if it was verified in mock
          if (mockUser.verified) {
            await fetch('/api/proxy/verify', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                userId: registeredUser._id,
                skillCategory: mockUser.skills[0],
                pitchText: mockUser.bio,
                quizScore: mockUser.verificationScore === 89 ? 90 : mockUser.verificationScore === 74 ? 75 : 60
              })
            });
          }
          
          const finalRes = await fetch(`/api/users/${registeredUser._id}`);
          const finalUser = await finalRes.json();
          setUser(finalUser);
          setLanguage(finalUser.language || 'en');
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to log in. Starting without database backend (Local Mock Mode).');
      // If server is not running, login locally anyway for full UI evaluation
      setUser({
        _id: "local_id_" + Math.random().toString(36).substr(2, 9),
        ...mockUser,
        workerProfile: mockUser.role === 'worker' ? {
          skills: mockUser.skills,
          experience: mockUser.experience,
          rate: mockUser.rate,
          rating: mockUser.rating || 4.0,
          ratingsCount: mockUser.ratingsCount || 0,
          bio: mockUser.bio,
          verified: mockUser.verified || false,
          verificationScore: mockUser.verificationScore || 0,
          verificationTier: mockUser.verificationTier || 'None',
          availability: mockUser.availability || true
        } : undefined
      });
      setLanguage(mockUser.language || 'en');
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      if (isRegisterMode) {
        const regRes = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: regName,
            email: regEmail,
            role: regRole,
            language: regLang,
            address: regAddress,
            lat: regLat,
            lng: regLng,
            skills: regRole === 'worker' ? [regSkill] : [],
            experience: regRole === 'worker' ? regExp : 0,
            rate: regRole === 'worker' ? regRate : 0,
            bio: regRole === 'worker' ? regBio : ''
          })
        });

        if (regRes.ok) {
          const registeredUser = await regRes.json();
          setUser(registeredUser);
          setLanguage(registeredUser.language || 'en');
        } else {
          const errData = await regRes.json();
          setErrorMsg(errData.error || 'Registration failed.');
        }
      } else {
        const loginRes = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: regEmail })
        });

        if (loginRes.ok) {
          const loggedUser = await loginRes.json();
          setUser(loggedUser);
          setLanguage(loggedUser.language || 'en');
        } else {
          setErrorMsg('User not found. Use a mock profile below or toggle Sign Up.');
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error. Starting locally with mock settings.');
      // Local Mock
      setUser({
        _id: "local_id_" + Math.random().toString(36).substr(2, 9),
        name: regName || 'User Account',
        email: regEmail,
        role: regRole,
        address: regAddress,
        language: regLang,
        lat: regLat,
        lng: regLng,
        workerProfile: regRole === 'worker' ? {
          skills: [regSkill],
          experience: regExp,
          rate: regRate,
          rating: 4.0,
          ratingsCount: 0,
          bio: regBio,
          verified: false,
          verificationScore: 0,
          verificationTier: 'None',
          availability: true
        } : undefined
      });
      setLanguage(regLang || 'en');
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
  };

  // Force refresh user profile
  const refreshUser = async () => {
    if (!user?._id || user._id.startsWith('local_id_')) return;
    try {
      const res = await fetch(`/api/users/${user._id}`);
      if (res.ok) {
        const data = await res.json();
        setUser(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const simulateRoleSwitch = () => {
    const isCustomer = user.role === 'customer';
    setUser({
      ...user,
      role: isCustomer ? 'worker' : 'customer',
      workerProfile: isCustomer ? (user.workerProfile || {
        skills: ["Electrician"],
        experience: 3,
        rate: 300,
        rating: 4.0,
        ratingsCount: 0,
        bio: "Simulated worker profile from customer view switch.",
        verified: false,
        verificationScore: 0,
        verificationTier: 'None',
        availability: true
      }) : user.workerProfile
    });
  };

  return (
    <div className="app-container">
      {/* Navbar header */}
      <header className="app-header">
        <div className="brand-section">
          <div className="brand-logo-badge">
            <div className="brand-logo-inner">SB</div>
          </div>
          <div className="brand-text">
            <h1>{t.title}</h1>
            <p>{t.subtitle}</p>
          </div>
        </div>

        {user && (
          <div className="header-controls">
            {/* Language Switch */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Languages size={16} className="text-muted" />
              <select 
                className="glass-select" 
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी (Hindi)</option>
                <option value="mr">मराठी (Marathi)</option>
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="bn">বাংলা (Bengali)</option>
              </select>
            </div>

            {/* Quick Switch (convenient for reviewers) */}
            <button className="glass-btn primary" onClick={simulateRoleSwitch} title="Simulate role toggle for evaluation">
              <RefreshCw size={14} /> {t.switchRole}
            </button>

            {/* Logout */}
            <button className="glass-btn" onClick={logout}>
              <LogOut size={14} />
            </button>
          </div>
        )}
      </header>

      {/* Sub bar */}
      {user && (
        <div className="user-switch-bar">
          <div>
            <span>{t.registeredAs}: <strong>{user.name}</strong></span>
            <span className="badge role-badge" style={{ marginLeft: '8px' }}>
              {user.role === 'customer' ? t.roleCustomer : t.roleWorker}
            </span>
          </div>
          <div style={{ display: 'flex', gap: '15px' }}>
            <span>📍 {user.address}</span>
            {user.role === 'worker' && user.workerProfile?.verified && (
              <span className={`badge ${user.workerProfile.verificationTier.toLowerCase()}`}>
                🛡️ AI {user.workerProfile.verificationTier} Rank
              </span>
            )}
          </div>
        </div>
      )}

      {/* Main Container */}
      <main className="main-content">
        {!user ? (
          <div>
            {/* Landing Intro */}
            <div style={{ textAlign: 'center', maxWidth: '800px', margin: '0 auto 3rem' }}>
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '2.5rem', fontWeight: 800, marginBottom: '10px', background: 'linear-gradient(135deg, var(--accent-saffron), var(--text-main), var(--accent-green))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                Bridging the Gap for India's Skilled Force
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', lineHeight: '1.6' }}>
                {t.tagline} Multilingual, AI-verified, and proximity-matched.
              </p>
            </div>

            {/* Form and Mock Selector grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '3rem', maxWidth: '1100px', margin: '0 auto' }}>
              
              {/* Form */}
              <div className="auth-wrapper" style={{ margin: 0, width: '100%', maxWidth: 'none' }}>
                <h2>{isRegisterMode ? 'Professional & Customer Sign Up' : 'Sign In to SkillBridge'}</h2>
                <p>{isRegisterMode ? 'Access consistent work opportunities or hire trusted pros' : 'Enter your registered email to continue'}</p>

                {errorMsg && (
                  <div style={{ background: 'rgba(239, 68, 68, 0.08)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)', padding: '10px', borderRadius: '8px', marginBottom: '1.2rem', fontSize: '0.8rem' }}>
                    {errorMsg}
                  </div>
                )}

                <form onSubmit={handleFormSubmit}>
                  {isRegisterMode && (
                    <div className="form-group">
                      <label>Full Name</label>
                      <input 
                        type="text" 
                        required 
                        className="glass-input" 
                        placeholder="Rajesh Kumar"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                      />
                    </div>
                  )}

                  <div className="form-group">
                    <label>Email Address</label>
                    <input 
                      type="email" 
                      required 
                      className="glass-input" 
                      placeholder="rajesh@gmail.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                    />
                  </div>

                  {isRegisterMode && (
                    <>
                      <div className="form-group">
                        <label>Preferred Language</label>
                        <select className="glass-select" style={{ width: '100%' }} value={regLang} onChange={(e) => setRegLang(e.target.value)}>
                          <option value="en">English</option>
                          <option value="hi">हिन्दी (Hindi)</option>
                          <option value="mr">मराठी (Marathi)</option>
                          <option value="ta">தமிழ் (Tamil)</option>
                          <option value="bn">বাংলা (Bengali)</option>
                        </select>
                      </div>

                      <div className="form-group">
                        <label>Location / Area in Mumbai</label>
                        <select className="glass-select" style={{ width: '100%' }} value={regAddress} onChange={(e) => setRegAddress(e.target.value)}>
                          <option value="Dadar, Mumbai">Dadar, Mumbai</option>
                          <option value="Bandra, Mumbai">Bandra, Mumbai</option>
                          <option value="Kurla, Mumbai">Kurla, Mumbai</option>
                          <option value="Sion, Mumbai">Sion, Mumbai</option>
                          <option value="Chembur, Mumbai">Chembur, Mumbai</option>
                          <option value="Matunga, Mumbai">Matunga, Mumbai</option>
                        </select>
                      </div>

                      <div className="form-group">
                        <label>Register as</label>
                        <div className="role-selector">
                          <div 
                            className={`role-option ${regRole === 'customer' ? 'active' : ''}`}
                            onClick={() => setRegRole('customer')}
                          >
                            <Users size={20} />
                            <span>{t.roleCustomer}</span>
                          </div>
                          <div 
                            className={`role-option ${regRole === 'worker' ? 'active' : ''}`}
                            onClick={() => setRegRole('worker')}
                          >
                            <UserCheck size={20} />
                            <span>{t.roleWorker}</span>
                          </div>
                        </div>
                      </div>

                      {regRole === 'worker' && (
                        <div style={{ background: 'rgba(255,255,255,0.01)', padding: '1.2rem', borderRadius: '12px', border: '1px solid var(--border-glass)', marginBottom: '1.2rem' }}>
                          <h4 style={{ fontSize: '0.85rem', marginBottom: '12px', color: 'var(--accent-blue)' }}>Professional Details</h4>
                          
                          <div className="form-group">
                            <label>Primary Skill</label>
                            <select className="glass-select" style={{ width: '100%' }} value={regSkill} onChange={(e) => setRegSkill(e.target.value)}>
                              <option value="Electrician">Electrician</option>
                              <option value="Plumber">Plumber</option>
                              <option value="Carpenter">Carpenter</option>
                              <option value="Tutor">Tutor</option>
                              <option value="Technician">Technician</option>
                            </select>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                            <div className="form-group">
                              <label>Experience (Years)</label>
                              <input type="number" min="0" max="40" className="glass-input" value={regExp} onChange={(e) => setRegExp(parseInt(e.target.value))} />
                            </div>
                            <div className="form-group">
                              <label>Rate (INR/hr)</label>
                              <input type="number" min="50" step="10" className="glass-input" value={regRate} onChange={(e) => setRegRate(parseInt(e.target.value))} />
                            </div>
                          </div>

                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Short Pitch / Bio</label>
                            <textarea className="glass-input" rows="2" placeholder="Briefly describe your skill specialization..." value={regBio} onChange={(e) => setRegBio(e.target.value)} />
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  <button type="submit" className="glass-btn primary" style={{ width: '100%', padding: '0.8rem', marginTop: '1rem' }} disabled={loading}>
                    {loading ? 'Processing...' : isRegisterMode ? 'Create Account' : 'Sign In'}
                  </button>
                </form>

                <p style={{ marginTop: '1.5rem', fontSize: '0.85rem' }}>
                  {isRegisterMode ? 'Already have an account?' : "Don't have an account yet?"}{' '}
                  <span 
                    style={{ color: 'var(--accent-blue)', cursor: 'pointer', fontWeight: 600 }}
                    onClick={() => setIsRegisterMode(!isRegisterMode)}
                  >
                    {isRegisterMode ? 'Log In' : 'Sign Up'}
                  </span>
                </p>
              </div>

              {/* Sample Profile Selectors (Premium UX) */}
              <div style={{ background: 'var(--bg-card)', padding: '2rem', border: '1px solid var(--border-glass)', borderRadius: 'var(--border-radius-lg)', boxShadow: 'var(--shadow-premium)', height: 'fit-content' }}>
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <ShieldCheck style={{ color: 'var(--accent-green)' }} /> Quick Evaluation Accounts
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
                  Select one of our prepared profiles to instantly evaluate the matching algorithms, multilingual UI, and AI skill verification center.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Customers</p>
                  {MOCK_ACCOUNTS.filter(a => a.role === 'customer').map(acc => (
                    <button 
                      key={acc.email} 
                      className="glass-btn" 
                      style={{ width: '100%', justifyContent: 'flex-start', padding: '12px 16px' }}
                      onClick={() => handleMockLogin(acc)}
                    >
                      <Users size={16} className="text-blue" style={{ color: 'var(--accent-blue)' }} />
                      <div style={{ textAlign: 'left', marginLeft: '10px' }}>
                        <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{acc.name} (Customer)</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Location: {acc.address} | Lang: {acc.language.toUpperCase()}</div>
                      </div>
                    </button>
                  ))}

                  <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '10px' }}>Service Professionals</p>
                  {MOCK_ACCOUNTS.filter(a => a.role === 'worker').map(acc => (
                    <button 
                      key={acc.email} 
                      className="glass-btn" 
                      style={{ width: '100%', justifyContent: 'flex-start', padding: '12px 16px' }}
                      onClick={() => handleMockLogin(acc)}
                    >
                      <UserCheck size={16} className="text-accent" style={{ color: 'var(--accent-saffron)' }} />
                      <div style={{ textAlign: 'left', marginLeft: '10px', width: '100%' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{acc.name} ({acc.skills[0]})</span>
                          <span className={`badge ${acc.verificationTier.toLowerCase()}`} style={{ fontSize: '0.6rem' }}>
                            {acc.verificationTier}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          Exp: {acc.experience} yrs | Rate: ₹{acc.rate}/hr | Lang: {acc.language.toUpperCase()}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="dashboard-grid">
            
            {/* Sidebar Profile details */}
            <div className="profile-card">
              <div className="profile-header">
                <div className="avatar-placeholder">
                  {user.name.charAt(0)}
                </div>
                <div className="profile-info">
                  <h3>{user.name}</h3>
                  <p>{user.email}</p>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Role:</span>
                  <span className="badge role-badge">{user.role === 'customer' ? t.roleCustomer : t.roleWorker}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Preferred Language:</span>
                  <strong>{user.language?.toUpperCase() || 'EN'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Area:</span>
                  <strong>{user.address}</strong>
                </div>
              </div>

              {user.role === 'worker' && user.workerProfile && (
                <div style={{ borderTop: '1px solid var(--border-glass)', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem' }}>
                  <h4 style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Professional Stats</h4>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Skills:</span>
                    <strong>{user.workerProfile.skills?.join(', ')}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Experience:</span>
                    <strong>{user.workerProfile.experience} {t.experience}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Hourly Rate:</span>
                    <strong>₹{user.workerProfile.rate} {t.rateHour}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Avg Rating:</span>
                    <strong style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--tier-gold)' }}>
                      <Star size={14} fill="currentColor" /> {user.workerProfile.rating}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Verified Badge:</span>
                    <span className={`badge ${user.workerProfile.verificationTier.toLowerCase()}`}>
                      {user.workerProfile.verificationTier}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '6px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Biography:</span>
                    <p style={{ color: 'var(--text-main)', fontSize: '0.8rem', fontStyle: 'italic', lineHeight: '1.4' }}>
                      "{user.workerProfile.bio}"
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Dashboard panels */}
            <div>
              {user.role === 'customer' ? (
                <CustomerDashboard customer={user} refreshUser={refreshUser} lang={language} />
              ) : (
                <WorkerDashboard worker={user} refreshWorker={refreshUser} lang={language} />
              )}
            </div>

          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <p>© 2026 SkillBridge India. AI-Powered Trust & Digital Onboarding Platform.</p>
        <p style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginTop: '4px' }}>Connecting plumbers, electricians, carpenters, tutors, and technicians across India in regional languages.</p>
      </footer>
    </div>
  );
}
