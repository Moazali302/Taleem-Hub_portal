import '@angular/compiler';
import { HttpErrorResponse, HttpHandler, HttpRequest } from '@angular/common/http';
import { throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { API } from '../constants/api.constants';
import { ToastService } from '../services/toast.service';
import { ErrorInterceptor } from './error.interceptor';

function toastFor(status: number, body: unknown, url = '/schedules'): string | undefined {
  const toast = { error: vi.fn() };
  const failure = new HttpErrorResponse({ status, error: body, url });
  const next = { handle: () => throwError(() => failure) } as unknown as HttpHandler;
  const onError = vi.fn();

  new ErrorInterceptor(toast as unknown as ToastService)
    .intercept(new HttpRequest('GET', url), next)
    .subscribe({ error: onError });

  expect(onError).toHaveBeenCalledWith(failure);
  return toast.error.mock.calls[0]?.[0];
}

describe('ErrorInterceptor', () => {
  it('shows the backend message for every error shape', () => {
    expect(toastFor(409, { message: { message: 'Ali is already booked' } })).toBe('Ali is already booked');
    expect(toastFor(400, { message: { message: ['date must be a real date'] } })).toBe('date must be a real date');
    expect(toastFor(401, { message: 'Invalid credentials' })).toBe('Invalid credentials');
  });

  it('uses plain wording when there is no readable message', () => {
    expect(toastFor(403, {})).toBe('You do not have permission to do this.');
    expect(toastFor(418, null)).toBe('Something went wrong. Please try again.');
    expect(toastFor(0, {})).toContain('Unable to reach the server');
  });

  it('hides technical server errors', () => {
    expect(toastFor(500, { message: 'QueryFailedError: relation missing' })).toContain('The server ran into a problem');
  });

  it('stays silent when the session refresh returns 401', () => {
    expect(toastFor(401, {}, API.AUTH.REFRESH_TOKEN)).toBeUndefined();
  });
});
