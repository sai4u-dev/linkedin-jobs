import fs from 'node:fs'
import path from 'node:path'
import mongoose from 'mongoose'
import { connectDb } from './db.js'
import { Job } from './models/Job.js'
import { Dataset } from './models/Dataset.js'
import { normalizeListing, mergeSearches, deriveDateString } from './seed.js'

const DEFAULT_FILES = ['new_job_listings.json']

function readSource(file) {
  const sourcePath = path.resolve(file)
  if (!fs.existsSync(sourcePath)) {
    throw new Error(`Source file not found: ${sourcePath}`)
  }
  return JSON.parse(fs.readFileSync(sourcePath, 'utf8'))
}

async function run() {
  const files = process.argv.slice(2).length ? process.argv.slice(2) : DEFAULT_FILES

  await connectDb()
  console.log('Connected to MongoDB')

  const minOrderDoc = await Job.findOne({}).sort({ order: 1 }).select('order').lean()
  let minOrder = minOrderDoc?.order ?? 1
  let inserted = 0
  let skipped = 0
  let latestRaw = null
  let latestFile = ''
  const collectedSearches = []

  for (const file of files) {
    const raw = readSource(file)
    const sourceName = path.basename(file)
    const listings = Array.isArray(raw.listings) ? raw.listings : []
    const byUrl = new Map()

    for (const listing of listings) {
      const doc = normalizeListing(listing, sourceName)
      if (!doc.posted_at || !doc.posted_date || !doc.posted_date_approx) {
        skipped += 1
        continue
      }
      if (!byUrl.has(doc.job_url)) byUrl.set(doc.job_url, doc)
    }

    const docs = [...byUrl.values()]
    const existing = await Job.find({ job_url: { $in: docs.map((doc) => doc.job_url) } })
      .select('job_url')
      .lean()
    const existingUrls = new Set(existing.map((doc) => doc.job_url))
    const newDocs = docs.filter((doc) => !existingUrls.has(doc.job_url))

    newDocs.forEach((doc, index) => {
      doc.order = minOrder - newDocs.length + index
    })

    if (newDocs.length) {
      await Job.insertMany(newDocs, { ordered: true })
      inserted += newDocs.length
      minOrder -= newDocs.length
    }

    skipped += docs.length - newDocs.length
    collectedSearches.push(raw)

    if (!latestRaw || new Date(raw.collected_at) >= new Date(latestRaw.collected_at)) {
      latestRaw = raw
      latestFile = sourceName
    }
  }

  const totalJobs = await Job.countDocuments({})
  const fresherJobs = await Job.countDocuments({ listing_type: 'fresher' })

  if (latestRaw) {
    const existingDataset = await Dataset.findOne({ key: 'default' }).lean()
    const mergedSearches = mergeSearches([
      ...collectedSearches.slice().reverse().map((raw) => ({ raw })),
      { raw: existingDataset || { searches: [] } },
    ])

    await Dataset.findOneAndUpdate(
      { key: 'default' },
      {
        key: 'default',
        collected_at: latestRaw.collected_at || '',
        collected_date: deriveDateString(latestRaw.collected_at),
        timezone: latestRaw.timezone || existingDataset?.timezone || '',
        filters: latestRaw.filters || existingDataset?.filters || {},
        source_reference: latestRaw.source_reference || latestFile,
        posting_time_note: latestRaw.posting_time_note || '',
        searches: mergedSearches,
        result_count: totalJobs - fresherJobs,
        scope_note: latestRaw.scope_note || '',
        source_file: latestFile,
        seeded_at: new Date(),
      },
      { upsert: true }
    )
  }

  console.log(`Imported ${inserted} new listings, skipped ${skipped} invalid/duplicate rows`)
  console.log(`Database now holds ${totalJobs} listings (${fresherJobs} freshers)`)
  console.log(`Database: ${mongoose.connection.name}`)

  await mongoose.disconnect()
}

run().catch(async (error) => {
  console.error('Import failed:', error.message)
  await mongoose.disconnect().catch(() => {})
  process.exit(1)
})
