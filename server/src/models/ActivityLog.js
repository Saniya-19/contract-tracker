import mongoose from 'mongoose';
import ACTION from '../utils/activityActions.js';

const activityLogSchema = new mongoose.Schema(
  {
    contract: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Contract',
      required: [true, 'Contract reference is required'],
    },
    milestone: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Milestone',
      default: null,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Actor is required'],
    },
    actorRole: {
      type: String,
      enum: {
        values: ['freelancer', 'client', 'system'],
        message: 'actorRole must be one of: freelancer, client, system',
      },
      required: [true, 'Actor role is required'],
    },
    action: {
      type: String,
      enum: {
        values: Object.values(ACTION),
        message: 'Invalid action constant',
      },
      required: [true, 'Action is required'],
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      maxlength: [300, 'Message cannot exceed 300 characters'],
    },
    /**
     * Small, useful details: amounts, from/to statuses, revision round, etc.
     * Never store secrets here.
     */
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    // createdAt only — this is an append-only log; updatedAt is not needed.
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Optimise queries that list a contract's activity newest-first.
activityLogSchema.index({ contract: 1, createdAt: -1 });

// ── Append-only guard ──────────────────────────────────────────────────────
// Throw if any caller tries to update or delete an ActivityLog document
// through the model. This enforces the append-only invariant at the schema level.

activityLogSchema.pre('updateOne', function () {
  throw new Error('ActivityLog is append-only: updateOne is not allowed');
});

activityLogSchema.pre('findOneAndUpdate', function () {
  throw new Error('ActivityLog is append-only: findOneAndUpdate is not allowed');
});

activityLogSchema.pre('deleteOne', function () {
  throw new Error('ActivityLog is append-only: deleteOne is not allowed');
});

activityLogSchema.pre('findOneAndDelete', function () {
  throw new Error('ActivityLog is append-only: findOneAndDelete is not allowed');
});

// Clean JSON and Object output representations
activityLogSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

activityLogSchema.set('toObject', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
export default ActivityLog;
