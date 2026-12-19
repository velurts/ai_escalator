const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_ALLOWED_REGEX = /^\+?[\d\s-]+$/;

export interface NotificationDraft {
  emails: string[];
  emailInput: string;
  mobile: string;
  emailNotificationEnabled: boolean;
  smsNotificationEnabled: boolean;
  emailError: string;
  mobileError: string;
  emailSwitchError: string;
  smsSwitchError: string;
}

export function createNotificationDraft(source?: {
  emails?: string[];
  mobile?: string | null;
  emailNotificationEnabled?: boolean;
  smsNotificationEnabled?: boolean;
}): NotificationDraft {
  return {
    emails: Array.isArray(source?.emails) ? [...source.emails] : [],
    emailInput: '',
    mobile: source?.mobile ?? '',
    emailNotificationEnabled: Boolean(source?.emailNotificationEnabled),
    smsNotificationEnabled: Boolean(source?.smsNotificationEnabled),
    emailError: '',
    mobileError: '',
    emailSwitchError: '',
    smsSwitchError: '',
  };
}

export function validateEmailInput(emailInput: string, existingEmails: string[]): {
  email?: string;
  error?: string;
} {
  const cleaned = emailInput.trim().toLowerCase();
  if (!cleaned) return {};
  if (cleaned.length > 254 || !EMAIL_REGEX.test(cleaned)) {
    return { error: 'Enter a valid email address (max 254 chars).' };
  }
  if (existingEmails.includes(cleaned)) {
    return { error: 'This email is already added.' };
  }
  if (existingEmails.length >= 5) {
    return { error: 'A maximum of 5 emails is allowed.' };
  }
  return { email: cleaned };
}

export function validateNotificationDraft(draft: NotificationDraft): {
  valid: boolean;
  cleanedMobile: string | null;
  errors: Partial<Pick<NotificationDraft, 'mobileError' | 'emailSwitchError' | 'smsSwitchError'>>;
} {
  const errors: Partial<
    Pick<NotificationDraft, 'mobileError' | 'emailSwitchError' | 'smsSwitchError'>
  > = {};
  let cleanedMobile: string | null = null;

  const trimmedMobile = draft.mobile.trim();
  if (trimmedMobile) {
    if (!MOBILE_ALLOWED_REGEX.test(trimmedMobile)) {
      errors.mobileError = 'Enter a valid mobile number (digits, optional +, spaces, or dashes).';
    } else {
      const digits = trimmedMobile.replace(/[\s+-]/g, '');
      if (digits.length < 10 || digits.length > 15) {
        errors.mobileError = 'Mobile number must contain between 10 and 15 digits.';
      } else {
        cleanedMobile = digits;
      }
    }
  }

  if (draft.emailNotificationEnabled && draft.emails.length === 0) {
    errors.emailSwitchError = 'Add at least one email before enabling email notifications.';
  }

  if (draft.smsNotificationEnabled && !cleanedMobile) {
    errors.smsSwitchError = 'Add a mobile number before enabling SMS notifications.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    cleanedMobile,
    errors,
  };
}
