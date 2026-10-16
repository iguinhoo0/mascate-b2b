import { Controller, Get } from '@nestjs/common';
import { PregoesService } from './pregoes.service';

@Controller('pregoes')
export class PregoesController {
  constructor(private readonly pregoes: PregoesService) {}

  /** Público: usado na página inicial e em "Próximos pregões". */
  @Get('proximos')
  proximos() {
    return this.pregoes.proximos();
  }
}
