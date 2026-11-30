import { Schema, model, Document } from 'mongoose';

export type SupportTicketCategory =
  | 'order'
  | 'payment'
  | 'shipping'
  | 'return'
  | 'account'
  | 'other';

export type SupportTicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

export interface ISupportTicket extends Document {
  ticketCode: string;
  userId?: Schema.Types.ObjectId | null;
  name: string;
  email: string;
  orderId?: Schema.Types.ObjectId | null;
  orderCode?: string;
  category: SupportTicketCategory;
  subject: string;
  message: string;
  status: SupportTicketStatus;
  adminReply?: string;
  repliedAt?: Date | null;
  repliedBy?: Schema.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const SupportTicketSchema = new Schema<ISupportTicket>(
  {
    ticketCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, lowercase: true, trim: true, maxlength: 160 },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order', default: null },
    orderCode: { type: String, trim: true, maxlength: 40 },
    category: {
      type: String,
      enum: ['order', 'payment', 'shipping', 'return', 'account', 'other'],
      default: 'other',
      required: true,
    },
    subject: { type: String, required: true, trim: true, maxlength: 180 },
    message: { type: String, required: true, trim: true, maxlength: 3000 },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved', 'closed'],
      default: 'open',
      required: true,
    },
    adminReply: { type: String, trim: true, maxlength: 3000 },
    repliedAt: { type: Date, default: null },
    repliedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  {
    timestamps: true,
  }
);

SupportTicketSchema.index({ userId: 1, createdAt: -1 });
SupportTicketSchema.index({ status: 1, createdAt: -1 });
SupportTicketSchema.index({ email: 1, ticketCode: 1 });

export const SupportTicket = model<ISupportTicket>('SupportTicket', SupportTicketSchema);
