import mongoose from 'mongoose';

const setSchema = new mongoose.Schema({
  reps: { type: Number, required: true, min: 1, max: 1000 },
  weight: { type: Number, min: 0, max: 1000, default: 0 },
}, { _id: false });

const exerciseSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  sets: { type: [setSchema], validate: (v) => v.length > 0 },
}, { _id: false });

const workoutSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  date: { type: String, required: true }, // local YYYY-MM-DD, so time zones never shift it
  title: { type: String, default: 'Workout', trim: true, maxlength: 60 },
  duration: { type: Number, min: 0, max: 600, default: null },
  notes: { type: String, default: '', maxlength: 500 },
  exercises: { type: [exerciseSchema], validate: (v) => v.length > 0 },
}, { timestamps: true });

workoutSchema.index({ user: 1, date: 1 });

workoutSchema.methods.toJSON = function toJSON() {
  const { _id, date, title, duration, notes, exercises } = this;
  return { id: _id.toString(), date, title, duration, notes, exercises };
};

export const Workout = mongoose.models.Workout ?? mongoose.model('Workout', workoutSchema);
