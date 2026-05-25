import { model, models, Schema, Types, type Model } from "mongoose"
import Event from "./event.model"

export interface IBooking {
  eventId: Types.ObjectId
  email: string
  createdAt?: Date
  updatedAt?: Date
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const bookingSchema = new Schema<IBooking>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      validate: {
        validator: (value: string): boolean => EMAIL_REGEX.test(value),
        message: "Please provide a valid email address.",
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
)

bookingSchema.index({ eventId: 1 })

bookingSchema.pre("save", async function () {
  // Normalize and validate the email before writing to the database.
  this.email = this.email.trim().toLowerCase()
  if (!EMAIL_REGEX.test(this.email)) {
    throw new Error("Invalid email format.")
  }

  // Guard referential integrity by ensuring the target event exists.
  if (this.isModified("eventId")) {
    const eventExists = await Event.exists({ _id: this.eventId })
    if (!eventExists) {
      throw new Error("Referenced event does not exist.")
    }
  }
})

const Booking =
  (models.Booking as Model<IBooking>) || model<IBooking>("Booking", bookingSchema)

export default Booking
