
'use server';

// India GST Number Regex - Moved to client component to avoid build errors.
// export const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

interface GstVerificationSuccess {
  valid: true;
  legalName: string;
  state: string;
  registrationDate: string;
  status: 'Active' | 'Cancelled';
}

interface GstVerificationFailure {
  valid: false;
  message: string;
}

type GstVerificationResult = GstVerificationSuccess | GstVerificationFailure;

/**
 * Mocks the verification of an Indian GST number.
 * In a real application, this would call an external API (e.g., ClearTax, Masters India).
 * @param gstNumber The 15-digit GST number to verify.
 * @returns A promise that resolves with the verification result.
 */
export async function verifyGst(gstNumber: string): Promise<GstVerificationResult> {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 1500));

  const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

  if (!GST_REGEX.test(gstNumber)) {
    return {
      valid: false,
      message: "Invalid GST number format.",
    };
  }

  // Mocked responses based on specific GST number patterns for demonstration
  // In a real scenario, all valid formats would hit an API.
  
  // Pattern for a successful verification (e.g., from Maharashtra)
  if (gstNumber.startsWith('27')) { // 27 is Maharashtra's state code
    return {
      valid: true,
      legalName: "ACME ENTERPRISES PVT LTD",
      state: "Maharashtra",
      registrationDate: "2017-07-01",
      status: 'Active',
    };
  }

  // Pattern for a successful verification (e.g., from Karnataka)
  if (gstNumber.startsWith('29')) { // 29 is Karnataka's state code
    return {
        valid: true,
        legalName: "GLOBAL TECH SOLUTIONS",
        state: "Karnataka",
        registrationDate: "2018-04-15",
        status: 'Active',
    };
  }

  // Pattern for a cancelled GST
  if (gstNumber.endsWith('Z0')) {
    return {
        valid: false,
        message: "This GST number has been cancelled.",
    };
  }

  // Default failure case for any other valid format
  return {
    valid: false,
    message: "GST number not found or is inactive.",
  };
}
