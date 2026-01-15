import { X402Facilitator, PaymentProof } from './facilitator';
import { config } from '../config';
import { v4 as uuidv4 } from 'uuid';

/**
 * Mock facilitator for development and testing
 *
 * In development mode, this accepts any payment header and generates
 * a valid-looking payment proof. This allows testing the auction mechanics
 * without requiring actual blockchain transactions.
 *
 * For production, replace with ThirdWebFacilitator or CoinbaseFacilitator.
 */
export class MockFacilitator implements X402Facilitator {
  async verifyPayment(
    paymentHeader: string,
    expectedAmount: string,
    expectedRecipient: string
  ): Promise<PaymentProof> {
    // In mock mode, extract or generate payment details
    let paymentData: any;

    try {
      // Try to parse as JSON
      paymentData = JSON.parse(paymentHeader);
    } catch {
      // If not JSON, treat as a simple token and generate mock data
      paymentData = {
        transactionHash: paymentHeader || `mock-tx-${uuidv4()}`,
        from: `0x${Math.random().toString(16).substring(2, 42)}`,
        amount: expectedAmount,
      };
    }

    const proof: PaymentProof = {
      transactionHash: paymentData.transactionHash || `mock-tx-${uuidv4()}`,
      from: paymentData.from || `0x${Math.random().toString(16).substring(2, 42)}`,
      to: expectedRecipient,
      amount: expectedAmount,
      currency: config.x402.currency,
      network: config.x402.network,
      timestamp: new Date(),
      verified: true,
    };

    console.log('🔓 Mock payment verified:', proof.transactionHash);

    return proof;
  }

  getRecipientAddress(): string {
    return config.x402.recipientAddress;
  }

  getSupportedNetworks(): string[] {
    return [config.x402.network];
  }

  getSupportedCurrencies(network: string): string[] {
    return [config.x402.currency];
  }
}

export const mockFacilitator = new MockFacilitator();
