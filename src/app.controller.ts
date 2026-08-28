import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  getStatus(): { status: string; database: boolean } {
    const database = Boolean(
      process.env.DB_HOST && process.env.DB_USERNAME && process.env.DB_PASSWORD && process.env.DB_NAME
    );

    return { status: 'ok', database };
  }
}
