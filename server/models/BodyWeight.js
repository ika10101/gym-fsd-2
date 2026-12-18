import mongoose from 'mongoose';

const bodyWeightSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true },
  kg: { type: Number, required: true, min: 25, max: 350 },
});

// One entry per user per day.
bodyWeightSchema.index({ user: 1, date: 1 }, { unique: true });

bodyWeightSchema.methods.toJSON = function toJSON() {
  return { date: this.date, kg: this.kg };
};

export const BodyWeight = mongoose.models.BodyWeight ?? mongoose.model('BodyWeight', bodyWeightSchema);
