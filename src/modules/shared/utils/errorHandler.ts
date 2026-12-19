import type { AxiosError } from 'axios';
import type { APIError } from '@/modules/shared/types';

const STATUS_MESSAGES: Record<number, string> = {
  400: 'The submitted request contains invalid or incomplete data.',
  401: 'Your session has expired. Please log in again.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource could not be found.',
  408: 'The request timed out. Please try again.',
  422: 'Please check the highlighted form fields and try again.',
  429: 'Too many requests were sent. Please wait a moment and retry.',
  500: 'An unexpected server error occurred. Please try again later.',
  502: 'The service is temporarily unavailable. Please try again shortly.',
  503: 'The monitoring service is currently undergoing maintenance.',
};

export function normalizeApiError(error: unknown, fallbackMessage = 'Unable to complete the request.'): APIError {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    'message' in error &&
    typeof (error as APIError).code === 'string' &&
    typeof (error as APIError).message === 'string' &&
    !('isAxiosError' in error)
  ) {
    return error as APIError;
  }

  if (typeof error === 'object' && error !== null && 'isAxiosError' in error) {
    const axiosErr = error as AxiosError<{
      message?: string;
      code?: string;
      details?: Record<string, string[]>;
      data?: unknown;
    }>;
    if (!axiosErr.response) {
      if (axiosErr.code === 'ECONNABORTED') {
        return {
          code: 'TIMEOUT',
          message: 'The server took too long to respond. Please check your connection and try again.',
        };
      }
      return {
        code: 'NETWORK_ERROR',
        message: 'Unable to reach the server. Please verify your network connection.',
      };
    }

    const status = axiosErr.response.status;
    const backendMessage = axiosErr.response.data?.message;
    return {
      code: axiosErr.response.data?.code || `HTTP_${status}`,
      status,
      message: backendMessage || STATUS_MESSAGES[status] || fallbackMessage,
      details: axiosErr.response.data?.details,
      ...(axiosErr.response.data?.data !== undefined
        ? { data: axiosErr.response.data.data }
        : {}),
    };
  }

  if (error instanceof Error) {
    return {
      code: 'CLIENT_ERROR',
      message: error.message || fallbackMessage,
    };
  }

  return {
    code: 'UNKNOWN_ERROR',
    message: fallbackMessage,
  };
}

export function getReadableErrorMessage(error: unknown, fallbackMessage?: string): string {
  return normalizeApiError(error, fallbackMessage).message;
}
