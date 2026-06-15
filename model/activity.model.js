import mongoose from 'mongoose';

const logSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User', // Optional: Link to a user if the log is user-specific
  },
  event: {
    type: String,
    required: true,
    default: 'System Event',
  },
  message: {
    type: String,
    required: true,
  },
  data: {
    type: Object, // Can store any additional data related to the event
  },
  status: {
    type: String,
    enum: ['Success', 'Failure', 'Pending'],
    default: 'Success',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

export default mongoose.model('ActivityLog', logSchema);

   
