/**
 * x402 Facilitator Interface
 *
 * The facilitator is responsible for verifying payment proofs
 * and handling the actual blockchain transactions.
 */

export interface PaymentProof {
  transactionHash: string;
  from: string; // Payer address
  to: string; // Recipient address
  amount: string; // Amount in smallest unit
  currency: string;
  network: string;
  timestamp: Date;
  verified: boolean;
}

export interface X402Facilitator {
  /**
   * Verify a payment proof from an x402 payment header
   */
  verifyPayment(
    paymentHeader: string,
    expectedAmount: string,
    expectedRecipient: string
  ): Promise<PaymentProof>;

  /**
   * Get the recipient address for payments
   */
  getRecipientAddress(): string;

  /**
   * Get supported networks
   */
  getSupportedNetworks(): string[];

  /**
   * Get supported currencies per network
   */
  getSupportedCurrencies(network: string): string[];
}
