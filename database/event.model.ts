import { model, models, Schema, type Model } from "mongoose"

export interface IEvent {
  title: string
  slug: string
  description: string
  overview: string
  image: string
  venue: string
  location: string
  date: string
  time: string
  mode: string
  audience: string
  agenda: string[]
  organizer: string
  tags: string[]
  createdAt?: Date
  updatedAt?: Date
}

type EventStringField =
  | "title"
  | "description"
  | "overview"
  | "image"
  | "venue"
  | "location"
  | "date"
  | "time"
  | "mode"
  | "audience"
  | "organizer"

const REQUIRED_STRING_FIELDS: EventStringField[] = [
  "title",
  "description",
  "overview",
  "image",
  "venue",
  "location",
  "date",
  "time",
  "mode",
  "audience",
  "organizer",
]

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")

const normalizeDateToIso = (value: string): string => {
  const parsedDate = new Date(value)

  if (Number.isNaN(parsedDate.getTime())) {
    throw new Error("Invalid date format. Please provide a valid date value.")
  }

  return parsedDate.toISOString()
}

const normalizeTime = (value: string): string => {
  const trimmed = value.trim()

  const twelveHourMatch = trimmed.match(
    /^(\d{1,2}):([0-5]\d)\s*([AaPp][Mm])$/
  )
  if (twelveHourMatch) {
    const hours = Number.parseInt(twelveHourMatch[1], 10)
    const minutes = twelveHourMatch[2]
    const period = twelveHourMatch[3].toUpperCase()

    if (hours < 1 || hours > 12) {
      throw new Error("Invalid 12-hour time value.")
    }

    const normalizedHours = (hours % 12) + (period === "PM" ? 12 : 0)
    return `${normalizedHours.toString().padStart(2, "0")}:${minutes}`
  }

  const twentyFourHourMatch = trimmed.match(/^([01]?\d|2[0-3]):([0-5]\d)$/)
  if (twentyFourHourMatch) {
    const hours = twentyFourHourMatch[1].padStart(2, "0")
    const minutes = twentyFourHourMatch[2]
    return `${hours}:${minutes}`
  }

  throw new Error(
    "Invalid time format. Use HH:mm (24-hour) or h:mm AM/PM format."
  )
}

const eventSchema = new Schema<IEvent>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, trim: true },
    description: { type: String, required: true, trim: true },
    overview: { type: String, required: true, trim: true },
    image: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    date: { type: String, required: true, trim: true },
    time: { type: String, required: true, trim: true },
    mode: { type: String, required: true, trim: true },
    audience: { type: String, required: true, trim: true },
    agenda: {
      type: [String],
      required: true,
      validate: {
        validator: (items: string[]): boolean =>
          Array.isArray(items) &&
          items.length > 0 &&
          items.every((item) => isNonEmptyString(item)),
        message: "Agenda must contain at least one non-empty item.",
      },
    },
    organizer: { type: String, required: true, trim: true },
    tags: {
      type: [String],
      required: true,
      validate: {
        validator: (items: string[]): boolean =>
          Array.isArray(items) &&
          items.length > 0 &&
          items.every((item) => isNonEmptyString(item)),
        message: "Tags must contain at least one non-empty item.",
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
)

eventSchema.index({ slug: 1 }, { unique: true })

eventSchema.pre("save", function () {
  // Enforce required non-empty string fields before persistence.
  for (const field of REQUIRED_STRING_FIELDS) {
    const value = this[field]
    if (!isNonEmptyString(value)) {
      throw new Error(`${field} is required and cannot be empty.`)
    }
    this[field] = value.trim()
  }

  if (!Array.isArray(this.agenda) || this.agenda.length === 0) {
    throw new Error("agenda is required and must contain at least one item.")
  }
  this.agenda = this.agenda.map((item) => {
    if (!isNonEmptyString(item)) {
      throw new Error("agenda items must be non-empty strings.")
    }
    return item.trim()
  })

  if (!Array.isArray(this.tags) || this.tags.length === 0) {
    throw new Error("tags is required and must contain at least one item.")
  }
  this.tags = this.tags.map((item) => {
    if (!isNonEmptyString(item)) {
      throw new Error("tags items must be non-empty strings.")
    }
    return item.trim()
  })

  // Regenerate slug only when the title changes.
  if (this.isModified("title")) {
    this.slug = slugify(this.title)
    if (!this.slug) {
      throw new Error("Unable to generate a valid slug from title.")
    }
  }

  // Normalize date/time values to a predictable storage format.
  if (this.isModified("date")) {
    this.date = normalizeDateToIso(this.date)
  }
  if (this.isModified("time")) {
    this.time = normalizeTime(this.time)
  }
})

const Event = (models.Event as Model<IEvent>) || model<IEvent>("Event", eventSchema)

export default Event
