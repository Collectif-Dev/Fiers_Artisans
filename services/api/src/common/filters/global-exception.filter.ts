import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { BusinessException } from '../exceptions/business.exception';

type ExceptionResponse = {
  message?: string | string[];
};

function asExceptionResponse(value: string | object): ExceptionResponse {
  if (typeof value === 'object' && value !== null) {
    return value;
  }
  return {};
}

function asMessage(value: unknown, fallback: string): string | string[] {
  if (typeof value === 'string') {
    return value;
  }
  if (
    Array.isArray(value) &&
    value.every((item): item is string => typeof item === 'string')
  ) {
    return value;
  }
  return fallback;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status: number;
    let message: string | string[];
    let error: string;
    let code: string | undefined;
    let details: unknown;

    if (exception instanceof BusinessException) {
      status = exception.getStatus();
      const exceptionResponse = asExceptionResponse(exception.getResponse());
      message = asMessage(exceptionResponse.message, exception.message);
      code = exception.code;
      error = HttpStatus[status] || 'UNKNOWN_ERROR';
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else {
        const resp = asExceptionResponse(exceptionResponse);
        message = asMessage(resp.message, exception.message);
        // Propagate validation details from class-validator pipes
        if (Array.isArray(resp.message) && resp.message.length > 1) {
          details = resp.message;
        }
      }
      error = HttpStatus[status] || 'UNKNOWN_ERROR';
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = 'Une erreur interne est survenue.';
      error = 'INTERNAL_SERVER_ERROR';
      code = 'INTERNAL_ERROR';
      const exceptionMessage =
        exception instanceof Error ? exception.message : 'Exception inconnue';
      this.logger.error(
        `Unhandled exception: ${exceptionMessage}`,
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    const body: Record<string, unknown> = {
      statusCode: status,
      error,
      message: Array.isArray(message) ? message : [message],
      timestamp: new Date().toISOString(),
      path: request.url,
    };

    if (code) {
      body.code = code;
    }
    if (details) {
      body.details = details;
    }

    response.status(status).json(body);
  }
}
