import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { join } from 'node:path';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);
  const prefix = config.get<string>('apiPrefix') ?? 'api/v1';
  const port = config.get<number>('port') ?? 3001;

  app.setGlobalPrefix(prefix);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );
  const corsOrigin = config.get<string>('corsOrigin') ?? 'http://localhost:3000';
  app.enableCors({
    origin: corsOrigin.split(',').map((o) => o.trim()),
    exposedHeaders: ['Content-Disposition'],
  });

  const uploadPath = config.get<string>('storage.localPath') ?? './uploads';
  app.useStaticAssets(join(process.cwd(), uploadPath), {
    prefix: `/${prefix}/uploads`,
  });

  const swagger = new DocumentBuilder()
    .setTitle('Featherfold API')
    .setDescription('Featherfold job management REST API')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swagger);
  SwaggerModule.setup('api/docs', app, document);

  await app.listen(port);
  console.log(`API listening on http://localhost:${port}/${prefix}`);
  console.log(`Swagger: http://localhost:${port}/api/docs`);
}
await bootstrap();