import mongoose from 'mongoose'

const bookmarkSchema = new mongoose.Schema(
  {
    user: { type: String, required: true, index: true },
    job_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    job_url: { type: String, default: '' },
  },
  { timestamps: true }
)

bookmarkSchema.index({ user: 1, job_id: 1 }, { unique: true })

export const Bookmark = mongoose.model('Bookmark', bookmarkSchema)
