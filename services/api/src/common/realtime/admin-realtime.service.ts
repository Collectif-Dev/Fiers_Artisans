import { Injectable } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  EvenementTempsReelAdministration,
  TypeEvenementTempsReelAdministration,
} from './admin-realtime.events';

@Injectable()
export class ServiceTempsReelAdministration {
  private readonly eventsSubject =
    new Subject<EvenementTempsReelAdministration>();

  emit(
    type: TypeEvenementTempsReelAdministration,
    payload?: Record<string, unknown>,
  ): void {
    this.eventsSubject.next({
      type,
      timestamp: new Date().toISOString(),
      payload,
    });
  }

  asSseStream(): Observable<MessageEvent> {
    return this.eventsSubject
      .asObservable()
      .pipe(map((event) => ({ data: event }) as MessageEvent));
  }
}
