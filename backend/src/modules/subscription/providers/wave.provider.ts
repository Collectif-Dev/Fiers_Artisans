import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';
import axios from 'axios';

type WaveCheckoutResponse = {
  id: string;
  wave_launch_url: string;
};

export interface WaveCheckoutSession {
  checkout_id: string;
  checkout_url: string;
  amount: number;
  currency: string;
  merchant_reference: string;
}

@Injectable()
export class WaveProvider {
  private readonly logger = new Logger(WaveProvider.name);
  private readonly apiUrl: string;
  private readonly apiKey: string;

  constructor(private readonly configService: ConfigService) {
    this.apiUrl = this.configService.get<string>('wave.apiUrl') || '';
    this.apiKey = this.configService.get<string>('wave.apiKey') || '';
  }

  async createCheckoutSession(
    subscriptionId: string,
    amount: number,
  ): Promise<WaveCheckoutSession> {
    try {
      const response = await axios.post(
        `${this.apiUrl}/checkout/sessions`,
        {
          amount,
          currency: 'XOF',
          merchant_reference: subscriptionId,
          success_url: `${this.configService.get('app.appUrl')}/subscription/success`,
          error_url: `${this.configService.get('app.appUrl')}/subscription/error`,
        },
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        },
      );

      const responseData = response.data as unknown as WaveCheckoutResponse;
      return {
        checkout_id: responseData.id,
        checkout_url: responseData.wave_launch_url,
        amount,
        currency: 'XOF',
        merchant_reference: subscriptionId,
      };
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Erreur inconnue';
      this.logger.error('Wave checkout creation failed', message);
      throw error;
    }
  }

  verifyWebhookSignature(payload: string, signature: string): boolean {
    const secret = this.configService.get<string>('wave.webhookSecret');
    if (!secret) {
      return false;
    }

    const expectedSignature = createHmac('sha256', secret)
      .update(payload)
      .digest('hex');
    const received = Buffer.from(signature);
    const expected = Buffer.from(expectedSignature);
    return (
      received.length === expected.length && timingSafeEqual(received, expected)
    );
  }
}
