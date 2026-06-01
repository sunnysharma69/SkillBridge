import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  role: { type: String, enum: ['worker', 'customer'], required: true },
  language: { type: String, default: 'en' },
  address: { type: String, default: 'Mumbai, India' },
  lat: { type: Number, default: 19.0760 },
  lng: { type: Number, default: 72.8777 },
  workerProfile: {
    skills: [{ type: String }],
    experience: { type: Number, default: 0 },
    rate: { type: Number, default: 0 },
    rating: { type: Number, default: 4.0 },
    ratingsCount: { type: Number, default: 0 },
    bio: { type: String, default: '' },
    verified: { type: Boolean, default: false },
    verificationScore: { type: Number, default: 0 },
    verificationTier: { type: String, enum: ['None', 'Bronze', 'Silver', 'Gold'], default: 'None' },
    availability: { type: Boolean, default: true },
    quizCompleted: { type: Boolean, default: false },
    pitchCompleted: { type: Boolean, default: false }
  }
}, { timestamps: true });

const bookingSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  worker: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  service: { type: String, required: true },
  description: { type: String },
  scheduledDate: { type: Date, default: Date.now },
  status: { 
    type: String, 
    enum: ['pending', 'accepted', 'completed', 'cancelled'], 
    default: 'pending' 
  },
  price: { type: Number, required: true },
  paymentStatus: { type: String, enum: ['pending', 'paid'], default: 'pending' },
  address: { type: String, required: true }
}, { timestamps: true });

const reviewSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  worker: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String }
}, { timestamps: true });

export const User = mongoose.model('User', userSchema);
export const Booking = mongoose.model('Booking', bookingSchema);
export const Review = mongoose.model('Review', reviewSchema);
