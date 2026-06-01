import express from 'express';
import axios from 'axios';
import { User, Booking, Review } from './models.js';

const router = express.Router();
const PYTHON_SERVICE_URL = 'http://localhost:8000';

// Register User
router.post('/auth/register', async (req, res) => {
  try {
    const { name, email, role, language, address, skills, experience, rate, bio, lat, lng } = req.body;
    
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const workerProfile = role === 'worker' ? {
      skills: skills || [],
      experience: experience || 0,
      rate: rate || 0,
      bio: bio || '',
      verified: false,
      verificationScore: 0,
      verificationTier: 'None',
      availability: true
    } : undefined;

    const user = new User({
      name,
      email,
      role,
      language,
      address,
      lat: lat || 19.0760,
      lng: lng || 72.8777,
      workerProfile
    });

    await user.save();
    res.status(201).json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Login User
router.post('/auth/login', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ error: 'User not found. Please sign up.' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get User Profile
router.get('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update Profile
router.put('/users/:id', async (req, res) => {
  try {
    const { name, language, address, skills, experience, rate, bio, availability, lat, lng } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found' });

    user.name = name || user.name;
    user.language = language || user.language;
    user.address = address || user.address;
    if (lat) user.lat = lat;
    if (lng) user.lng = lng;

    if (user.role === 'worker' && user.workerProfile) {
      if (skills) user.workerProfile.skills = skills;
      if (experience !== undefined) user.workerProfile.experience = experience;
      if (rate !== undefined) user.workerProfile.rate = rate;
      if (bio !== undefined) user.workerProfile.bio = bio;
      if (availability !== undefined) user.workerProfile.availability = availability;
    }

    await user.save();
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get All Workers
router.get('/workers', async (req, res) => {
  try {
    const workers = await User.find({ role: 'worker' });
    res.json(workers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Bookings - Create
router.post('/bookings', async (req, res) => {
  try {
    const { customerId, workerId, service, description, price, address, scheduledDate } = req.body;
    const booking = new Booking({
      customer: customerId,
      worker: workerId,
      service,
      description,
      price,
      address,
      scheduledDate: scheduledDate || new Date()
    });
    await booking.save();
    res.status(201).json(booking);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Bookings - Get Customer Bookings
router.get('/bookings/customer/:id', async (req, res) => {
  try {
    const bookings = await Booking.find({ customer: req.params.id }).populate('worker');
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Bookings - Get Worker Bookings
router.get('/bookings/worker/:id', async (req, res) => {
  try {
    const bookings = await Booking.find({ worker: req.params.id }).populate('customer');
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Bookings - Update Booking Status (Accept, Complete, Cancel, Pay)
router.put('/bookings/:id', async (req, res) => {
  try {
    const { status, paymentStatus } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });

    if (status) booking.status = status;
    if (paymentStatus) booking.paymentStatus = paymentStatus;

    await booking.save();
    res.json(booking);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reviews - Post Review
router.post('/reviews', async (req, res) => {
  try {
    const { bookingId, customerId, workerId, rating, comment } = req.body;
    const review = new Review({
      booking: bookingId,
      customer: customerId,
      worker: workerId,
      rating,
      comment
    });
    await review.save();

    // Update worker average rating and counts
    const worker = await User.findById(workerId);
    if (worker && worker.workerProfile) {
      const currentRating = worker.workerProfile.rating || 0;
      const count = worker.workerProfile.ratingsCount || 0;
      
      const newCount = count + 1;
      const newRating = ((currentRating * count) + rating) / newCount;

      worker.workerProfile.rating = Math.round(newRating * 10) / 10;
      worker.workerProfile.ratingsCount = newCount;
      await worker.save();
    }

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// AI Proxies
// Worker Verification Pitch or Quiz Submission
router.post('/proxy/verify', async (req, res) => {
  try {
    const { userId, skillCategory, pitchText, quizScore } = req.body;
    
    // Call FastAPI service
    let aiResponse;
    try {
      const response = await axios.post(`${PYTHON_SERVICE_URL}/api/ai/verify-skill`, {
        skill_category: skillCategory,
        pitch_text: pitchText || '',
        quiz_score: quizScore || 0
      });
      aiResponse = response.data;
    } catch (aiErr) {
      console.warn("Python AI Service not responding. Using graceful fallback.");
      // Fallback AI calculation
      const score = Math.min(100, Math.round((quizScore || 50) + (pitchText ? pitchText.length / 5 : 20)));
      let tier = 'None';
      if (score >= 85) tier = 'Gold';
      else if (score >= 70) tier = 'Silver';
      else if (score >= 50) tier = 'Bronze';
      
      aiResponse = {
        score,
        tier,
        verified: score >= 50,
        feedback: "Verification computed with fallback. Express your skill in detail to get Gold tier."
      };
    }

    // Save to database
    const worker = await User.findById(userId);
    if (worker && worker.workerProfile) {
      worker.workerProfile.verified = aiResponse.verified;
      worker.workerProfile.verificationScore = aiResponse.score;
      worker.workerProfile.verificationTier = aiResponse.tier;
      if (pitchText) worker.workerProfile.pitchCompleted = true;
      if (quizScore !== undefined) worker.workerProfile.quizCompleted = true;
      await worker.save();
    }

    res.json({ user: worker, aiReport: aiResponse });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Semantic Matching and Search
router.post('/proxy/match', async (req, res) => {
  try {
    const { query, customerLocation, language } = req.body;
    const workers = await User.find({ role: 'worker', 'workerProfile.availability': true });

    // Format workers list for Python NLP matching
    const pythonWorkers = workers.map(w => ({
      id: w._id.toString(),
      name: w.name,
      skills: w.workerProfile.skills,
      experience: w.workerProfile.experience,
      rate: w.workerProfile.rate,
      rating: w.workerProfile.rating,
      verified: w.workerProfile.verified,
      verificationTier: w.workerProfile.verificationTier,
      bio: w.workerProfile.bio,
      address: w.address,
      lat: w.lat,
      lng: w.lng,
      language: w.language
    }));

    try {
      const response = await axios.post(`${PYTHON_SERVICE_URL}/api/ai/match-workers`, {
        query: query || '',
        customer_location: customerLocation || 'Mumbai',
        language: language || 'en',
        workers: pythonWorkers
      });
      
      // The FastAPI endpoint returns sorted IDs and match scores. We will reconstruct the results.
      const rankedMatches = response.data.matches;
      const matchedWorkers = rankedMatches.map(match => {
        const workerObj = workers.find(w => w._id.toString() === match.worker_id);
        return {
          worker: workerObj,
          score: match.score,
          matchDetails: match.details
        };
      });

      res.json({ matches: matchedWorkers });
    } catch (aiErr) {
      console.warn("Python AI Matching not responding. Using fallback sorting.");
      // Fallback matching logic: simple keyword contains & distance ranking
      const queryLower = (query || '').toLowerCase();
      const matched = workers.map(w => {
        let score = 50; // baseline
        let reasons = ['Available provider'];

        // Skill category matching
        const skillMatch = w.workerProfile.skills.some(s => queryLower.includes(s.toLowerCase()));
        if (skillMatch) {
          score += 30;
          reasons.push('Skills match your query');
        }
        
        // Trust and Verification
        if (w.workerProfile.verified) {
          score += w.workerProfile.verificationTier === 'Gold' ? 15 : w.workerProfile.verificationTier === 'Silver' ? 10 : 5;
          reasons.push(`${w.workerProfile.verificationTier} Verified Profile`);
        }

        // Language matching
        if (w.language === language) {
          score += 5;
          reasons.push('Speaks preferred language');
        }

        return {
          worker: w,
          score,
          matchDetails: {
            score,
            reasons
          }
        };
      }).sort((a, b) => b.score - a.score);

      res.json({ matches: matched });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Translation/Voice Help proxy
router.post('/proxy/translate', async (req, res) => {
  try {
    const { audioText, sourceLang } = req.body;
    try {
      const response = await axios.post(`${PYTHON_SERVICE_URL}/api/ai/translate-voice`, {
        audio_text: audioText,
        source_lang: sourceLang
      });
      res.json(response.data);
    } catch (aiErr) {
      res.json({
        translated_text: audioText, // Echo fallback
        english_translation: audioText,
        detected_intent: "voice_search",
        confidence: 0.7
      });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
