import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class FournisseurOtpWhatsapp {
  private readonly logger = new Logger(FournisseurOtpWhatsapp.name);
  private readonly apiUrl: string;
  private readonly apiToken: string;
  private readonly phoneNumberId: string;
  private readonly templateName: string;

  constructor(private readonly configService: ConfigService) {
    this.apiUrl = this.configService.get<string>('whatsapp.apiUrl') || '';
    this.apiToken = this.configService.get<string>('whatsapp.apiToken') || '';
    this.phoneNumberId =
      this.configService.get<string>('whatsapp.phoneNumberId') || '';
    this.templateName =
      this.configService.get<string>('whatsapp.otpTemplateName') || '';
  }

  async sendOtp(phoneNumber: string, code: string): Promise<boolean> {
    try {
      if (!this.apiToken || !this.phoneNumberId) {
        this.logger.warn('WhatsApp API not configured — skipping OTP send');
        return false;
      }

      await axios.post(
        `${this.apiUrl}/${this.phoneNumberId}/messages`,
        {
          messaging_product: 'whatsapp',
          to: this.toWhatsappRecipient(phoneNumber),
          type: 'template',
          template: {
            name: this.templateName,
            language: { code: 'fr' },
            components: [
              {
                type: 'body',
                parameters: [{ type: 'text', text: code }],
              },
            ],
          },
        },
        {
          headers: {
            Authorization: `Bearer ${this.apiToken}`,
            'Content-Type': 'application/json',
          },
        },
      );

      this.logger.log(`OTP sent via WhatsApp to ${phoneNumber}`);
      return true;
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Erreur inconnue';
      this.logger.error(`WhatsApp OTP failed: ${message}`);
      return false;
    }
  }

  private toWhatsappRecipient(phoneNumber: string): string {
    const digits = phoneNumber.replace(/\D/g, '');
    return digits.length === 10 ? `225${digits}` : digits;
  }
}
