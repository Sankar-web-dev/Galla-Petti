import * as LocalAuthentication from 'expo-local-authentication';

export interface BiometricCapability {
  available: boolean;
  enrolled: boolean;
  label: string;
}

export async function getBiometricCapability(): Promise<BiometricCapability> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    if (!hasHardware) {
      return {
        available: false,
        enrolled: false,
        label: 'Biometric hardware not available on this device',
      };
    }

    const enrolled = await LocalAuthentication.isEnrolledAsync();
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();

    let label = 'Biometric Lock';
    if (
      types.includes(
        LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION,
      )
    ) {
      label = 'Face / Biometric Unlock';
    } else if (
      types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)
    ) {
      label = 'Fingerprint Unlock';
    }

    return {
      available: true,
      enrolled,
      label,
    };
  } catch {
    return {
      available: false,
      enrolled: false,
      label: 'Biometrics unavailable',
    };
  }
}

export async function authenticateBiometric(
  promptMessage: string = 'Unlock Galla Petti',
): Promise<{ success: boolean; error?: string }> {
  try {
    const capability = await getBiometricCapability();
    if (!capability.available || !capability.enrolled) {
      return {
        success: false,
        error:
          'Biometric authentication is not set up or unavailable on this device.',
      };
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      fallbackLabel: 'Use device passcode',
      cancelLabel: 'Cancel',
      disableDeviceFallback: false,
    });

    if (result.success) {
      return { success: true };
    }

    return {
      success: false,
      error:
        result.error === 'user_cancel'
          ? 'Authentication cancelled'
          : 'Authentication failed. Please try again.',
    };
  } catch {
    return {
      success: false,
      error: 'Unable to launch biometric authentication.',
    };
  }
}
