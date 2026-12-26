import express, { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import type { EnquiryReceipt } from '../../shared/contracts';
import { AppError } from '../errors';
import type { EnquiryService } from '../services/enquiryService';

export interface RateLimitOptions {
  windowMs: number;
  /** Attempts allowed per IP address in each window, including failed ones. */
  max: number;
}

export function enquiryRoutes(enquiries: EnquiryService, { windowMs, max }: RateLimitOptions): Router {
  const router = Router();

  router.post(
    '/enquiries',
    // First, so that blocked requests cost us as little as possible.
    rateLimit({
      windowMs,
      limit: max,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler: (_req, _res, next) =>
        next(new AppError('RATE_LIMITED', 'Too many enquiries. Please try again later.')),
    }),
    express.json({ limit: '16kb' }),
    async (req, res) => {
      const receipt = await enquiries.submit(req.body);
      res.status(201).json(receipt satisfies EnquiryReceipt);
    },
  );

  return router;
}
