// src/main.ts
import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

import * as express from 'express';   // 👈 নতুন
import { join } from 'path';         // 👈 নতুন

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // CORS for Vite
  app.enableCors({
  origin: [
    'http://localhost:5173',             // local dev
    'https://washpark-sable.vercel.app',    // live frontend
  ],
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
  credentials: true,
  allowedHeaders: 'Content-Type, Authorization',
});

  // 🔹 IMPORTANT: serve /uploads as static files
  const uploadPath = join(process.cwd(), 'uploads');
  app.use('/uploads', express.static(uploadPath));

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
