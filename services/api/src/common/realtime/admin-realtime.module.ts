import { Global, Module } from '@nestjs/common';
import { ServiceTempsReelAdministration } from './admin-realtime.service';

@Global()
@Module({
  providers: [ServiceTempsReelAdministration],
  exports: [ServiceTempsReelAdministration],
})
export class ModuleTempsReelAdministration {}
