import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ToastService } from '../services/toast.service';
import { API } from '../constants/api.constants';
import { getHttpErrorMessage } from '../../shared/utlis/http-error.util';

const DEFAULT_MESSAGE = 'Something went wrong. Please try again.';

/** Shown when the backend sends no readable message of its own. */
const FALLBACK_MESSAGES: Record<number, string> = {
  400: 'Some details are not valid. Please check and try again.',
  401: 'Your session has expired. Please log in again.',
  403: 'You do not have permission to do this.',
  404: 'The requested record was not found.',
  409: 'This conflicts with an existing record. Please reload and try again.',
  413: 'The file is too large.',
  429: 'Too many requests. Please wait a moment and try again.',
};

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  constructor(private toastService: ToastService) {}

  intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        // Silent session restore (page load / guard) failing with 401 just means "not logged in" — no toast.
        if (error.status === 401 && request.url.includes(API.AUTH.REFRESH_TOKEN)) {
          return throwError(() => error);
        }

        this.toastService.error(toUserMessage(error));
        return throwError(() => error);
      })
    );
  }
}

function toUserMessage(error: HttpErrorResponse): string {
  if (error.status === 0) {
    return 'Unable to reach the server. Please check your internet connection and try again.';
  }
  // Server faults carry technical text that means nothing to the user.
  if (error.status >= 500) {
    return 'The server ran into a problem. Please try again in a moment.';
  }
  return getHttpErrorMessage(error, FALLBACK_MESSAGES[error.status] ?? DEFAULT_MESSAGE);
}
