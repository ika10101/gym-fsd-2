import mongoose from 'mongoose';
import { WEEKDAYS } from '../lib/planner.js';

const itemSchema = new mongoose.Schema({
  exerciseId: String,
  name: { type: String, required: true, maxlength: 80 },
  muscle: String,
  sets: { type: Number, min: 1, max: 20, default: 3 },
  reps: { type: String, maxlength: 12, default: '10' },
  rest: { type: Number, min: 0, max: 600, default: 60 },
}, { _id: false });

const daySchema = new mongoose.Schema({
  title: { type: String, default: 'Rest', maxlength: 40 },
  items: { type: [itemSchema], default: [] },
}, { _id: false });

// One weekly plan per user: a day object for Monday to Sunday.
const days = Object.fromEntries(WEEKDAYS.map((d) => [d, { type: daySchema, default: () => ({}) }]));

const planSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  days,
  summary: { type: mongoose.Schema.Types.Mixed, default: null },
}, { timestamps: true });

planSchema.methods.toJSON = function toJSON() {
  return {
    plan: Object.fromEntries(WEEKDAYS.map((d) => [d, { title: this.days[d]?.title ?? 'Rest', items: this.days[d]?.items ?? [] }])),
    summary: this.summary ?? null,
    updatedAt: this.updatedAt,
  };
};

export const Plan = mongoose.models.Plan ?? mongoose.model('Plan', planSchema);
