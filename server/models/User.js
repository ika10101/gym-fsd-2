import mongoose from 'mongoose';

// Saved nutrition details, so the calculator is pre-filled next time.
const profileSchema = new mongoose.Schema({
  weightKg: Number,
  heightCm: Number,
  age: Number,
  sex: { type: String, enum: ['male', 'female'] },
  activity: String,
  goal: String,
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  profile: { type: profileSchema, default: () => ({}) },
}, { timestamps: true });

userSchema.methods.toJSON = function toJSON() {
  return { id: this._id.toString(), name: this.name, email: this.email, profile: this.profile ?? {} };
};

export const User = mongoose.models.User ?? mongoose.model('User', userSchema);
